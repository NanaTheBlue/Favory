import type { CreateItemInput, Item, UpdateItemInput } from '@favory/api';
import { api, throwApiError } from './client';

export async function fetchItems(): Promise<Item[]> {
  const res = await api.api.items.$get();
  if (!res.ok) return throwApiError(res, 'Failed to load items from Worker API');
  const data = await res.json();
  return data.items;
}

export async function createItem(input: CreateItemInput): Promise<Item> {
  const res = await api.api.items.$post({ json: input });
  if (!res.ok) return throwApiError(res, 'Failed to create item');
  const data = await res.json();
  return data.item;
}

export async function updateItem(id: number, input: UpdateItemInput): Promise<Item> {
  const res = await api.api.items[':id'].$patch({
    param: { id: String(id) },
    json: input,
  });
  if (!res.ok) return throwApiError(res, 'Failed to update item');
  const data = await res.json();
  return data.item;
}

export async function deleteItem(id: number): Promise<number> {
  const res = await api.api.items[':id'].$delete({
    param: { id: String(id) },
  });
  if (!res.ok) return throwApiError(res, 'Failed to delete item');
  const data = await res.json();
  return data.deletedId;
}
