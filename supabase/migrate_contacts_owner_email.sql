-- Migration: rename contacts.owner_account_id → contacts.owner_email
-- Run this once against your existing Supabase database.

-- 1. Add the new column
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS owner_email text;

-- 2. Back-fill from the users table (join on account_id)
UPDATE contacts c
SET owner_email = u.email
FROM users u
WHERE c.owner_account_id = u.account_id;

-- 3. Make it NOT NULL now that it's populated
ALTER TABLE contacts ALTER COLUMN owner_email SET NOT NULL;

-- 4. Drop the old column and its index
DROP INDEX IF EXISTS idx_contacts_owner;
ALTER TABLE contacts DROP COLUMN IF EXISTS owner_account_id;

-- 5. Re-create index on the new column
CREATE INDEX IF NOT EXISTS idx_contacts_owner ON contacts (owner_email);
