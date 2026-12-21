-- The category a habit is in, if any. Deleting a category leaves its habits in none: the use case does
-- it first, and ON DELETE SET NULL is the last line of defence.
ALTER TABLE habit ADD COLUMN category_id UUID REFERENCES category (id) ON DELETE SET NULL;
