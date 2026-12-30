-- Optional short status reply attached when updating a favor's status
ALTER TABLE favors ADD COLUMN status_note TEXT;
ALTER TABLE favors ADD COLUMN status_note_by_id TEXT;
