-- The last day an archived habit was followed; null while it is followed.
ALTER TABLE habit ADD COLUMN archived_on DATE;
