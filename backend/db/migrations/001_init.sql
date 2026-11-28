CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ENUMS
CREATE TYPE user_role        AS ENUM ('customer','mechanic','admin');
CREATE TYPE nid_status       AS ENUM ('not_submitted','pending','approved','rejected');
CREATE TYPE nid_review_status AS ENUM ('pending','approved','rejected');
CREATE TYPE request_status   AS ENUM ('searching','accepted','completed','cancelled','expired');
CREATE TYPE dispatch_status  AS ENUM ('sent','accepted','rejected','timeout','cancelled');
CREATE TYPE vehicle_type     AS ENUM ('bike','car','cng','microbus','truck','other');
CREATE TYPE problem_type     AS ENUM ('engine','battery','tyre','fuel','brake','electrical','towing','other');

-- LOCATIONS
CREATE TABLE districts (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
);
CREATE TABLE thanas (
  id          SERIAL PRIMARY KEY,
  district_id INT NOT NULL REFERENCES districts(id) ON DELETE RESTRICT,
  name        VARCHAR(80) NOT NULL,
  UNIQUE (district_id, name)
);
CREATE TABLE areas (
  id        SERIAL PRIMARY KEY,
  thana_id  INT NOT NULL REFERENCES thanas(id) ON DELETE RESTRICT,
  name      VARCHAR(80) NOT NULL,
  latitude  NUMERIC(9,6) NOT NULL CHECK (latitude  BETWEEN -90  AND 90),
  longitude NUMERIC(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  UNIQUE (thana_id, name)
);

-- USERS
CREATE TABLE users (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role               user_role NOT NULL,
  full_name          VARCHAR(100) NOT NULL,
  phone              VARCHAR(11) NOT NULL UNIQUE CHECK (phone ~ '^01[3-9][0-9]{8}$'),
  password_hash      TEXT NOT NULL,
  area_id            INT REFERENCES areas(id),
  address_line       VARCHAR(255),
  latitude           NUMERIC(9,6),
  longitude          NUMERIC(9,6),
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  failed_login_count SMALLINT NOT NULL DEFAULT 0,
  locked_until       TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (role = 'admin' OR (area_id IS NOT NULL AND latitude IS NOT NULL AND longitude IS NOT NULL))
);
CREATE INDEX idx_users_role_area ON users(role, area_id);

CREATE TABLE mechanic_profiles (
  user_id          UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  garage_name      VARCHAR(120) NOT NULL,
  vehicle_types    vehicle_type[] NOT NULL CHECK (cardinality(vehicle_types) >= 1),
  experience_years SMALLINT NOT NULL DEFAULT 0 CHECK (experience_years BETWEEN 0 AND 60),
  is_available     BOOLEAN NOT NULL DEFAULT FALSE,
  nid_status       nid_status NOT NULL DEFAULT 'not_submitted',
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE nid_verifications (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mechanic_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nid_number_encrypted TEXT NOT NULL,               -- AES-256-GCM (iv:tag:ciphertext, base64)
  nid_last4            CHAR(4) NOT NULL,            -- for display in admin list
  front_image_path     TEXT NOT NULL,
  back_image_path      TEXT NOT NULL,
  status               nid_review_status NOT NULL DEFAULT 'pending',
  reject_reason        TEXT,
  reviewed_by          UUID REFERENCES users(id),
  reviewed_at          TIMESTAMPTZ,
  submitted_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status <> 'rejected' OR reject_reason IS NOT NULL)
);
CREATE UNIQUE INDEX uq_one_pending_nid_per_mechanic
  ON nid_verifications(mechanic_id) WHERE status = 'pending';
CREATE INDEX idx_nid_status ON nid_verifications(status, submitted_at);

-- AUTH
CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id   UUID NOT NULL,                        -- all rotations of one login share a family
  token_hash  CHAR(64) NOT NULL UNIQUE,             -- sha256 hex of the raw token
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  replaced_by UUID,
  user_agent  TEXT,
  ip          INET,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_rt_user   ON refresh_tokens(user_id);
CREATE INDEX idx_rt_family ON refresh_tokens(family_id);
CREATE INDEX idx_rt_expiry ON refresh_tokens(expires_at);

CREATE TABLE password_resets (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  otp_hash              CHAR(64) NOT NULL,          -- HMAC-SHA256(otp, OTP_HMAC_SECRET)
  attempts              SMALLINT NOT NULL DEFAULT 0,
  expires_at            TIMESTAMPTZ NOT NULL,
  verified_at           TIMESTAMPTZ,
  reset_token_hash      CHAR(64),                   -- sha256 of random reset token issued after OTP verify
  reset_token_expires_at TIMESTAMPTZ,
  consumed_at           TIMESTAMPTZ,
  ip                    INET,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_pr_user_created ON password_resets(user_id, created_at DESC);

-- SERVICE REQUESTS
CREATE TABLE service_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES users(id),
  mechanic_id     UUID REFERENCES users(id),
  area_id         INT REFERENCES areas(id),
  latitude        NUMERIC(9,6) NOT NULL,
  longitude       NUMERIC(9,6) NOT NULL,
  vehicle_type    vehicle_type NOT NULL,
  problem_type    problem_type NOT NULL,
  description     VARCHAR(500),
  offered_charge  NUMERIC(10,2) NOT NULL CHECK (offered_charge > 0 AND offered_charge <= 1000000),
  agreed_charge   NUMERIC(10,2),
  status          request_status NOT NULL DEFAULT 'searching',
  expires_at      TIMESTAMPTZ NOT NULL,             -- overall max search lifetime
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at     TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  cancelled_at    TIMESTAMPTZ,
  cancelled_by    UUID REFERENCES users(id),
  cancel_reason   VARCHAR(255),
  CHECK (status <> 'accepted' OR mechanic_id IS NOT NULL)
);
CREATE INDEX idx_sr_status          ON service_requests(status, expires_at);
CREATE INDEX idx_sr_customer        ON service_requests(customer_id, created_at DESC);
CREATE INDEX idx_sr_mechanic        ON service_requests(mechanic_id, created_at DESC);
CREATE UNIQUE INDEX uq_one_active_job_per_mechanic
  ON service_requests(mechanic_id) WHERE status = 'accepted';
CREATE UNIQUE INDEX uq_one_open_request_per_customer
  ON service_requests(customer_id) WHERE status IN ('searching','accepted');

CREATE TABLE request_dispatches (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id    UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  mechanic_id   UUID NOT NULL REFERENCES users(id),
  status        dispatch_status NOT NULL DEFAULT 'sent',
  distance_km   NUMERIC(6,2) NOT NULL,
  sent_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ NOT NULL,
  responded_at  TIMESTAMPTZ,
  UNIQUE (request_id, mechanic_id)
);
CREATE INDEX idx_rd_mechanic ON request_dispatches(mechanic_id, status);
CREATE INDEX idx_rd_expiry   ON request_dispatches(status, expires_at);
