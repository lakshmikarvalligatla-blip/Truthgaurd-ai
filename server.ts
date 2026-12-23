import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { initializeApp as initializeAdminApp, getApps as getAdminApps, getApp as getAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type Verdict = 'TRUE' | 'FALSE' | 'MISLEADING' | 'UNVERIFIED' | 'OUTDATED';
type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

const VALID_VERDICTS: Verdict[] = ['TRUE', 'FALSE', 'MISLEADING', 'UNVERIFIED', 'OUTDATED'];
const VALID_RISKS: RiskLevel[] = ['LOW', 'MEDIUM', 'HIGH'];

function clampPercent(value: unknown, fallback = 50): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeAnalysisPayload(raw: Record<string, any>, contentType: string, prefix: string) {
  const verdictCandidate = String(raw.verificationCategory || '').toUpperCase().trim();
  const verificationCategory: Verdict = VALID_VERDICTS.includes(verdictCandidate as Verdict)
    ? (verdictCandidate as Verdict)
    : 'UNVERIFIED';

  const credibilityScore = clampPercent(raw.credibilityScore, verificationCategory === 'UNVERIFIED' ? 50 : 50);

  let truePercentage: number;
  let falsePercentage: number;
  if (raw.truePercentage !== undefined && Number.isFinite(Number(raw.truePercentage))) {
    truePercentage = clampPercent(raw.truePercentage, credibilityScore);
    falsePercentage =
      raw.falsePercentage !== undefined && Number.isFinite(Number(raw.falsePercentage))
        ? clampPercent(raw.falsePercentage, 100 - truePercentage)
        : 100 - truePercentage;
    const total = truePercentage + falsePercentage;
    if (total > 0 && total !== 100) {
      truePercentage = Math.round((truePercentage / total) * 100);
      falsePercentage = 100 - truePercentage;
    }
  } else {
    truePercentage = credibilityScore;
    falsePercentage = 100 - credibilityScore;
  }

  const riskCandidate = String(raw.riskLevel || '').toUpperCase().trim();
  const riskLevel: RiskLevel = VALID_RISKS.includes(riskCandidate as RiskLevel)
    ? (riskCandidate as RiskLevel)
    : falsePercentage >= 60
      ? 'HIGH'
      : falsePercentage >= 30
        ? 'MEDIUM'
        : 'LOW';

  const extractedClaims = Array.isArray(raw.extractedClaims)
    ? raw.extractedClaims.map((item: any) => ({
        claim: String(item?.claim || ''),
        veracity: String(item?.veracity || verificationCategory),
        confidence: clampPercent(item?.confidence, credibilityScore),
      }))
    : [];

  const suspiciousSentences = Array.isArray(raw.suspiciousSentences)
    ? raw.suspiciousSentences.map((s: any) => String(s)).filter(Boolean)
    : [];

  const evidenceAndReferences = Array.isArray(raw.evidenceAndReferences)
    ? raw.evidenceAndReferences
        .filter((ref: any) => ref && typeof ref.title === 'string')
        .map((ref: any) => {
          const url = typeof ref.url === 'string' && /^https?:\/\//i.test(ref.url.trim()) ? ref.url.trim() : '';
          return {
            title: ref.title,
            url,
            credibility: String(ref.credibility || 'Source reference'),
          };
        })
        .filter((ref: any) => Boolean(ref.url))
    : [];

  const recommendations = Array.isArray(raw.recommendations)
    ? raw.recommendations.map((r: any) => String(r)).filter(Boolean)
    : [];

  return {
    success: true,
    analysisId: `${prefix}-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`,
    timestamp: new Date().toISOString(),
    contentType,
    credibilityScore,
    truePercentage,
    falsePercentage,
    verificationCategory,
    riskLevel,
    summary: String(raw.summary || 'No summary returned by verification model.'),
    whyItIsWrong: String(raw.whyItIsWrong || ''),
    correctedFact: String(raw.correctedFact || ''),
    confidenceExplanation: String(raw.confidenceExplanation || ''),
    limitations: String(raw.limitations || ''),
    extractedClaims,
    suspiciousSentences,
    evidenceAndReferences,
    aiExplanation: String(raw.aiExplanation || ''),
    recommendations,
  };
}

function buildFactCheckInstructions(currentDate: string, taskContext: string): string {
  return `You are TRUTH AI, a rigorous, evidence-based fact-verification system.
Today's Date: ${currentDate}.
${taskContext}

Rules:
- Never automatically classify statements as TRUE.
- Evaluate objectively using strictly one of these five verdicts for verificationCategory:
  1. TRUE – Supported by reliable, established evidence.
  2. FALSE – Contradicted by reliable evidence.
  3. MISLEADING – Partially correct or presented without essential context.
  4. UNVERIFIED – Insufficient evidence to determine accuracy.
  5. OUTDATED – Previously true, but no longer current as of ${currentDate}.
- Provide answer percentages that sum to 100:
  - truePercentage: estimated percentage likelihood (0-100) that the statement/claim is factually true.
  - falsePercentage: estimated percentage likelihood (0-100) that the statement/claim is factually false or misleading.
  - credibilityScore: overall reliability/accuracy score (0-100).
- In "whyItIsWrong":
  - If FALSE, MISLEADING, or OUTDATED: clearly explain in plain language EXACTLY why the statement is wrong, misleading, or outdated, pointing out the specific factual error, exaggeration, missing context, or outdated detail.
  - If TRUE: explain clearly that no factual error was found and why it matches established facts.
  - If UNVERIFIED: explain clearly what evidence is missing and why it cannot yet be confirmed or refuted.
- In "correctedFact":
  - If FALSE, MISLEADING, or OUTDATED: state the accurate, verified fact plainly.
  - Otherwise: leave as empty string "".
- In "confidenceExplanation": clearly explain why those percentages were assigned and remind the user that model confidence is an estimate, not absolute proof.
- In "limitations": state any limits (e.g., lack of live internet access, missing original metadata, inability to verify breaking events).
- NEVER invent fake URLs, citations, or fake source names. Only include real, well-known official URLs you are confident exist (or return an empty array [] if unsure).

Respond strictly in valid JSON with this exact schema:
{
  "credibilityScore": number,
  "truePercentage": number,
  "falsePercentage": number,
  "verificationCategory": "TRUE" | "FALSE" | "MISLEADING" | "UNVERIFIED" | "OUTDATED",
  "riskLevel": "LOW" | "MEDIUM" | "HIGH",
  "summary": "Concise verdict summary stating whether the claim is true, false, misleading, outdated, or unverified",
  "whyItIsWrong": "Plain-language explanation of why the statement is wrong (or why no error was found / why it is unverified)",
  "correctedFact": "The accurate verified statement if the input is FALSE, MISLEADING, or OUTDATED, else empty string",
  "confidenceExplanation": "Explanation of the truePercentage / falsePercentage estimate and its basis",
  "limitations": "Honest notes on evidence gaps and detection limitations",
  "extractedClaims": [{"claim": "...", "veracity": "TRUE" | "FALSE" | "MISLEADING" | "UNVERIFIED" | "OUTDATED", "confidence": number}],
  "suspiciousSentences": ["Exact problematic or misleading phrases from the input, or empty array if none"],
  "evidenceAndReferences": [{"title": "...", "url": "https://...", "credibility": "..."}],
  "aiExplanation": "Detailed evidence-based reasoning",
  "recommendations": ["Actionable next step for the user"]
}`;
}

function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host.endsWith('.local') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function extractReadableTextFromHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 8000);
}

