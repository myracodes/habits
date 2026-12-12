-- Each habit belongs to a user: the id of their Supabase account, given by the sign-in token.

-- Habits stored before sign-in existed have no owner. There were only test data: they are deleted,
-- with their check-ins (ON DELETE CASCADE).
DELETE FROM habit;

ALTER TABLE habit ADD COLUMN owner_id UUID NOT NULL;

-- The day overview reads the habits of one user.
CREATE INDEX habit_owner_id_idx ON habit (owner_id);
