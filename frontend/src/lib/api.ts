import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

function resolveBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
  if (configured) {
    if (!__DEV__ && !configured.startsWith('https://')) throw new Error('EXPO_PUBLIC_API_URL must use https in release builds.');
    return configured;
  }
  if (!__DEV__) throw new Error('EXPO_PUBLIC_API_URL is not set.');
  // The phone reaches the API on the same computer that serves the app
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `http://${host}:4000`;
}

const baseUrl = `${resolveBaseUrl()}/api/v1`;
const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    readonly status: number, // 0 = the server was not reached
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/* Tokens: the access token lives in memory, the refresh token in the Keychain / Keystore. */

const REFRESH_KEY = 'refresh-token';
const storeOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

let accessToken: string | null = null;
let refreshing: Promise<void> | null = null;
let onSessionEnd: () => void = () => {};

export const setSessionEndHandler = (handler: () => void) => {
  onSessionEnd = handler;
};
export const hasStoredSession = async () => (await SecureStore.getItemAsync(REFRESH_KEY, storeOptions)) !== null;

export async function saveTokens(tokens: Tokens) {
  await SecureStore.setItemAsync(REFRESH_KEY, tokens.refreshToken, storeOptions);
  accessToken = tokens.accessToken;
}

export async function clearTokens() {
  accessToken = null;
  await SecureStore.deleteItemAsync(REFRESH_KEY, storeOptions);
}

async function send(path: string, init: { method: string; body?: unknown; token?: string | null }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(baseUrl + path, {
      method: init.method,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(init.body !== undefined && { 'Content-Type': 'application/json' }),
        ...(init.token && { Authorization: `Bearer ${init.token}` }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (response.ok) return data;
    throw new ApiError(response.status, data?.error?.code ?? 'unknown', data?.error?.message ?? 'Something went wrong.', data?.error?.fields);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, 'offline', 'Can’t reach the server. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
}

/** Shared by all callers, so many expired requests trigger one refresh. */
function refreshSession() {
  refreshing ??= (async () => {
    const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY, storeOptions);
    if (!refreshToken) throw new ApiError(401, 'unauthorized', 'Please sign in again.');
    await saveTokens(await send('/auth/refresh', { method: 'POST', body: { refreshToken } }));
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Authenticated request. Being offline never signs anyone out; only a rejected refresh token does. */
export async function api<T>(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<T> {
  try {
    if (!accessToken) await refreshSession();
    try {
      return await send(path, { method, body, token: accessToken });
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      await refreshSession();
      return await send(path, { method, body, token: accessToken });
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) onSessionEnd();
    throw error;
  }
}

export const publicApi = <T>(path: string, body: unknown): Promise<T> => send(path, { method: 'POST', body });
