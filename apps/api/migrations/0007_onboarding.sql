-- Track whether a user has chosen their display name (existing users default to completed = 1)
ALTER TABLE users ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 1;
