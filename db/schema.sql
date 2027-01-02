-- Safe to run repeatedly. Statements are split on ";" at end of line.
--
-- Every amount is stored in NPR, except in the budget tables at the end. `currency` is only what the user typed
-- it in, for editing.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  github_id BIGINT NOT NULL UNIQUE,
  github_login TEXT NOT NULL,
  -- NULL until the user picks a PIN. Setting it back to NULL resets a forgotten PIN.
  pin_hash TEXT,
  pin_failed_attempts INT NOT NULL DEFAULT 0,
  pin_locked_until TIMESTAMPTZ,
  created_at TIMESTAMP DEFAULT NOW()
);

-- A trip is its own tracker. Linking it shows it in the main tracker as one line, on
-- linked_date and under linked_type. Both are NULL while it isn't linked.
CREATE TABLE IF NOT EXISTS trips (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  linked_date DATE,
  linked_type TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (user_id, slug)
);

CREATE TABLE IF NOT EXISTS banks (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- The tracker it belongs to. NULL means the main one. Never changes.
  trip_id INT REFERENCES trips(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  initial_balance NUMERIC(12,2) NOT NULL CHECK (initial_balance >= 0),
  currency TEXT NOT NULL DEFAULT 'NPR' CHECK (currency IN ('NPR', 'INR')),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS banks_user_idx ON banks (user_id);

-- Money put into a bank after it was added. It raises the balance and is not an expense.
CREATE TABLE IF NOT EXISTS deposits (
  id SERIAL PRIMARY KEY,
  bank_id INT NOT NULL REFERENCES banks(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  note TEXT NOT NULL DEFAULT '',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS deposits_bank_idx ON deposits (bank_id);

-- Money moved between two banks of the same tracker, such as cash from an ATM. Never an expense.
-- Removing one of the banks keeps the row, so the other bank's balance doesn't change.
CREATE TABLE IF NOT EXISTS transfers (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_bank_id INT REFERENCES banks(id) ON DELETE SET NULL,
  to_bank_id INT REFERENCES banks(id) ON DELETE SET NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT NOW(),
  CHECK (from_bank_id <> to_bank_id)
);

CREATE INDEX IF NOT EXISTS transfers_from_idx ON transfers (from_bank_id);

CREATE INDEX IF NOT EXISTS transfers_to_idx ON transfers (to_bank_id);

CREATE INDEX IF NOT EXISTS transfers_user_idx ON transfers (user_id);

-- What the main tracker should stay under. A row counts from its month until the next row, so
-- changing the limit leaves earlier months as they were. A NULL amount means no limit from then on.
CREATE TABLE IF NOT EXISTS monthly_limits (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month DATE NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  amount NUMERIC(12,2) CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'NPR' CHECK (currency IN ('NPR', 'INR')),
  PRIMARY KEY (user_id, month)
);

-- The same for one expense type, on its own or alongside the overall limit.
CREATE TABLE IF NOT EXISTS type_limits (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  month DATE NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  amount NUMERIC(12,2) CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'NPR' CHECK (currency IN ('NPR', 'INR')),
  PRIMARY KEY (user_id, type, month)
);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bank_id INT NOT NULL REFERENCES banks(id) ON DELETE CASCADE,
  -- The tracker it belongs to, always the same as its bank's. NULL means the main one.
  trip_id INT REFERENCES trips(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'NPR' CHECK (currency IN ('NPR', 'INR')),
  type TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS expenses_user_date_idx ON expenses (user_id, date DESC, id DESC);

CREATE INDEX IF NOT EXISTS expenses_bank_idx ON expenses (bank_id);

CREATE INDEX IF NOT EXISTS expenses_trip_idx ON expenses (trip_id);

-- Brings older databases up to date: trips that can be linked and have their own
-- banks, and amounts typed in INR.
ALTER TABLE banks ADD COLUMN IF NOT EXISTS trip_id INT REFERENCES trips(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS banks_trip_idx ON banks (trip_id);

-- Set by the form that adds the row. Sending the same form again, after a lost answer, updates
-- the row instead of adding a second one.
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS request_id UUID UNIQUE;

ALTER TABLE deposits ADD COLUMN IF NOT EXISTS request_id UUID UNIQUE;

ALTER TABLE transfers ADD COLUMN IF NOT EXISTS request_id UUID UNIQUE;

-- The badge colour, a position in BANK_TONES. NULL for banks older than this column, which use their id.
ALTER TABLE banks ADD COLUMN IF NOT EXISTS color SMALLINT CHECK (color >= 0);

-- What amounts are shown and typed in unless the user picks another.
ALTER TABLE users ADD COLUMN IF NOT EXISTS default_currency TEXT NOT NULL DEFAULT 'NPR'
  CHECK (default_currency IN ('NPR', 'INR'));

ALTER TABLE banks ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'NPR'
  CHECK (currency IN ('NPR', 'INR'));

ALTER TABLE expenses ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'NPR'
  CHECK (currency IN ('NPR', 'INR'));

ALTER TABLE trips ADD COLUMN IF NOT EXISTS linked_date DATE;

ALTER TABLE trips ADD COLUMN IF NOT EXISTS linked_type TEXT;

ALTER TABLE trips DROP CONSTRAINT IF EXISTS trips_link_complete;

ALTER TABLE trips ADD CONSTRAINT trips_link_complete
  CHECK ((linked_date IS NULL) = (linked_type IS NULL));

ALTER TABLE expenses DROP CONSTRAINT IF EXISTS expenses_trip_id_fkey;

ALTER TABLE expenses ADD CONSTRAINT expenses_trip_id_fkey
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE;

-- What each tracker lists. tracker_id is a trip, or NULL for the main tracker. A linked trip is
-- one main line whose amount is always the trip's current total, so nothing is stored twice.
CREATE OR REPLACE VIEW tracker_items AS
  SELECT user_id, trip_id AS tracker_id, id, name, amount, type, date, bank_id,
    NULL::int AS linked_trip_id, currency
  FROM expenses
  UNION ALL
  SELECT t.user_id, NULL, t.id, t.name,
    COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.trip_id = t.id), 0),
    t.linked_type, t.linked_date, NULL, t.id, NULL
  FROM trips t
  WHERE t.linked_date IS NOT NULL;

-- The monthly budget of the main tracker. Unlike the tables above, amounts here are kept as they were
-- typed, in their own currency and to four decimals, so a month adds up to the paisa.

-- One import of a spreadsheet. Everything it added goes when its row is deleted.
CREATE TABLE IF NOT EXISTS budget_imports (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  file_sha256 TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, source)
);

-- Where the budget's money is. `set_aside` is money kept for something inside a bank, its parent.
-- `savings` can be with a person. The main bank is the one each month is run from.
CREATE TABLE IF NOT EXISTS accounts (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('bank', 'card', 'savings', 'investment', 'set_aside')),
  parent_id INT REFERENCES accounts(id) ON DELETE SET NULL,
  -- The same bank on the Banks page, if it is there.
  bank_id INT REFERENCES banks(id) ON DELETE SET NULL,
  is_main BOOLEAN NOT NULL DEFAULT FALSE,
  position INT NOT NULL DEFAULT 0,
  import_id INT REFERENCES budget_imports(id) ON DELETE CASCADE,
  source TEXT,
  CHECK (NOT is_main OR kind = 'bank'),
  UNIQUE (import_id, source)
);

CREATE INDEX IF NOT EXISTS accounts_user_idx ON accounts (user_id);

CREATE INDEX IF NOT EXISTS accounts_parent_idx ON accounts (parent_id);

CREATE INDEX IF NOT EXISTS accounts_bank_idx ON accounts (bank_id);

-- What an account was at in a month: what an investment or set-aside held, or a card's limit. In INR.
CREATE TABLE IF NOT EXISTS account_months (
  account_id INT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  month DATE NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  balance NUMERIC(14,4),
  card_limit NUMERIC(14,4) CHECK (card_limit > 0),
  PRIMARY KEY (account_id, month)
);

-- A month's income and its plan. `done` means received or paid. The `carry` kinds are what came over
-- from the month before and what goes on to the next.
CREATE TABLE IF NOT EXISTS budget_lines (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month DATE NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  section TEXT NOT NULL CHECK (section IN ('income', 'plan')),
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  amount NUMERIC(14,4) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('NPR', 'INR')),
  done BOOLEAN NOT NULL DEFAULT FALSE,
  account_id INT REFERENCES accounts(id),
  position INT NOT NULL DEFAULT 0,
  to_check BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT NOT NULL DEFAULT '',
  import_id INT REFERENCES budget_imports(id) ON DELETE CASCADE,
  source TEXT,
  CONSTRAINT budget_lines_kind CHECK (CASE section
    WHEN 'income' THEN kind IN ('salary', 'carry', 'savings', 'investment', 'refund', 'family', 'friend', 'other')
    ELSE kind IN ('bill', 'emi', 'card', 'early_payment', 'personal', 'savings', 'investment', 'family', 'carry', 'other')
  END),
  UNIQUE (import_id, source)
);

CREATE INDEX IF NOT EXISTS budget_lines_user_month_idx ON budget_lines (user_id, month);

CREATE INDEX IF NOT EXISTS budget_lines_account_idx ON budget_lines (account_id);

-- Money changed between currencies through a person. Neither side is spending. What should have come
-- is sent x rate. A NULL amount sent means nobody knows yet where the money came from.
CREATE TABLE IF NOT EXISTS exchanges (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month DATE NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  date DATE CHECK (date >= month AND date < month + INTERVAL '1 month'),
  person TEXT NOT NULL DEFAULT '',
  sent NUMERIC(14,4) CHECK (sent > 0),
  sent_currency TEXT NOT NULL DEFAULT 'INR' CHECK (sent_currency IN ('NPR', 'INR')),
  received NUMERIC(14,4) NOT NULL CHECK (received > 0),
  received_currency TEXT NOT NULL DEFAULT 'NPR' CHECK (received_currency IN ('NPR', 'INR')),
  rate NUMERIC(10,6) CHECK (rate > 0),
  went_to TEXT NOT NULL DEFAULT '',
  to_check BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT NOT NULL DEFAULT '',
  import_id INT REFERENCES budget_imports(id) ON DELETE CASCADE,
  source TEXT,
  CHECK (sent_currency <> received_currency),
  UNIQUE (import_id, source)
);

CREATE INDEX IF NOT EXISTS exchanges_user_month_idx ON exchanges (user_id, month);

-- The rows behind a month: `item` is part of a plan line, such as personal spending; `charge` and
-- `early_payment` are on a card, where a payment is negative; `move` goes into savings or, negative,
-- out of it. A NULL date means only the month is known. Such rows never belong to a calendar day.
CREATE TABLE IF NOT EXISTS budget_entries (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month DATE NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  date DATE CHECK (date >= month AND date < month + INTERVAL '1 month'),
  kind TEXT NOT NULL CHECK (kind IN ('item', 'charge', 'early_payment', 'move')),
  name TEXT NOT NULL,
  amount NUMERIC(14,4) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('NPR', 'INR')),
  account_id INT REFERENCES accounts(id),
  -- The plan line that pays for it.
  line_id INT REFERENCES budget_lines(id) ON DELETE SET NULL,
  exchange_id INT REFERENCES exchanges(id) ON DELETE SET NULL,
  -- False for money that only moved, such as into savings.
  spending BOOLEAN NOT NULL DEFAULT TRUE,
  -- How much of it friends owe, in the same currency, and who they are.
  friend_share NUMERIC(14,4) CHECK (friend_share > 0),
  friends TEXT NOT NULL DEFAULT '',
  position INT NOT NULL DEFAULT 0,
  to_check BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT NOT NULL DEFAULT '',
  import_id INT REFERENCES budget_imports(id) ON DELETE CASCADE,
  source TEXT,
  CHECK ((kind = 'item') = (account_id IS NULL)),
  UNIQUE (import_id, source)
);

CREATE INDEX IF NOT EXISTS budget_entries_user_month_idx ON budget_entries (user_id, month);

CREATE INDEX IF NOT EXISTS budget_entries_account_idx ON budget_entries (account_id, month);

CREATE INDEX IF NOT EXISTS budget_entries_line_idx ON budget_entries (line_id);

CREATE INDEX IF NOT EXISTS budget_entries_exchange_idx ON budget_entries (exchange_id);
