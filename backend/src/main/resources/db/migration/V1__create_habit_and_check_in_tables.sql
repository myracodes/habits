-- Habits and their check-ins.
-- The constraints repeat some domain rules: a last line of defence if bad data ever reaches the database.

CREATE TABLE habit (
    id                UUID         PRIMARY KEY,
    name              VARCHAR(100) NOT NULL,
    frequency_times   INTEGER      NOT NULL CHECK (frequency_times >= 1),
    frequency_cadence VARCHAR(10)  NOT NULL CHECK (frequency_cadence IN ('DAILY', 'WEEKLY', 'MONTHLY'))
);

CREATE TABLE check_in (
    id       UUID PRIMARY KEY,
    -- A check-in always belongs to an existing habit, and disappears with it.
    habit_id UUID NOT NULL REFERENCES habit (id) ON DELETE CASCADE,
    date     DATE NOT NULL
);

-- The day overview reads check-ins by date range.
CREATE INDEX check_in_date_idx ON check_in (date);

-- Deleting a habit's check-ins looks them up by habit.
CREATE INDEX check_in_habit_id_idx ON check_in (habit_id);
