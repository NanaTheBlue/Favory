export interface UserRow {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  token_version: number;
  onboarding_completed: number;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  needsDisplayName: boolean;
  createdAt: string;
}

export interface RegisterInput {
  email: string;
  displayName?: string;
  password: string;
}

export interface UpdateProfileInput {
  displayName: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}

export interface AuthSession {
  token: string;
  user: User;
}

export function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    needsDisplayName: row.onboarding_completed === 0,
    createdAt: row.created_at,
  };
}
