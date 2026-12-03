import { type ReactNode, useId } from 'react';
import { PixelIcon, type PixelIconName } from './PixelIcon';
import styles from './Card.module.css';

export type CardVariant =
  | 'board'
  | 'composer'
  | 'postcard'
  | 'roster'
  | 'cartridge';

interface CardProps {
  title?: string;
  subtitle?: string;
  badge?: string;
  icon?: PixelIconName;
  variant?: CardVariant;
  tone?: 'rose' | 'mint';
  children: ReactNode;
}

export function Card({
  title,
  subtitle,
  badge,
  icon,
  variant = 'cartridge',
  tone,
  children,
}: CardProps) {
  const headingId = useId();

  return (
    <section
      className={styles.card}
      data-variant={variant}
      data-tone={tone}
      aria-labelledby={title ? headingId : undefined}
    >
      {variant === 'postcard' && <div className={styles.airmailBar} aria-hidden="true" />}

      {title && (
        <div className={styles.headerBar}>
          <div className={styles.titleBlock}>
            <h2 id={headingId} className={styles.heading}>
              {icon && (
                <span className={styles.iconFrame} aria-hidden="true">
                  <PixelIcon name={icon} size={15} />
                </span>
              )}
              <span>{title}</span>
            </h2>
            {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
          </div>

          {badge ? (
            <span className={styles.headerBadge}>{badge}</span>
          ) : variant === 'postcard' ? (
            <span className={styles.postageStamp} aria-hidden="true">
              7D
            </span>
          ) : variant === 'board' ? (
            <span className={styles.boardPins} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          ) : (
            <span className={styles.cartridgeRidges} aria-hidden="true">
              <span />
              <span />
            </span>
          )}
        </div>
      )}

      <div className={styles.body}>{children}</div>
    </section>
  );
}
