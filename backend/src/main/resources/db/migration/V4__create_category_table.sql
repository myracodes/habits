-- Categories made by each user to group their habits, e.g. "Health".
-- The constraints repeat the domain rules: a last line of defence if bad data ever reaches the database.

CREATE TABLE category (
    id       UUID        PRIMARY KEY,
    owner_id UUID        NOT NULL,
    name     VARCHAR(50) NOT NULL,
    colour   VARCHAR(20) NOT NULL
        CHECK (colour IN ('LEMON', 'PEACH', 'ROSE', 'ORCHID', 'PERIWINKLE', 'BLUE', 'SKY', 'MINT')),
    position INTEGER     NOT NULL CHECK (position >= 0)
);

-- The day overview reads the categories of one user.
CREATE INDEX category_owner_id_idx ON category (owner_id);
