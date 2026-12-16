-- The days of the week a habit is due, named like Java's DayOfWeek: e.g. {SUNDAY} for a daily habit
-- due on Sundays only. Weekly and monthly habits are due every day: their target counts over the period.

-- Habits stored before were due every day.
ALTER TABLE habit
    ADD COLUMN frequency_days TEXT[] NOT NULL
        DEFAULT ARRAY['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

-- The default was only for them: from now on, the API always says which days.
ALTER TABLE habit ALTER COLUMN frequency_days DROP DEFAULT;

-- The rules of the domain's Frequency, as a last line of defence: at least one day, only day names,
-- and chosen days for a daily habit only.
ALTER TABLE habit ADD CONSTRAINT habit_frequency_days_check CHECK (
    cardinality(frequency_days) >= 1
    AND frequency_days <@ ARRAY['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
    AND (frequency_cadence = 'DAILY'
        OR frequency_days @> ARRAY['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'])
);
