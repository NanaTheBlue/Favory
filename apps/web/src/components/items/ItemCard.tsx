import type { Item, UpdateItemInput } from '@favory/api';
import { type FormEvent, useId, useState } from 'react';
import styles from './ItemCard.module.css';

interface ItemCardProps {
  item: Item;
  busy: boolean;
  onToggleFavorite: (item: Item) => Promise<boolean>;
  onUpdate: (id: number, input: UpdateItemInput) => Promise<boolean>;
  onDelete: (id: number) => Promise<boolean>;
}

export function ItemCard({
  item,
  busy,
  onToggleFavorite,
  onUpdate,
  onDelete,
}: ItemCardProps) {
  const editTitleId = useId();
  const editNotesId = useId();
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(item.title);
  const [draftNotes, setDraftNotes] = useState(item.notes);

  function startEditing() {
    setDraftTitle(item.title);
    setDraftNotes(item.notes);
    setEditing(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = draftTitle.trim();
    if (!trimmedTitle) return;

    const ok = await onUpdate(item.id, {
      title: trimmedTitle,
      notes: draftNotes.trim(),
    });
    if (ok) {
      setEditing(false);
    }
  }

  return (
    <li className={styles.row}>
      {editing ? (
        <form className={styles.editForm} onSubmit={handleSave}>
          <label htmlFor={editTitleId} className="sr-only">
            Title
          </label>
          <input
            id={editTitleId}
            type="text"
            required
            maxLength={120}
            aria-label="Edit item title"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            disabled={busy}
          />
          <label htmlFor={editNotesId} className="sr-only">
            Notes
          </label>
          <textarea
            id={editNotesId}
            rows={2}
            maxLength={2000}
            aria-label="Edit item notes"
            value={draftNotes}
            onChange={(e) => setDraftNotes(e.target.value)}
            disabled={busy}
          />
          <div className={styles.actions}>
            <button
              type="submit"
              className={`${styles.button} ${styles.primary}`}
              disabled={busy || !draftTitle.trim()}
            >
              Save
            </button>
            <button
              type="button"
              className={styles.button}
              disabled={busy}
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className={styles.body}>
            <h3 className={styles.title}>
              {item.isFavorite ? '★ ' : ''}
              {item.title}
            </h3>
            {item.notes && <p className={styles.notes}>{item.notes}</p>}
            <p className={styles.time}>
              ID #{item.id} · Updated {new Date(item.updatedAt).toLocaleString()}
            </p>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              disabled={busy}
              onClick={() => void onToggleFavorite(item)}
            >
              {item.isFavorite ? 'Unstar' : 'Star'}
            </button>
            <button
              type="button"
              className={styles.button}
              disabled={busy}
              onClick={startEditing}
            >
              Edit
            </button>
            <button
              type="button"
              className={`${styles.button} ${styles.danger}`}
              disabled={busy}
              onClick={() => void onDelete(item.id)}
            >
              Delete
            </button>
          </div>
        </>
      )}
    </li>
  );
}
