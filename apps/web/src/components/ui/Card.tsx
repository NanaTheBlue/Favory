import { type ReactNode, useId } from 'react';
import { PixelIcon, type PixelIconName } from './PixelIcon';
import styles from './Card.module.css';

interface CardProps {
  title?: string;
  icon?: PixelIconName;
  children: ReactNode;
}

export function Card({ title, icon, children }: CardProps) {
  const headingId = useId();

  return (
    <section
      className={styles.card}
      aria-labelledby={title ? headingId : undefined}
    >
      {title && (
        <div className={styles.headerBar}>
          <h2 id={headingId} className={styles.heading}>
            {icon && <PixelIcon name={icon} size={16} />}
            <span>{title}</span>
          </h2>
          <span className={styles.cornerDots} aria-hidden="true">
            <span />
            <span />
          </span>
        </div>
      )}
      <div className={styles.body}>{children}</div>
    </section>
  );
}
