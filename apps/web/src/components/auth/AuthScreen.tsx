import type { InvitePreview, LoginInput, RegisterInput } from '@favory/api';
import { type FormEvent, useId, useState } from 'react';
import { Alert } from '../ui/Alert';
import { Card } from '../ui/Card';
import { PixelIcon } from '../ui/PixelIcon';
import styles from './AuthScreen.module.css';

interface AuthScreenProps {
  submitting: boolean;
  error: string | null;
  invitePreview: InvitePreview | null;
  onClearError: () => void;
  onLogin: (input: LoginInput) => Promise<boolean>;
  onRegister: (input: RegisterInput) => Promise<boolean>;
}

export function AuthScreen({
  submitting,
  error,
  invitePreview,
  onClearError,
  onLogin,
  onRegister,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function switchMode(nextMode: 'register' | 'login') {
    setMode(nextMode);
    onClearError();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === 'register') {
      await onRegister({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
      });
    } else {
      await onLogin({
        email: email.trim(),
        password,
      });
    }
  }

  return (
    <div className={styles.wrapper}>
      <section className={styles.hero} aria-label="About Favory">
        <PixelIcon name="double-heart" size={44} />
        <h2 className={styles.heroTitle}>PLAYER 1 + PLAYER 2</h2>
        <p className={styles.tagline}>
          A cozy pixel quest log for couples — send a invite link and
          track everyday favors!
        </p>

        {invitePreview && invitePreview.status === 'active' && (
          <div className={styles.inviteCallout}>
            <PixelIcon name="letter" size={28} />
            <span>
              <strong>{invitePreview.inviterDisplayName}</strong> sent you a partner
              invite! Create an account or sign in to accept.
            </span>
          </div>
        )}

        <ul className={styles.stepsList}>
          <li className={styles.stepItem}>
            <PixelIcon name="heart" size={22} />
            <div>
              <span className={styles.stepLabel}>1. CREATE ACCOUNT</span>
              <span className={styles.stepDesc}>Sign up in seconds</span>
            </div>
          </li>
          <li className={styles.stepItem}>
            <PixelIcon name="letter" size={22} />
            <div>
              <span className={styles.stepLabel}>2. SEND LOVE LINK</span>
              <span className={styles.stepDesc}>Share a one-tap invite URL</span>
            </div>
          </li>
          <li className={styles.stepItem}>
            <PixelIcon name="cake" size={22} />
            <div>
              <span className={styles.stepLabel}>3. TRADE FAVORS</span>
              <span className={styles.stepDesc}>Coffee runs, rides &amp; cozy treats</span>
            </div>
          </li>
        </ul>
      </section>

      <div className={styles.formColumn}>
        {error && <Alert message={error} onDismiss={onClearError} />}

        <Card title={mode === 'register' ? 'NEW ACCOUNT' : 'SIGN IN'} icon="heart">
          <div className={styles.modeSwitch} role="tablist" aria-label="Account mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`${styles.modeBtn} ${mode === 'register' ? styles.modeActive : ''}`}
              onClick={() => switchMode('register')}
            >
              REGISTER
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`${styles.modeBtn} ${mode === 'login' ? styles.modeActive : ''}`}
              onClick={() => switchMode('login')}
            >
              SIGN IN
            </button>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className={styles.field}>
                <label htmlFor={nameId}>DISPLAY NAME</label>
                <input
                  id={nameId}
                  name="displayName"
                  type="text"
                  required
                  maxLength={60}
                  autoComplete="name"
                  placeholder="Alex"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={submitting}
                />
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor={emailId}>EMAIL</label>
              <input
                id={emailId}
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                placeholder="alex@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor={passwordId}>PASSWORD</label>
              <input
                id={passwordId}
                name="password"
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                maxLength={128}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                placeholder={mode === 'register' ? '8+ characters' : 'Your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
              />
            </div>

            <button type="submit" className={styles.submit} disabled={submitting}>
              {submitting
                ? 'LOADING...'
                : mode === 'register'
                  ? 'START TOGETHER ♥'
                  : 'ENTER APP ♥'}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
