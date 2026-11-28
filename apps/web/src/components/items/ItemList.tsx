import type { Item, UpdateItemInput } from '@favory/api';
import { ItemCard } from './ItemCard';
import styles from './ItemList.module.css';

interface ItemListProps {
  items: Item[];
  loading: boolean;
  pendingId: number | null;
  onToggleFavorite: (item: Item) => Promise<boolean>;
  onUpdate: (id: number, input: UpdateItemInput) => Promise<boolean>;
  onDelete: (id: number) => Promise<boolean>;
}

export function ItemList({
  items,
  loading,
  pendingId,
  onToggleFavorite,
  onUpdate,
  onDelete,
}: ItemListProps) {
  if (loading) {
    return <p className={styles.empty}>Loading from D1...</p>;
  }

  if (items.length === 0) {
    return (
      <p className={styles.empty}>No items yet. Add one above to test D1 persistence.</p>
    );
  }

  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <ItemCard
          key={item.id}
          item={item}
          busy={pendingId === item.id}
          onToggleFavorite={onToggleFavorite}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