function parseJsonResponse(text: string | undefined): Record<string, any> {
  if (!text) throw new Error('Empty response from AI model.');
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]);
    }
    throw new Error('AI model returned invalid JSON format.');
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey
    ? new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      })
    : null;

  const MODEL_POOL = ['gemini-helium', 'gemini-3.5-flash-lite'] as const;

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  function classifyUpstreamError(error: unknown): {
    status: number;
    retryable: boolean;
    message: string;
  } {
    const rawMsg = error instanceof Error ? error.message : String(error || '');
    const statusProp =
      typeof error === 'object' && error !== null && 'status' in error
        ? Number((error as { status?: unknown }).status)
        : 0;
    const is503 =
      statusProp === 503 ||
      /503|UNAVAILABLE|high demand|overloaded|temporarily unavailable/i.test(rawMsg);
    const is429 =
      statusProp === 429 || /429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMsg);
    const is404 = statusProp === 404 || /404|NOT_FOUND|no longer available/i.test(rawMsg);
    const isTransient5xx =
      statusProp === 500 ||
      statusProp === 502 ||
      statusProp === 504 ||
      /ECONNRESET|ETIMEDOUT|fetch failed|network/i.test(rawMsg);

    if (is503) {
      return {
        status: 503,
        retryable: true,
        message:
          'The AI verification models are temporarily experiencing high demand. We automatically retried with backup models — please wait a few seconds and try again.',
      };
    }
    if (is429) {
      return {
        status: 429,
        retryable: true,
        message:
          'Upstream Gemini API rate limit reached on the current API key tier. Please wait a moment and retry, or attach a billing-enabled key in Settings > Secrets for higher limits.',
      };
    }
    if (is404) {
      return {
        status: 404,
        retryable: true,
        message: 'A configured AI model was unavailable. Trying fallback model failed.',
      };
    }
    if (isTransient5xx) {
      return {
        status: 503,
        retryable: true,
        message: 'Temporary connection issue with the AI service. Please try again in a moment.',
      };
    }
    return {
      status: 500,
      retryable: false,
      message: rawMsg || 'Unable to complete verification right now. Please try again.',
    };
  }

  function extractGroundedSources(interaction: any): Array<{ title: string; url: string; credibility: string }> {
    const seen = new Set<string>();
    const results: Array<{ title: string; url: string; credibility: string }> = [];
    for (const step of interaction?.steps ?? []) {
      if (step?.type === 'model_output') {
        for (const block of step?.content ?? []) {
          if (block?.type === 'text') {
            for (const ann of block?.annotations ?? []) {
              if (ann?.type === 'url_citation' && typeof ann.url === 'string' && /^https?:\/\//i.test(ann.url)) {
                const cleanUrl = ann.url.trim();
                if (!seen.has(cleanUrl)) {
                  seen.add(cleanUrl);
                  results.push({
                    title: String(ann.title || cleanUrl).slice(0, 240),
                    url: cleanUrl,
                    credibility: 'Web search citation',
                  });
                }
              }
            }
          }
        }
      }
    }
    return results.slice(0, 12);
  }

  async function runFactCheckInteraction(
    input: string | Array<Record<string, any>>,
    useSearchGrounding = false
  ): Promise<{ parsed: Record<string, any>; groundedSources: Array<{ title: string; url: string; credibility: string }>; modelUsed: string }> {
    if (!ai) {
      const err = new Error('AI verification service is not configured. Please set GEMINI_API_KEY on the server.');
      (err as Error & { status?: number }).status = 503;
      throw err;
    }

    type Attempt = { model: (typeof MODEL_POOL)[number]; grounded: boolean; delayMs: number };
    const attempts: Attempt[] = [
      { model: 'gemini-helium', grounded: useSearchGrounding, delayMs: 0 },
      { model: 'gemini-3.5-flash-lite', grounded: false, delayMs: 600 },
      { model: 'gemini-helium', grounded: false, delayMs: 1200 },
      { model: 'gemini-3.5-flash-lite', grounded: false, delayMs: 1800 },
    ];

    let lastError: unknown = null;
    for (const attempt of attempts) {
      if (attempt.delayMs > 0) {
        await sleep(attempt.delayMs);
      }
      try {
        const params: Record<string, any> = {
          model: attempt.model,
          input,
          store: false,
          response_format: { type: 'text', mime_type: 'application/json' },
          generation_config: {
            thinking_level: attempt.model === 'gemini-helium' ? 'low' : 'minimal',
          },
        };
        if (attempt.grounded) {
          params.tools = [{ type: 'google_search' }];
        }
        const interaction = await ai.interactions.create(params as any);
        const parsed = parseJsonResponse(interaction.output_text);
        const groundedSources = extractGroundedSources(interaction);
        return { parsed, groundedSources, modelUsed: attempt.model };
      } catch (err) {
        lastError = err;
        const info = classifyUpstreamError(err);
        // If a grounded tool call itself causes a 400 invalid argument, keep trying ungrounded attempts
        const rawMsg = err instanceof Error ? err.message : String(err || '');
        const isGroundedToolError = attempt.grounded && /400|INVALID_ARGUMENT|tool/i.test(rawMsg);
        if (!info.retryable && !isGroundedToolError) {
          break;
        }
        console.warn(`Model ${attempt.model} (grounded=${attempt.grounded}) failed, trying next fallback:`, rawMsg.slice(0, 180));
      }
    }

    throw lastError || new Error('All verification attempts failed.');
  }

  function mergeEvidence(
    normalized: ReturnType<typeof normalizeAnalysisPayload>,
    groundedSources: Array<{ title: string; url: string; credibility: string }>
  ) {
    if (!groundedSources.length) return normalized;
    const seen = new Set(normalized.evidenceAndReferences.map((e) => e.url));
    const merged = [...normalized.evidenceAndReferences];
    for (const src of groundedSources) {
      if (!seen.has(src.url)) {
        seen.add(src.url);
        merged.push(src);
      }
    }
    return {
      ...normalized,
      evidenceAndReferences: merged.slice(0, 20),
    };
  }

  function sendAnalysisError(res: Response, label: string, error: unknown) {
    console.error(`${label} error:`, error);
    const info = classifyUpstreamError(error);
    return res.status(info.status).json({ error: info.message });
  }

  // Initialize Firebase Admin ONLY for ID token verification (no IAM role needed)
  let adminAuth: ReturnType<typeof getAdminAuth> | null = null;
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const firebaseCfg = JSON.parse(readFileSync(configPath, 'utf-8'));
    if (firebaseCfg?.projectId && firebaseCfg.projectId !== 'remixed-project-id') {
      const adminApp = getAdminApps().length
        ? getAdminApp()
        : initializeAdminApp({ projectId: firebaseCfg.projectId });
      adminAuth = getAdminAuth(adminApp);
    }
  } catch (err) {
    console.error('Firebase Admin token verifier initialization failed:', err);
  }

  const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    if (!adminAuth) {
      return res.status(503).json({
        error: 'Authentication verification service is unavailable. Please check Firebase configuration.',
      });
    }
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match || !match[1]) {
      return res.status(401).json({
        error: 'Unauthorized: Please sign in to run fact verification.',
      });
    }
    try {
      const decoded = await adminAuth.verifyIdToken(match[1]);
      (req as Request & { user?: typeof decoded }).user = decoded;
      return next();
    } catch {
      return res.status(401).json({
        error: 'Session expired or invalid authentication token. Please sign in again.',
      });
    }
  };

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: !!apiKey,
      authConfigured: !!adminAuth,
      models: MODEL_POOL,
      appRateLimit: 'unlimited',
    });
  });

  // Text Analysis Endpoint (no app-side quota limit)
  app.post('/api/analyze/text', requireAuth, async (req, res) => {
    try {
      const { text, language = 'en' } = req.body;
      if (!text || !String(text).trim()) {
        return res.status(400).json({ error: 'Text content is required.' });
      }
      if (!ai) {
        return res.status(503).json({
          error: 'AI verification service is not configured. Please set GEMINI_API_KEY on the server.',
        });
      }

      const currentDate = new Date().toISOString().split('T')[0];
      const prompt = `${buildFactCheckInstructions(
        currentDate,
        `Analyze the following user-submitted statement (language hint: ${language}).`
      )}

Statement to verify:
${String(text).slice(0, 12000)}`;

      const { parsed, groundedSources } = await runFactCheckInteraction(prompt, true);
      const result = mergeEvidence(normalizeAnalysisPayload(parsed, 'text', 'TRUTH-TXT'), groundedSources);
      res.json(result);
    } catch (error: any) {
      sendAnalysisError(res, 'Text analysis', error);
    }
  });

  // Image Analysis Endpoint
  app.post('/api/analyze/image', requireAuth, async (req, res) => {
    try {
      const { image, prompt: userPrompt } = req.body;
      if (!image || typeof image !== 'string') {
        return res.status(400).json({ error: 'Image data is required.' });
      }
      if (!ai) {
        return res.status(503).json({
          error: 'AI verification service is not configured. Please set GEMINI_API_KEY on the server.',
        });
      }

      let base64Data = image;
      let mimeType = 'image/jpeg';
      if (image.startsWith('data:')) {
        const matches = image.match(/^data:([^;]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          mimeType = matches[1];
          base64Data = matches[2];
        }
      }

      const currentDate = new Date().toISOString().split('T')[0];
      const prompt = buildFactCheckInstructions(
        currentDate,
        `Inspect the attached image for signs of editing, manipulation, AI generation, or misleading context. Clearly distinguish visual indicators from confirmed proof. User context/allegation: ${
          userPrompt ? String(userPrompt).slice(0, 1000) : 'None provided'
        }`
      );

      const { parsed, groundedSources } = await runFactCheckInteraction(
        [
          { type: 'image', mime_type: mimeType, data: base64Data },
          { type: 'text', text: prompt },
        ],
        false
      );
      res.json(mergeEvidence(normalizeAnalysisPayload(parsed, 'image', 'TRUTH-IMG'), groundedSources));
    } catch (error: any) {
      sendAnalysisError(res, 'Image analysis', error);
    }
  });

  // Video Analysis Endpoint
  app.post('/api/analyze/video', requireAuth, async (req, res) => {
    try {
      const { videoName, description, mediaData, mimeType } = req.body;
      if (!videoName && !description && !mediaData) {
        return res.status(400).json({ error: 'Please provide a video file or description to analyze.' });
      }
      if (!ai) {
        return res.status(503).json({
          error: 'AI verification service is not configured. Please set GEMINI_API_KEY on the server.',
        });
      }

      const currentDate = new Date().toISOString().split('T')[0];
      const hasMedia = typeof mediaData === 'string' && mediaData.length > 0 && typeof mimeType === 'string';
      const prompt = buildFactCheckInstructions(
        currentDate,
        hasMedia
          ? `Inspect the attached video clip ("${videoName || 'Uploaded Video'}") for possible deepfake indicators, visual inconsistencies, audio-video sync issues, and factual accuracy of claims. User context: ${
              description || 'None provided'
            }. Do not claim confirmed deepfake proof without strong visual/audio evidence.`
          : `No video binary was attached (only filename "${videoName || 'Unknown'}" and user description: "${
              description || 'None provided'
            }"). Because you cannot inspect the video frames directly, evaluate ONLY the stated claim/description and explicitly note in limitations that raw video frames were not analyzed. Do not invent visual anomalies or timestamps.`
      );

      const input = hasMedia
        ? [
            { type: 'video', mime_type: mimeType, data: mediaData },
            { type: 'text', text: prompt },
          ]
        : prompt;

      const { parsed, groundedSources } = await runFactCheckInteraction(input, false);
      res.json(mergeEvidence(normalizeAnalysisPayload(parsed, 'video', 'TRUTH-VID'), groundedSources));
    } catch (error: any) {
      sendAnalysisError(res, 'Video analysis', error);
    }
  });

  // Audio Analysis Endpoint
  app.post('/api/analyze/audio', requireAuth, async (req, res) => {
    try {
      const { audioName, description, mediaData, mimeType } = req.body;
      if (!audioName && !mediaData) {
        return res.status(400).json({ error: 'Please upload an audio file for analysis.' });
      }
      if (!ai) {
        return res.status(503).json({
          error: 'AI verification service is not configured. Please set GEMINI_API_KEY on the server.',
        });
      }

      const currentDate = new Date().toISOString().split('T')[0];
      const hasMedia = typeof mediaData === 'string' && mediaData.length > 0 && typeof mimeType === 'string';
      const prompt = buildFactCheckInstructions(
        currentDate,
        hasMedia
          ? `Listen to the attached audio file ("${audioName || 'Uploaded Audio'}"). Transcribe key spoken claims, evaluate whether they are factually accurate, and note any potential synthetic-voice indicators while distinguishing suspicion from confirmed proof. User context: ${
              description || 'None provided'
            }.`
          : `No audio binary was attached (only filename "${audioName || 'Unknown'}" and user context: "${
              description || 'None provided'
            }"). Because you cannot listen to the audio directly, return UNVERIFIED unless the text description itself contains a clear factual claim to evaluate, and explicitly note in limitations that raw audio was not analyzed.`
      );

      const input = hasMedia
        ? [
            { type: 'audio', mime_type: mimeType, data: mediaData },
            { type: 'text', text: prompt },
          ]
        : prompt;

      const { parsed, groundedSources } = await runFactCheckInteraction(input, false);
      res.json(mergeEvidence(normalizeAnalysisPayload(parsed, 'audio', 'TRUTH-AUD'), groundedSources));
    } catch (error: any) {
      sendAnalysisError(res, 'Audio analysis', error);
    }
  });

  // URL / News Analysis Endpoint
  app.post('/api/analyze/url', requireAuth, async (req, res) => {
    try {
      const { url } = req.body;
      if (!url || typeof url !== 'string' || !isSafePublicUrl(url.trim())) {
        return res.status(400).json({ error: 'Please provide a valid public http(s) URL.' });
      }
      if (!ai) {
        return res.status(503).json({
          error: 'AI verification service is not configured. Please set GEMINI_API_KEY on the server.',
        });
      }

      const trimmedUrl = url.trim();
      let fetchedContent = '';
      let fetchNote = '';

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6000);
        const pageRes = await fetch(trimmedUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': 'TRUTH-AI-FactChecker/1.0' },
        });
        clearTimeout(timeout);
        if (pageRes.ok) {
          const contentTypeHeader = pageRes.headers.get('content-type') || '';
          if (contentTypeHeader.includes('text/html') || contentTypeHeader.includes('text/plain')) {
            const rawHtml = await pageRes.text();
            fetchedContent = extractReadableTextFromHtml(rawHtml);
          } else {
            fetchNote = `Page returned non-text content type (${contentTypeHeader}).`;
          }
        } else {
          fetchNote = `Unable to retrieve page content (HTTP ${pageRes.status}).`;
        }
      } catch {
        fetchNote = 'Live page content could not be retrieved from the target URL.';
      }

      const currentDate = new Date().toISOString().split('T')[0];
      const prompt = `${buildFactCheckInstructions(
        currentDate,
        `Evaluate the news article URL and any retrieved page content below. Do NOT invent article text if content could not be fetched. If content could not be fetched, explicitly state that in limitations and return UNVERIFIED unless the domain/claim itself can be evaluated reliably.`
      )}

URL: ${trimmedUrl}
Fetch status: ${fetchedContent ? 'Content retrieved successfully' : fetchNote}
${fetchedContent ? `Extracted page excerpt:\n${fetchedContent}` : ''}`;

      const { parsed, groundedSources } = await runFactCheckInteraction(prompt, true);
      res.json(mergeEvidence(normalizeAnalysisPayload(parsed, 'url', 'TRUTH-URL'), groundedSources));
    } catch (error: any) {
      sendAnalysisError(res, 'URL analysis', error);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TRUTH AI Server running on port ${PORT}`);
  });
}

startServer();
