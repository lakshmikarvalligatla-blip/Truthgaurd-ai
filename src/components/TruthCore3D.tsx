import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ShieldCheck, RotateCcw } from 'lucide-react';

interface TruthCore3DProps {
  className?: string;
  compact?: boolean;
}

function createShieldShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 1.55 * scale);
  s.bezierCurveTo(0.45 * scale, 1.48 * scale, 0.92 * scale, 1.3 * scale, 1.18 * scale, 1.12 * scale);
  s.bezierCurveTo(1.18 * scale, 0.25 * scale, 0.96 * scale, -0.78 * scale, 0, -1.62 * scale);
  s.bezierCurveTo(-0.96 * scale, -0.78 * scale, -1.18 * scale, 0.25 * scale, -1.18 * scale, 1.12 * scale);
  s.bezierCurveTo(-0.92 * scale, 1.3 * scale, -0.45 * scale, 1.48 * scale, 0, 1.55 * scale);
  return s;
}

function createCheckmarkShape(): THREE.Shape {
  const c = new THREE.Shape();
  c.moveTo(-0.48, 0.04);
  c.lineTo(-0.34, 0.18);
  c.lineTo(-0.1, -0.06);
  c.lineTo(0.42, 0.46);
  c.lineTo(0.56, 0.32);
  c.lineTo(-0.1, -0.34);
  c.closePath();
  return c;
}

function createReticleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    ctx.clearRect(0, 0, size, size);

    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.46);
    glow.addColorStop(0, 'rgba(6, 182, 212, 0.28)');
    glow.addColorStop(0.55, 'rgba(79, 70, 229, 0.09)');
    glow.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 2;
    [90, 145, 200].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      if (idx === 1) {
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.28)';
      }
    });

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const inner = i % 3 === 0 ? 186 : 194;
      const outer = 205;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Reusable scratch math objects (zero GC in loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export const TruthCore3D: React.FC<TruthCore3DProps> = ({ className = '', compact = false }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const resetViewRef = useRef<(() => void) | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#030712');
    scene.fog = new THREE.FogExp2('#030712', 0.048);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const defaultCamPos = new THREE.Vector3(0.45, 0.35, compact ? 6.2 : 5.7);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.1, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.4;
    controls.maxDistance = 10;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.minPolarAngle = Math.PI * 0.25;
    controls.update();

    // Balanced 3-point warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight('#7dd3fc', '#1e1b4b', 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff1e0', 2.4);
    keyLight.position.set(4.5, 6, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight('#22d3ee', 2.1);
    rimCyan.position.set(-4.5, 2.2, -3.5);
    scene.add(rimCyan);

    const rimViolet = new THREE.DirectionalLight('#8b5cf6', 1.6);
    rimViolet.position.set(3.5, -1.5, -4);
    scene.add(rimViolet);

    const frontFill = new THREE.DirectionalLight('#bae6fd', 0.75);
    frontFill.position.set(0, 0.5, 5);
    scene.add(frontFill);

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Hero composite group
    const heroGroup = new THREE.Group();
    heroGroup.position.y = 0.2;
    scene.add(heroGroup);

    // 1. Outer beveled metallic shield hull
    const outerShape = createShieldShape(1.0);
    const outerHole = createShieldShape(0.84);
    outerShape.holes.push(outerHole);
    const shieldFrameGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 4,
      curveSegments: 28,
    });
    shieldFrameGeo.center();
    geometries.push(shieldFrameGeo);

    const shieldFrameMat = new THREE.MeshPhysicalMaterial({
      color: '#1e293b',
      metalness: 0.94,
      roughness: 0.2,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    });
    materials.push(shieldFrameMat);

    const shieldFrame = new THREE.Mesh(shieldFrameGeo, shieldFrameMat);
    shieldFrame.castShadow = !isSoftwareGl;
    shieldFrame.receiveShadow = !isSoftwareGl;
    heroGroup.add(shieldFrame);

    // 2. Inner brushed rim trim (cyan alloy inlay)
    const rimShape = createShieldShape(0.85);
    const rimHole = createShieldShape(0.79);
    rimShape.holes.push(rimHole);
    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 24,
    });
    rimGeo.center();
    geometries.push(rimGeo);

    const rimMat = new THREE.MeshStandardMaterial({
      color: '#0891b2',
      emissive: '#06b6d4',
      emissiveIntensity: 0.55,
      metalness: 0.78,
      roughness: 0.28,
    });
    materials.push(rimMat);
    heroGroup.add(new THREE.Mesh(rimGeo, rimMat));

    // 3. Inner obsidian optical plate
    const plateShape = createShieldShape(0.79);
    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 24,
    });
    plateGeo.center();
    geometries.push(plateGeo);

    const plateMat = new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      metalness: 0.2,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.45,
      transparent: true,
      opacity: isSoftwareGl ? 0.8 : 0.96,
      ior: 1.52,
      thickness: 0.5,
      attenuationColor: new THREE.Color('#0e7490'),
      depthWrite: true,
    });
    materials.push(plateMat);
    const plateMesh = new THREE.Mesh(plateGeo, plateMat);
    plateMesh.position.z = -0.04;
    plateMesh.renderOrder = 1;
    heroGroup.add(plateMesh);

    // 4. Sculpted rear/mid structural spine backing
    const spineGeo = new THREE.CylinderGeometry(0.14, 0.24, 2.3, 6);
    geometries.push(spineGeo);
    const spineMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      metalness: 0.9,
      roughness: 0.34,
    });
    materials.push(spineMat);
    const spineMesh = new THREE.Mesh(spineGeo, spineMat);
    spineMesh.position.z = -0.26;
    heroGroup.add(spineMesh);

    // 5. Inner faceted sapphire octahedron core behind checkmark
    const coreGeo = new THREE.OctahedronGeometry(0.58, 0);
    geometries.push(coreGeo);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: '#312e81',
      emissive: '#4f46e5',
      emissiveIntensity: 0.35,
      metalness: 0.25,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.65,
      transparent: true,
      opacity: isSoftwareGl ? 0.72 : 0.92,
      ior: 1.75,
    });
    materials.push(coreMat);
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.set(0, 0.04, 0.2);
    coreMesh.scale.set(1, 1.15, 0.55);
    coreMesh.renderOrder = 2;
    heroGroup.add(coreMesh);

    // Core wireframe cage
    const cageGeo = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.68, 0));
    geometries.push(cageGeo);
    const cageMat = new THREE.LineBasicMaterial({
      color: '#67e8f9',
      transparent: true,
      opacity: 0.65,
    });
    materials.push(cageMat);
    const cageLines = new THREE.LineSegments(cageGeo, cageMat);
    cageLines.position.set(0, 0.04, 0.2);
    cageLines.scale.set(1, 1.15, 0.55);
    heroGroup.add(cageLines);

    // 6. Front-facing 3D beveled verification checkmark
    const checkGeo = new THREE.ExtrudeGeometry(createCheckmarkShape(), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    checkGeo.center();
    geometries.push(checkGeo);

    const checkMat = new THREE.MeshPhysicalMaterial({
      color: '#34d399',
      emissive: '#10b981',
      emissiveIntensity: 0.6,
      metalness: 0.65,
      roughness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });
    materials.push(checkMat);
    const checkMesh = new THREE.Mesh(checkGeo, checkMat);
    checkMesh.position.set(0.02, 0.05, 0.48);
    checkMesh.castShadow = !isSoftwareGl;
    checkMesh.renderOrder = 3;
    heroGroup.add(checkMesh);

    // 7. Crown crest accent cap at top of shield
    const crestGeo = new THREE.BoxGeometry(0.46, 0.12, 0.36);
    geometries.push(crestGeo);
    const crestMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.95,
      roughness: 0.18,
    });
    materials.push(crestMat);
    const crestMesh = new THREE.Mesh(crestGeo, crestMat);
    crestMesh.position.set(0, 1.54, 0);
    heroGroup.add(crestMesh);

    // 8. Two counter-rotating gimbal rings
    const ringOuterGeo = new THREE.TorusGeometry(1.98, 0.028, 16, 96);
    geometries.push(ringOuterGeo);
    const ringOuterMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
      metalness: 0.92,
      roughness: 0.22,
    });
    materials.push(ringOuterMat);
    const ringOuter = new THREE.Mesh(ringOuterGeo, ringOuterMat);
    ringOuter.rotation.x = Math.PI * 0.42;
    ringOuter.rotation.y = Math.PI * 0.08;
    heroGroup.add(ringOuter);

    const ringInnerGeo = new THREE.TorusGeometry(1.72, 0.02, 14, 84);
    geometries.push(ringInnerGeo);
    const ringInnerMat = new THREE.MeshStandardMaterial({
      color: '#a78bfa',
      emissive: '#7c3aed',
      emissiveIntensity: 0.3,
      metalness: 0.85,
      roughness: 0.3,
    });
    materials.push(ringInnerMat);
    const ringInner = new THREE.Mesh(ringInnerGeo, ringInnerMat);
    ringInner.rotation.x = Math.PI * 0.56;
    ringInner.rotation.y = -Math.PI * 0.22;
    heroGroup.add(ringInner);

    // 9. Instanced orbiting evidence nodes
    const nodeCount = 24;
    const nodeGeo = new THREE.OctahedronGeometry(0.065, 0);
    geometries.push(nodeGeo);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: '#22d3ee',
      emissiveIntensity: 0.7,
      metalness: 0.6,
      roughness: 0.22,
    });
    materials.push(nodeMat);

    const nodeInstances = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const nodeRadii: number[] = [];
    const nodeSpeeds: number[] = [];
    const nodeAngles: number[] = [];
    const nodeHeights: number[] = [];

    for (let i = 0; i < nodeCount; i++) {
      const r = 1.9 + (i % 3) * 0.34;
      const a = (i / nodeCount) * Math.PI * 2;
      const y = ((i % 5) - 2) * 0.26;
      const speed = (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 4) * 0.03);
      nodeRadii.push(r);
      nodeSpeeds.push(speed);
      nodeAngles.push(a);
      nodeHeights.push(y);

      const scaleVar = 0.85 + (i % 4) * 0.12;
      _dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      _dummy.scale.setScalar(scaleVar);
      _dummy.updateMatrix();
      nodeInstances.setMatrixAt(i, _dummy.matrix);

      if (i % 3 === 0) _color.set('#38bdf8');
      else if (i % 3 === 1) _color.set('#818cf8');
      else _color.set('#34d399');
      nodeInstances.setColorAt(i, _color);
    }
    nodeInstances.instanceMatrix.needsUpdate = true;
    if (nodeInstances.instanceColor) nodeInstances.instanceColor.needsUpdate = true;
    nodeInstances.frustumCulled = false;
    heroGroup.add(nodeInstances);

    // 10. Grounded polar reticle disc + soft contact shadow
    const reticleTex = createReticleTexture(maxAniso);
    textures.push(reticleTex);
    const reticleGeo = new THREE.PlaneGeometry(5.6, 5.6);
    geometries.push(reticleGeo);
    const reticleMat = new THREE.MeshBasicMaterial({
      map: reticleTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    materials.push(reticleMat);
    const reticlePlane = new THREE.Mesh(reticleGeo, reticleMat);
    reticlePlane.rotation.x = -Math.PI / 2;
    reticlePlane.position.y = -1.78;
    scene.add(reticlePlane);

    const shadowTex = createContactShadowTexture();
    textures.push(shadowTex);
    const shadowGeo = new THREE.PlaneGeometry(3.4, 3.4);
    geometries.push(shadowGeo);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
    materials.push(shadowMat);
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.75;
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth camera reset state
    let resettingCamera = false;
    controls.addEventListener('start', () => {
      resettingCamera = false;
    });

    resetViewRef.current = () => {
      resettingCamera = true;
    };

    const clock = new THREE.Clock();
    let elapsedTotal = 0;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const animate = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsedTotal += dt;

      // Subtle breathing float + gentle front-facing sway
      heroGroup.position.y = 0.2 + Math.sin(elapsedTotal * 1.15) * 0.09;
      shieldFrame.rotation.y = Math.sin(elapsedTotal * 0.45) * 0.14;
      rimOuterRotationSync();

      coreMesh.rotation.y = elapsedTotal * 0.65;
      coreMesh.rotation.x = Math.sin(elapsedTotal * 0.4) * 0.22;
      cageLines.rotation.copy(coreMesh.rotation);
      checkMesh.rotation.y = Math.sin(elapsedTotal * 0.45) * 0.14;

      ringOuter.rotation.z = elapsedTotal * 0.28;
      ringInner.rotation.z = -elapsedTotal * 0.36;

      for (let i = 0; i < nodeCount; i++) {
        const a = nodeAngles[i] + elapsedTotal * nodeSpeeds[i];
        const r = nodeRadii[i];
        const y = nodeHeights[i] + Math.sin(elapsedTotal * 1.4 + i) * 0.08;
        const scaleVar = 0.85 + (i % 4) * 0.12;
        _dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        _dummy.rotation.set(elapsedTotal * 0.7 + i, elapsedTotal * 0.5, 0);
        _dummy.scale.setScalar(scaleVar);
        _dummy.updateMatrix();
        nodeInstances.setMatrixAt(i, _dummy.matrix);
      }
      nodeInstances.instanceMatrix.needsUpdate = true;

      if (resettingCamera) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, defaultCamPos.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, defaultCamPos.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, 0.1, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, 0, 6, dt);
        if (camera.position.distanceTo(defaultCamPos) < 0.02) {
          resettingCamera = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        frameId = requestAnimationFrame(animate);
      }
    };

    function rimOuterRotationSync() {
      // Keep plate, trim, crest, and spine aligned with the shield frame sway
      const ry = shieldFrame.rotation.y;
      plateMesh.rotation.y = ry;
      crestMesh.rotation.y = ry;
      spineMesh.rotation.y = ry;
      heroGroup.children[1].rotation.y = ry; // cyan rim inlay
    }

    animate();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact]);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#030712] ${className}`}>
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {webglUnavailable && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#030712] text-center p-6">
          <div className="w-24 h-24 rounded-3xl bg-slate-900 border border-cyan-500/40 flex items-center justify-center mb-4">
            <ShieldCheck className="w-12 h-12 text-cyan-400" />
          </div>
          <p className="text-sm font-semibold text-white">TRUTH AI</p>
          <p className="text-xs text-slate-400 mt-1">3D view unavailable on this device</p>
        </div>
      )}

      {/* Minimal bottom control bar — solid rgba surface, zero backdrop-blur over WebGL */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3 px-4 py-2 rounded-full bg-[#0b1120]/90 border border-slate-800 whitespace-nowrap">
        <span className="text-[11px] text-slate-300 font-medium">
          Drag to rotate · Scroll to zoom
        </span>
        <span className="text-slate-700" aria-hidden="true">|</span>
        <button
          type="button"
          onClick={() => resetViewRef.current?.()}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset view</span>
        </button>
      </div>
    </div>
  );
};
