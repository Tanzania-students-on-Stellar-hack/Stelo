-- ============================================================
-- Full safe migration — run this in Supabase SQL editor
-- Handles both fresh databases and existing ones.
-- ============================================================

-- 1. Add secret_key to users if missing
ALTER TABLE users ADD COLUMN IF NOT EXISTS secret_key text;

-- 2. Add owner_email to contacts if missing
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS owner_email text;

-- 3. Back-fill owner_email from users table (only if owner_account_id exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'contacts' AND column_name = 'owner_account_id'
  ) THEN
    UPDATE contacts c
    SET owner_email = u.email
    FROM users u
    WHERE c.owner_account_id = u.account_id
      AND c.owner_email IS NULL;
  END IF;
END $$;

-- 4. Drop owner_account_id if it exists
ALTER TABLE contacts DROP COLUMN IF EXISTS owner_account_id;

-- 5. Recreate index on owner_email
DROP INDEX IF EXISTS idx_contacts_owner;
CREATE INDEX IF NOT EXISTS idx_contacts_owner ON contacts (owner_email);
