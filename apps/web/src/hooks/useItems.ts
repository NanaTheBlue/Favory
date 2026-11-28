import type { CreateItemInput, Item, UpdateItemInput } from '@favory/api';
import { useCallback, useEffect, useState } from 'react';
import {
  createItem,
  deleteItem,
  fetchItems,
  updateItem,
} from '../services/items.api';

function sortItems(items: Item[]): Item[] {
  return [...items].sort(
    (a, b) => Number(b.isFavorite) - Number(a.isFavorite) || b.id - a.id
  );
}

function toErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export function useItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchItems();
      setItems(sortItems(data));
    } catch (err) {
      setError(
        toErrorMessage(
          err,
          'Could not reach the Cloudflare Worker API. Make sure `npm run dev` is running.'
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    fetchItems()
      .then((data) => {
        if (!cancelled) {
          setItems(sortItems(data));
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            toErrorMessage(
              err,
              'Could not reach the Cloudflare Worker API. Make sure `npm run dev` is running.'
            )
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const addItem = useCallback(async (input: CreateItemInput): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      const created = await createItem(input);
      setItems((prev) => sortItems([created, ...prev]));
      return true;
    } catch (err) {
      setError(toErrorMessage(err, 'Failed to save item'));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const editItem = useCallback(
    async (id: number, input: UpdateItemInput): Promise<boolean> => {
      setPendingId(id);
      setError(null);
      try {
        const updated = await updateItem(id, input);
        setItems((prev) =>
          sortItems(prev.map((entry) => (entry.id === updated.id ? updated : entry)))
        );
        return true;
      } catch (err) {
        setError(toErrorMessage(err, 'Failed to update item'));
        return false;
      } finally {
        setPendingId(null);
      }
    },
    []
  );

  const toggleFavorite = useCallback(
    (item: Item) => editItem(item.id, { isFavorite: !item.isFavorite }),
    [editItem]
  );

  const removeItem = useCallback(async (id: number): Promise<boolean> => {
    setPendingId(id);
    setError(null);
    try {
      await deleteItem(id);
      setItems((prev) => prev.filter((entry) => entry.id !== id));
      return true;
    } catch (err) {
      setError(toErrorMessage(err, 'Failed to delete item'));
      return false;
    } finally {
      setPendingId(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    items,
    loading,
    submitting,
    pendingId,
    error,
    reload,
    addItem,
    editItem,
    toggleFavorite,
    removeItem,
    clearError,
  };
}
