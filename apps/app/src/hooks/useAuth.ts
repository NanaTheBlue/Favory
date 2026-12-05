import type { LoginInput, RegisterInput, User } from '@favory/api';
import { useCallback, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  IS_WEB,
  loginAccount,
  logoutAccount,
  registerAccount,
  updateProfile,
} from '../services/api';
import { clearAuthToken, loadAuthToken } from '../services/token-storage';

function getError(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!IS_WEB && !(await loadAuthToken())) {
        if (!cancelled) setInitializing(false);
        return;
      }
      try {
        const currentUser = await fetchCurrentUser();
        if (!cancelled) setUser(currentUser);
      } catch {
        if (!IS_WEB) await clearAuthToken();
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      setUser(await registerAccount(input));
      return true;
    } catch (err) {
      setError(getError(err, 'Could not register account'));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const login = useCallback(async (input: LoginInput): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      setUser(await loginAccount(input));
      return true;
    } catch (err) {
      setError(getError(err, 'Could not sign in'));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAccount();
      setUser(null);
      setError(null);
    } catch (err) {
      setError(getError(err, 'Could not sign out — check your connection'));
    }
  }, []);

  const updateDisplayName = useCallback(async (displayName: string): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      setUser(await updateProfile({ displayName }));
      return true;
    } catch (err) {
      setError(getError(err, 'Could not update display name'));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    user,
    initializing,
    submitting,
    error,
    register,
    login,
    logout,
    updateDisplayName,
    clearError,
  };
}
