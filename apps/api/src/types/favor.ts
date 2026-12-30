export const FAVOR_CATEGORIES = [
  'general',
  'errand',
  'chore',
  'ride',
  'food',
  'other',
] as const;

export const FAVOR_ROLES = ['request', 'offer'] as const;

export const FAVOR_STATUSES = [
  'pending',
  'accepted',
  'completed',
  'declined',
  'cancelled',
] as const;

export const UPDATABLE_FAVOR_STATUSES = [
  'accepted',
  'completed',
  'declined',
  'cancelled',
] as const;

export type FavorCategory = (typeof FAVOR_CATEGORIES)[number];
export type FavorRole = (typeof FAVOR_ROLES)[number];
export type FavorStatus = (typeof FAVOR_STATUSES)[number];
export type UpdatableFavorStatus = (typeof UPDATABLE_FAVOR_STATUSES)[number];

export interface FavorRow {
  id: string;
  created_by_id: string;
  requester_id: string;
  requester_name: string;
  recipient_id: string;
  recipient_name: string;
  title: string;
  description: string;
  category: FavorCategory;
  status: FavorStatus;
  due_at: string | null;
  status_note: string | null;
  status_note_by_id: string | null;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface Favor {
  id: string;
  createdById: string;
  requesterId: string;
  requesterName: string;
  recipientId: string;
  recipientName: string;
  title: string;
  description: string;
  category: FavorCategory;
  status: FavorStatus;
  dueAt: string | null;
  statusNote: string | null;
  statusNoteById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AddFavorCommand {
  partnerId: string;
  role: FavorRole;
  title: string;
  description: string;
  category: FavorCategory;
  dueAt?: string;
  idempotencyKey?: string;
}

export interface CreateFavorRecord {
  id: string;
  createdById: string;
  requesterId: string;
  recipientId: string;
  title: string;
  description: string;
  category: FavorCategory;
  dueAt: string | null;
  idempotencyKey: string | null;
}

export interface AddFavorResult {
  favor: Favor;
  replayed: boolean;
}

export function mapFavorRow(row: FavorRow): Favor {
  return {
    id: row.id,
    createdById: row.created_by_id,
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    recipientId: row.recipient_id,
    recipientName: row.recipient_name,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    dueAt: row.due_at,
    statusNote: row.status_note,
    statusNoteById: row.status_note_by_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
