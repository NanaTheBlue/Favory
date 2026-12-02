-- Add per-user token_version so sign-out revokes active JWT sessions server-side
ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
