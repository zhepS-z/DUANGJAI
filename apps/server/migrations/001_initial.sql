CREATE TABLE users (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name text CHECK (char_length(display_name) <= 40),
  birth_date   date,
  birth_time   time,
  mbti_type    char(4),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- Only a hash of the cookie is kept, so a database leak does not expose live sessions
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);

-- Reference rows for integrity. Meanings stay in packages/core, the single source of truth
CREATE TABLE tarot_cards (
  id      text PRIMARY KEY,
  slug    text NOT NULL UNIQUE,
  name    text NOT NULL,
  name_th text NOT NULL,
  arcana  text NOT NULL CHECK (arcana IN ('major', 'minor')),
  suit    text CHECK (suit IN ('wands', 'cups', 'swords', 'pentacles')),
  rank    smallint NOT NULL
);

CREATE TABLE tarot_readings (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  reading_mode   text NOT NULL CHECK (reading_mode IN ('pick', 'auto', 'love')),
  reading_topic  text NOT NULL,
  interpretation jsonb NOT NULL,
  share_token    text UNIQUE,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tarot_readings_history ON tarot_readings (user_id, created_at DESC, id DESC);

CREATE TABLE reading_cards (
  reading_id     uuid NOT NULL REFERENCES tarot_readings ON DELETE CASCADE,
  position       smallint NOT NULL CHECK (position BETWEEN 0 AND 4),
  tarot_card_id  text NOT NULL REFERENCES tarot_cards,
  orientation    text NOT NULL CHECK (orientation IN ('upright', 'reversed')),
  interpretation text NOT NULL,
  PRIMARY KEY (reading_id, position),
  UNIQUE (reading_id, tarot_card_id)
);

-- The other person never gets a birth date or time here. See docs/ARCHITECTURE.md
CREATE TABLE relationships (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  relationship_type text NOT NULL CHECK (relationship_type IN ('crush', 'interest', 'partner', 'ex')),
  other_name        text NOT NULL DEFAULT '' CHECK (char_length(other_name) <= 40),
  other_mbti        char(4),
  UNIQUE (user_id, relationship_type, other_name)
);

CREATE TABLE relationship_readings (
  reading_id             uuid PRIMARY KEY REFERENCES tarot_readings ON DELETE CASCADE,
  relationship_id        uuid NOT NULL REFERENCES relationships ON DELETE CASCADE,
  compatibility_analysis jsonb NOT NULL,
  communication_analysis jsonb NOT NULL,
  recommendations        jsonb NOT NULL
);
CREATE INDEX relationship_readings_relationship ON relationship_readings (relationship_id);
