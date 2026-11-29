import type {
  AddFavorCommand,
  Favor,
  UpdatableFavorStatus,
} from '@favory/api';
import { api, throwApiError } from './client';

export type CreateFavorPayload = Omit<AddFavorCommand, 'idempotencyKey'>;

export async function fetchFavors(partnerId?: string): Promise<Favor[]> {
  const res = await api.api.favors.$get({
    query: partnerId ? { partnerId } : {},
  });
  if (!res.ok) return throwApiError(res, 'Failed to load favors');
  const data = await res.json();
  return data.favors;
}

export async function createFavor(
  payload: CreateFavorPayload,
  idempotencyKey: string
): Promise<Favor> {
  const res = await api.api.favors.$post(
    { json: payload },
    { headers: { 'Idempotency-Key': idempotencyKey } }
  );
  if (!res.ok) return throwApiError(res, 'Failed to add favor');
  const data = await res.json();
  return data.favor;
}

export async function updateFavorStatus(
  id: string,
  status: UpdatableFavorStatus
): Promise<Favor> {
  const res = await api.api.favors[':id'].status.$patch({
    param: { id },
    json: { status },
  });
  if (!res.ok) return throwApiError(res, 'Failed to update favor');
  const data = await res.json();
  return data.favor;
}
