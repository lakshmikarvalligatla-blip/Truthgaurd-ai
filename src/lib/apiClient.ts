import { getFreshIdToken, signOutUser } from './firebase';

export async function authenticatedPost<T = any>(
  endpoint: string,
  payload: Record<string, unknown>
): Promise<T> {
  const token = await getFreshIdToken();
  if (!token) {
    throw new Error('You must be signed in to run a verification check.');
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (response.status === 401) {
    await signOutUser().catch(() => {});
    throw new Error('Your session has expired or is unauthorized. Please sign in again.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success === false) {
    throw new Error(data?.error || `Request failed (HTTP ${response.status}).`);
  }

  return data as T;
}
