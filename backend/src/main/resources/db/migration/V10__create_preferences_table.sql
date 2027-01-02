-- How each user likes the app to look: a row per user, at most. A user who never chose anything has
-- none: the defaults are in the domain (Preferences), not here.

CREATE TABLE preferences (
    owner_id     UUID    PRIMARY KEY,
    badges_shown BOOLEAN NOT NULL
);
