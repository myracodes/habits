-- Pauses of each user, holidays and sick days: the periods missed during them do not break a streak.
-- The constraints repeat the domain rules: a last line of defence if bad data ever reaches the database.

CREATE TABLE pause (
    id         UUID        PRIMARY KEY,
    owner_id   UUID        NOT NULL,
    reason     VARCHAR(20) NOT NULL CHECK (reason IN ('HOLIDAY', 'SICKNESS')),
    start_date DATE        NOT NULL,
    -- The last day, included: the same as the first one for a single day.
    end_date   DATE        NOT NULL,
    CHECK (end_date >= start_date)
);

-- The day overview reads the pauses of one user.
CREATE INDEX pause_owner_id_idx ON pause (owner_id);
