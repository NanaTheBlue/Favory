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
        <div className={styles.screenBezel}>
          <div className={styles.screenHeader}>
            <span className={styles.screenTag}>2-PLAYER CO-OP</span>
            <span className={styles.screenDots} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </div>
          <div className={styles.screenBody}>
            <span className={styles.heroEmblem}>
              <PixelIcon name="double-heart" size={40} />
            </span>
            <h2 className={styles.heroTitle}>PLAYER 1 + PLAYER 2</h2>
            <p className={styles.tagline}>
              A cozy quest log for couples — send a love-letter link and trade
              everyday favors like collectible tickets.
            </p>
          </div>
        </div>

        {invitePreview && invitePreview.status === 'active' && (
          <div className={styles.inviteCallout}>
            <div className={styles.calloutStripe} aria-hidden="true" />
            <div className={styles.calloutInner}>
              <span className={styles.calloutStamp}>
                <PixelIcon name="letter" size={24} />
              </span>
              <span>
                <strong>{invitePreview.inviterDisplayName}</strong> sent you a
                partner invite! Create an account or sign in to accept.
              </span>
            </div>
          </div>
        )}

        <ul className={styles.stepsList}>
          <li className={styles.stepItem} data-step="rose">
            <span className={styles.stepIcon}>
              <PixelIcon name="heart" size={20} />
            </span>
            <div>
              <span className={styles.stepLabel}>01 · CREATE SAVE FILE</span>
              <span className={styles.stepDesc}>Sign up in seconds</span>
            </div>
          </li>
          <li className={styles.stepItem} data-step="sky">
            <span className={styles.stepIcon}>
              <PixelIcon name="letter" size={20} />
            </span>
            <div>
              <span className={styles.stepLabel}>02 · SEND LOVE LETTER</span>
              <span className={styles.stepDesc}>Share a one-tap invite URL</span>
            </div>
          </li>
          <li className={styles.stepItem} data-step="mint">
            <span className={styles.stepIcon}>
              <PixelIcon name="cake" size={20} />
            </span>
            <div>
              <span className={styles.stepLabel}>03 · TRADE FAVOR TICKETS</span>
              <span className={styles.stepDesc}>Coffee runs, rides &amp; cozy treats</span>
            </div>
          </li>
        </ul>
      </section>

      <div className={styles.formColumn}>
        {error && <Alert message={error} onDismiss={onClearError} />}

        <Card
          title={mode === 'register' ? 'NEW SAVE SLOT' : 'CONTINUE GAME'}
          subtitle={
            mode === 'register'
              ? 'Start your shared favor board'
              : 'Pick up right where you left off'
          }
          icon={mode === 'register' ? 'heart' : 'sparkle'}
          variant="cartridge"
        >
          <div className={styles.modeSwitch} role="tablist" aria-label="Account mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`${styles.modeBtn} ${styles.modeRegister} ${mode === 'register' ? styles.modeActive : ''}`}
              onClick={() => switchMode('register')}
            >
              REGISTER
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`${styles.modeBtn} ${styles.modeLogin} ${mode === 'login' ? styles.modeActive : ''}`}
              onClick={() => switchMode('login')}
            >
              SIGN IN
            </button>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className={styles.field}>
                <label htmlFor={nameId}>Display name</label>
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
              <label htmlFor={emailId}>Email</label>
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
              <label htmlFor={passwordId}>Password</label>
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

            <button
              type="submit"
              className={`${styles.submit} ${mode === 'login' ? styles.submitLogin : ''}`}
              disabled={submitting}
            >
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
