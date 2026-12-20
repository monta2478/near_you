-- Dedicated Admin Table (Email + Password authentication)
CREATE TABLE IF NOT EXISTS admins (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name          VARCHAR(100) NOT NULL DEFAULT 'Admin',
  email              VARCHAR(255) NOT NULL UNIQUE,
  password_hash      TEXT NOT NULL,
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  failed_login_count SMALLINT NOT NULL DEFAULT 0,
  locked_until       TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_admins_email_lower ON admins (LOWER(email));

-- Dedicated Refresh Tokens table for Admin sessions
CREATE TABLE IF NOT EXISTS admin_refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id    UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  family_id   UUID NOT NULL,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  replaced_by UUID,
  user_agent  TEXT,
  ip          INET,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_art_admin  ON admin_refresh_tokens(admin_id);
CREATE INDEX IF NOT EXISTS idx_art_family ON admin_refresh_tokens(family_id);
CREATE INDEX IF NOT EXISTS idx_art_expiry ON admin_refresh_tokens(expires_at);

-- Re-point nid_verifications.reviewed_by FK from users(id) to admins(id)
ALTER TABLE nid_verifications DROP CONSTRAINT IF EXISTS nid_verifications_reviewed_by_fkey;
UPDATE nid_verifications SET reviewed_by = NULL WHERE reviewed_by IS NOT NULL;
ALTER TABLE nid_verifications
  ADD CONSTRAINT nid_verifications_reviewed_by_fkey
  FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL;
