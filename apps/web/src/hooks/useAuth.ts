import type { LoginInput, RegisterInput, User } from '@favory/api';
import { useCallback, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '../services/auth.api';

function toErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      const createdUser = await registerAccount(input);
      setUser(createdUser);
      return true;
    } catch (err) {
      setError(toErrorMessage(err, 'Could not register account'));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const login = useCallback(async (input: LoginInput): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      const signedInUser = await loginAccount(input);
      setUser(signedInUser);
      return true;
    } catch (err) {
      setError(toErrorMessage(err, 'Could not sign in'));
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
      setError(toErrorMessage(err, 'Could not sign out — check your connection'));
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
    clearError,
  };
}
