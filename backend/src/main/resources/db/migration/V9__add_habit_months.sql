-- The months when a yearly habit should be done, e.g. 2 and 4 for February to April, numbered like
-- Java's Month.getValue(). They only tell the app when to show it: they change nothing to what counts.

-- From January to December by default: the habits stored before had no months of their own. The default
-- stays, as the version of the API before this one still saves habits while the new one starts.
ALTER TABLE habit
    ADD COLUMN frequency_first_month INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN frequency_last_month  INTEGER NOT NULL DEFAULT 12,
    -- The rules of the domain's MonthRange and Frequency, as a last line of defence: months in order,
    -- within a year, and chosen for a yearly habit only.
    ADD CONSTRAINT habit_frequency_months_check CHECK (
        frequency_first_month >= 1
        AND frequency_last_month <= 12
        AND frequency_first_month <= frequency_last_month
        AND (frequency_cadence = 'YEARLY' OR (frequency_first_month = 1 AND frequency_last_month = 12))
    );
