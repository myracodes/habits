-- A habit may also be counted over a year, e.g. once a year.

-- PostgreSQL named this constraint itself in V1: <table>_<column>_check.
ALTER TABLE habit
    DROP CONSTRAINT habit_frequency_cadence_check,
    ADD CONSTRAINT habit_frequency_cadence_check
        CHECK (frequency_cadence IN ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'));
