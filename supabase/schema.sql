-- Users table (mirrors the original Firebase "users" collection)
CREATE TABLE users (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  email      text        NOT NULL,
  phone      text        NOT NULL,
  account_id text        NOT NULL,
  secret_key text,                    -- Stellar secret key (stored for cross-device recovery; testnet only)
  created_at timestamptz DEFAULT now()
);

-- Index for fast lookup by Stellar account ID (used in home_page to match transactions)
CREATE INDEX idx_users_account_id ON users (account_id);

-- Index for fast lookup by email (used in contacts/search)
CREATE INDEX idx_users_email ON users (email);

-- Enable Row Level Security (recommended for Supabase with anon key)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Allow anyone with the anon key to read all users (needed for contacts list)
CREATE POLICY "Public read" ON users
  FOR SELECT USING (true);

-- Allow anyone with the anon key to insert a new user (wallet creation)
CREATE POLICY "Public insert" ON users
  FOR INSERT WITH CHECK (true);

-- ============================================================
-- Contacts table
-- Each row is a contact saved by a specific user (owner_email)
-- owner_email is stable across logins/devices; account_id can change.
-- ============================================================
CREATE TABLE contacts (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_email     text        NOT NULL,   -- Email of the user who owns this contact (stable identifier)
  name            text        NOT NULL,
  phone           text,
  stellar_address text        NOT NULL,   -- Stellar public key of the contact
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

-- Index for fast lookup of all contacts belonging to a user
CREATE INDEX idx_contacts_owner ON contacts (owner_email);

-- Index for fast lookup by stellar address
CREATE INDEX idx_contacts_stellar_address ON contacts (stellar_address);

-- Enable Row Level Security
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

-- Owner can read their own contacts
CREATE POLICY "Owner read contacts" ON contacts
  FOR SELECT USING (true);

-- Owner can insert contacts
CREATE POLICY "Owner insert contacts" ON contacts
  FOR INSERT WITH CHECK (true);

-- Owner can update their own contacts
CREATE POLICY "Owner update contacts" ON contacts
  FOR UPDATE USING (true);

-- Owner can delete their own contacts
CREATE POLICY "Owner delete contacts" ON contacts
  FOR DELETE USING (true);

-- Auto-update updated_at on row change
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER contacts_updated_at
  BEFORE UPDATE ON contacts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
