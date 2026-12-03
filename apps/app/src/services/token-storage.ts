import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SESSION_TOKEN_KEY = 'favory_session_token';
const IS_WEB = Platform.OS === 'web';

const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

let cachedToken: string | null = null;

export function getCachedAuthToken(): string | null {
  return IS_WEB ? null : cachedToken;
}

export async function loadAuthToken(): Promise<string | null> {
  if (IS_WEB) return null;
  try {
    const stored = await SecureStore.getItemAsync(
      SESSION_TOKEN_KEY,
      SECURE_STORE_OPTIONS
    );
    cachedToken = stored?.trim() || null;
    return cachedToken;
  } catch {
    cachedToken = null;
    return null;
  }
}

export async function saveAuthToken(token: string): Promise<void> {
  if (IS_WEB) return;
  const trimmed = token.trim();
  cachedToken = trimmed || null;
  if (!trimmed) {
    await clearAuthToken();
    return;
  }
  await SecureStore.setItemAsync(
    SESSION_TOKEN_KEY,
    trimmed,
    SECURE_STORE_OPTIONS
  );
}

export async function clearAuthToken(): Promise<void> {
  cachedToken = null;
  if (IS_WEB) return;
  try {
    await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY, SECURE_STORE_OPTIONS);
  } catch {
    // Ignore cleanup errors when key does not exist
  }
}
