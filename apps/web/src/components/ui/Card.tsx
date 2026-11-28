import { type ReactNode, useId } from 'react';
import styles from './Card.module.css';

interface CardProps {
  title?: string;
  children: ReactNode;
}

export function Card({ title, children }: CardProps) {
  const headingId = useId();

  return (
    <section className={styles.card} aria-labelledby={title ? headingId : undefined}>
      {title && (
        <h2 id={headingId} className={styles.heading}>
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}
