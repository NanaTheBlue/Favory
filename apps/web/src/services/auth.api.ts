import type { LoginInput, RegisterInput, User } from '@favory/api';
import { api, throwApiError } from './client';

export async function registerAccount(input: RegisterInput): Promise<User> {
  const res = await api.api.auth.register.$post({ json: input });
  if (!res.ok) return throwApiError(res, 'Failed to create account');
  const data = await res.json();
  return data.user;
}

export async function loginAccount(input: LoginInput): Promise<User> {
  const res = await api.api.auth.login.$post({ json: input });
  if (!res.ok) return throwApiError(res, 'Failed to sign in');
  const data = await res.json();
  return data.user;
}

export async function logoutAccount(): Promise<void> {
  const res = await api.api.auth.logout.$post();
  if (!res.ok) return throwApiError(res, 'Failed to sign out');
}

export async function fetchCurrentUser(): Promise<User> {
  const res = await api.api.auth.me.$get();
  if (!res.ok) return throwApiError(res, 'Session expired');
  const data = await res.json();
  return data.user;
}
