import styles from './Alert.module.css';

interface AlertProps {
  message: string;
  onDismiss?: () => void;
}

export function Alert({ message, onDismiss }: AlertProps) {
  return (
    <div className={styles.alert} role="alert">
      <span>{message}</span>
      {onDismiss && (
        <button type="button" className={styles.dismiss} onClick={onDismiss}>
          Dismiss
        </button>
      )}
    </div>
  );
}
