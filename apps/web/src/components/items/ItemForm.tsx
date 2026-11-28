import type { CreateItemInput } from '@favory/api';
import { type FormEvent, useId, useState } from 'react';
import styles from './ItemForm.module.css';

interface ItemFormProps {
  submitting: boolean;
  onCreate: (input: CreateItemInput) => Promise<boolean>;
}

export function ItemForm({ submitting, onCreate }: ItemFormProps) {
  const titleId = useId();
  const notesId = useId();
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const ok = await onCreate({
      title: trimmedTitle,
      notes: notes.trim(),
    });

    if (ok) {
      setTitle('');
      setNotes('');
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor={titleId}>Title</label>
        <input
          id={titleId}
          name="title"
          type="text"
          required
          maxLength={120}
          placeholder="e.g. Cloudflare D1 docs"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={submitting}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor={notesId}>Notes (optional)</label>
        <textarea
          id={notesId}
          name="notes"
          rows={2}
          maxLength={2000}
          placeholder="Stored in SQLite on Cloudflare D1"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          disabled={submitting}
        />
      </div>

      <div className={styles.actions}>
        <button
          type="submit"
          className={styles.submit}
          disabled={submitting || !title.trim()}
        >
          {submitting ? 'Saving...' : 'Save Item'}
        </button>
      </div>
    </form>
  );
}
