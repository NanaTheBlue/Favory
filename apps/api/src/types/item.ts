export interface ItemRow {
  id: number;
  title: string;
  notes: string;
  is_favorite: number;
  created_at: string;
  updated_at: string;
}

export interface Item {
  id: number;
  title: string;
  notes: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemInput {
  title: string;
  notes: string;
}

export interface UpdateItemInput {
  title?: string;
  notes?: string;
  isFavorite?: boolean;
}

export interface HealthReport {
  status: 'ok' | 'error';
  database: 'connected' | 'unreachable';
  timestamp: string;
}

export function mapItemRow(row: ItemRow): Item {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    isFavorite: row.is_favorite === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
