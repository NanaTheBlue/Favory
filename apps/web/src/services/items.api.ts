import type { CreateItemInput, Item, UpdateItemInput } from '@favory/api';
import { api, assertOk } from './client';

export async function fetchItems(): Promise<Item[]> {
  const res = await api.api.items.$get();
  await assertOk(res, 'Failed to load items from Worker API');
  const data = await res.json();
  return data.items;
}

export async function createItem(input: CreateItemInput): Promise<Item> {
  const res = await api.api.items.$post({ json: input });
  await assertOk(res, 'Failed to create item');
  const data = await res.json();
  return data.item;
}

export async function updateItem(id: number, input: UpdateItemInput): Promise<Item> {
  const res = await api.api.items[':id'].$patch({
    param: { id: String(id) },
    json: input,
  });
  await assertOk(res, 'Failed to update item');
  const data = await res.json();
  return data.item;
}

export async function deleteItem(id: number): Promise<number> {
  const res = await api.api.items[':id'].$delete({
    param: { id: String(id) },
  });
  await assertOk(res, 'Failed to delete item');
  const data = await res.json();
  return data.deletedId;
}
