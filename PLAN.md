# NearYou – Full Implementation Plan

A web-based roadside support platform connecting vehicle owners (customers) with nearby garage mechanics.

**Stack:** React (Vite) · Express.js · PostgreSQL
**Team:** 2 students · **Target:** working core flow (Phase 1), everything else is future scope.

---

## 0. How to use this file with Google Antigravity

1. Put this file in the repo root as `PLAN.md`.
2. Give the agent **one phase at a time**. Example prompt:
   > Read `PLAN.md`. Section 1 (Rules) and Section 2 (Architecture) always apply. Implement **Phase 3** only. Do not touch other phases. When done, run the acceptance checks listed for that phase and report results.
3. Review the diff, run the app, tick the checklist, then **git commit** before starting the next phase.
4. If the agent deviates from this plan (for example uses `localStorage` for tokens, string-concatenated SQL, or puts a secret in the frontend), stop it and point to Section 1.
5. Do not let the agent invent data. Location coordinates and the SMS API details must come from you (see Phase 2 and Phase 4).

---

## 1. Non-negotiable rules for the AI agent

1. **Language/stack:** Node.js 20+, Express, `pg` (node-postgres), PostgreSQL 14+, React 18 + Vite, React Router, Axios, Tailwind CSS.
2. **SQL:** parameterized queries only (`$1, $2`). Never build SQL with string concatenation or template literals containing user input.
3. **Validation:** every route validates `body`, `params`, `query` with `zod`. Unknown fields are stripped (`.strict()` or `.strip()`). Never trust the client.
4. **Roles:** `role` is never accepted from the client except `customer` or `mechanic` at registration. `admin` is created only by a seed script.
5. **Authorization is enforced on the backend.** Frontend route guards are only UX.
6. **Secrets** only in `backend/.env` (git-ignored). `frontend/.env` holds only public values (`VITE_*` variables are visible to everyone).
7. **Never log** passwords, tokens, OTPs, NID numbers, or full request bodies of auth routes.
8. **Passwords** are hashed with bcrypt (cost 12). OTPs, refresh tokens and reset tokens are stored **hashed**, never raw.
9. **Tokens (final design):**
   - Access token: JWT, 15 minutes, stored in `sessionStorage` (as decided by the team), attached via Axios.
   - Refresh token: random opaque string, 15 days, **hash stored in PostgreSQL** (`refresh_tokens`), and delivered to the browser as an **httpOnly cookie** (not readable by JavaScript, not in localStorage/sessionStorage).
10. **Money/state changes** (accept, complete, cancel, NID review) are done in a DB transaction with atomic `UPDATE ... WHERE status = ...`.
11. Use the folder structure in Section 3. Use `async/await`, ES modules (`"type": "module"`), and a central error handler.
12. Responses never include `password_hash`, token hashes, or other users' phone numbers unless this plan explicitly allows it.

> **Why the refresh token is in an httpOnly cookie, not browser storage:** the browser needs to send *something* to the server when the user comes back after days. Sessions/`sessionStorage` are wiped when the tab closes, which would break the "stay logged in 15 days" goal, and `localStorage` is readable by any injected script. An httpOnly cookie is persistent for 15 days *and* invisible to JavaScript. The server still validates it against the database exactly as you planned.

---

## 2. Architecture overview

```
React (Vite, :5173)  ──Axios (withCredentials)──▶  Express API (:5000, /api/v1)  ──pg──▶  PostgreSQL
        │                                                │
  sessionStorage: access token                  cron jobs (dispatch timeout, cleanup)
  httpOnly cookie: refresh token                OneCodeSoft Bulk SMS (forgot password only)
```

### Roles
| Role | Created by | Can do |
|---|---|---|
| `customer` | Registration | Profile, create/cancel service request, view history |
| `mechanic` | Registration | Profile, submit NID, toggle availability, receive/accept/reject/complete/cancel jobs (only after NID approved) |
| `admin` | Seed script only | Review NID submissions (approve/reject) |

### Location model (district → thana → area, 5 km radius)
- Registration uses 3 cascading dropdowns: **District → Thana → Area**.
- Every `areas` row has a **latitude/longitude** (seeded and verified by you).
- When a user registers, their `latitude/longitude` are **copied from the selected area**. Optionally they can fine-tune with a map pin (react-leaflet + OpenStreetMap) or the "Use my current location" button (`navigator.geolocation`).
- A service request also has coordinates (default = customer's saved coordinates, editable on the request form).
- **Matching is done on the backend**, never in React (the frontend must not receive a list of all mechanics' locations). The backend finds approved, available mechanics within **5 km** (Haversine formula in SQL) and sorts nearest first.

### Request lifecycle
```
searching ──(mechanic accepts)──▶ accepted ──(mechanic completes)──▶ completed
   │                                  │
   ├─(customer cancels)──▶ cancelled  ├─(customer cancels)──▶ cancelled
   ├─(no mechanic left / max time)──▶ expired
                                      └─(mechanic cancels)──▶ back to searching (that mechanic excluded)
```
Dispatch is **sequential**: nearest mechanic first, each has `DISPATCH_TIMEOUT_SECONDS` (default 90 s). Reject or timeout → next nearest mechanic.

---

## 3. Folder structure

```
nearyou/
├─ PLAN.md
├─ .gitignore
├─ backend/
│  ├─ package.json
│  ├─ .env                 (git-ignored)
│  ├─ .env.example
│  ├─ storage/nid/         (git-ignored, NOT served statically)
│  ├─ db/
│  │  ├─ migrations/       001_init.sql, 002_...
│  │  └─ seeds/            locations.json (you verify), seed-admin.js
│  ├─ scripts/             migrate.js, seed-locations.js, seed-admin.js
│  └─ src/
│     ├─ server.js         (starts HTTP + cron)
│     ├─ app.js            (express app, middleware, routes)
│     ├─ config/           env.js (zod-validated), db.js (pg Pool), cors.js
│     ├─ routes/           auth, me, locations, mechanic, requests, admin
│     ├─ controllers/
│     ├─ services/         auth, token, otp, sms, nid, dispatch, request, location
│     ├─ middlewares/      authenticate, authorize, requireApprovedMechanic,
│     │                    validate, rateLimiters, originCheck, upload, errorHandler, notFound
│     ├─ validators/       zod schemas
│     ├─ jobs/             dispatchWorker.js, cleanupWorker.js
│     └─ utils/            phone.js, crypto.js, AppError.js, asyncHandler.js, pagination.js
└─ frontend/
   ├─ .env                 VITE_API_BASE_URL=http://localhost:5000/api/v1
   └─ src/
      ├─ main.jsx, App.jsx
      ├─ api/              axiosClient.js, authApi.js, requestApi.js, ...
      ├─ context/          AuthContext.jsx
      ├─ routes/           PublicRoute.jsx, ProtectedRoute.jsx, RoleRoute.jsx, index.jsx
      ├─ hooks/            usePolling.js, useLocations.js
      ├─ components/       layout, forms, StatusBadge, NidBanner, MapPicker ...
      └─ pages/
         ├─ auth/          Login, RegisterCustomer, RegisterMechanic, ForgotPassword
         ├─ customer/      Dashboard, Profile, NewRequest, ActiveRequest, History
         ├─ mechanic/      Dashboard, Profile, NidSubmit, Incoming, ActiveJob, History
         └─ admin/         NidQueue, NidReview
```

---

## 4. Environment variables

### `backend/.env.example`
```
NODE_ENV=development
PORT=5000
TRUST_PROXY=0
CLIENT_ORIGIN=http://localhost:5173

DATABASE_URL=postgresql://nearyou_user:CHANGE_ME@localhost:5432/nearyou

# Tokens
JWT_ACCESS_SECRET=CHANGE_ME_MIN_32_RANDOM_CHARS
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL_DAYS=15
REFRESH_COOKIE_NAME=ny_rt
COOKIE_SECURE=false          # true in production (HTTPS)
COOKIE_SAMESITE=lax

# Forgot password OTP
OTP_HMAC_SECRET=CHANGE_ME_MIN_32_RANDOM_CHARS
OTP_TTL_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_RESEND_COOLDOWN_SECONDS=60
OTP_MAX_PER_HOUR=5

# SMS (OneCodeSoft bulk SMS)
SMS_MODE=console             # console (dev: prints OTP in terminal) | live
ONECODESOFT_API_URL=
ONECODESOFT_API_KEY=
ONECODESOFT_SENDER_ID=

# Supabase Storage (NID documents)
SUPABASE_URL=https://xsktbhccqqmfakwjxfzm.supabase.co
SUPABASE_SERVICE_ROLE_KEY=CHANGE_ME_SUPABASE_SERVICE_ROLE_KEY
SUPABASE_NID_BUCKET=mechanics_nid

# NID
NID_ENCRYPTION_KEY=BASE64_32_BYTES   # generate: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
NID_MAX_FILE_MB=5

# Matching / dispatch
SEARCH_RADIUS_KM=5
DISPATCH_TIMEOUT_SECONDS=90
REQUEST_MAX_LIFETIME_MINUTES=10

# Admin seed (used only by scripts/seed-admin.js)
ADMIN_SEED_NAME=Admin
ADMIN_SEED_PHONE=01XXXXXXXXX
ADMIN_SEED_PASSWORD=CHANGE_ME_STRONG
```
`src/config/env.js` must validate all of these with zod at startup and **crash with a clear message** if anything is missing or weak (secrets shorter than 32 chars, invalid key length, etc.).

### `frontend/.env`
```
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## 5. Database schema (PostgreSQL)

Put this in `backend/db/migrations/001_init.sql`. `scripts/migrate.js` runs numbered `.sql` files in order inside transactions and records them in a `schema_migrations` table.

```sql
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
-- A mechanic can have only ONE accepted (active) job at a time (DB-level guarantee)
CREATE UNIQUE INDEX uq_one_active_job_per_mechanic
  ON service_requests(mechanic_id) WHERE status = 'accepted';
-- A customer can have only ONE open request at a time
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
  UNIQUE (request_id, mechanic_id)                  -- a mechanic is offered a request at most once
);
CREATE INDEX idx_rd_mechanic ON request_dispatches(mechanic_id, status);
CREATE INDEX idx_rd_expiry   ON request_dispatches(status, expires_at);
```

### Location seed
- Create `backend/db/seeds/locations.json`: `[{district, thana, area, lat, lng}, ...]`.
- Start small (Dhaka district, ~10–20 areas). Verify **every coordinate yourself** on Google Maps/OpenStreetMap. **Do not let the AI invent coordinates.**
- Examples (approximate, verify before use): Mirpur ≈ 23.8223, 90.3654 · Uttara ≈ 23.8759, 90.3795 · Dhanmondi ≈ 23.7461, 90.3742.
- `scripts/seed-locations.js` upserts using `ON CONFLICT DO NOTHING`.

---

## 6. API specification (`/api/v1`)

Response shape: success `{ data: ... }`, error `{ error: { code, message, details? } }`. Never leak stack traces in production.

### Public
| Method | Path | Notes |
|---|---|---|
| GET | `/locations/districts` | |
| GET | `/locations/districts/:id/thanas` | |
| GET | `/locations/thanas/:id/areas` | returns `id, name, latitude, longitude` |

### Auth
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/auth/register` | none | body: `role` (`customer`\|`mechanic`), `full_name`, `phone`, `password`, `area_id`, optional `address_line`, optional `latitude/longitude`; mechanic also `garage_name`, `vehicle_types[]`, `experience_years`. No tokens issued; user then logs in. |
| POST | `/auth/login` | none | `phone`, `password` → `{ accessToken, user }` + sets refresh cookie |
| POST | `/auth/refresh` | refresh cookie | rotates refresh token → `{ accessToken, user }` + new cookie |
| POST | `/auth/logout` | refresh cookie | revokes token, clears cookie |
| POST | `/auth/forgot-password` | none | `phone` → always generic success response |
| POST | `/auth/verify-otp` | none | `phone`, `otp` → `{ resetToken }` |
| POST | `/auth/reset-password` | none | `resetToken`, `newPassword` |

### Me / profile
| Method | Path | Role |
|---|---|---|
| GET | `/me` | any logged in |
| PUT | `/me` | any (name, address_line, area_id, latitude, longitude; **not** phone/role) |
| PUT | `/me/password` | any (current + new; revokes all refresh tokens, issues a fresh session) |

### Mechanic
| Method | Path | Notes |
|---|---|---|
| PUT | `/mechanic/profile` | garage_name, vehicle_types, experience_years |
| POST | `/mechanic/nid` | multipart: `nid_number`, `front`, `back` |
| GET | `/mechanic/nid` | own NID status/reject reason (never returns images or full number) |
| PATCH | `/mechanic/availability` | `{ is_available }`; only if NID approved and no active job constraints violated |
| GET | `/mechanic/incoming` | **requires approved NID**; live `sent` dispatch for me |
| POST | `/mechanic/dispatches/:id/accept` | approved only |
| POST | `/mechanic/dispatches/:id/reject` | approved only |
| GET | `/mechanic/active` | current accepted job (includes customer phone) |
| POST | `/mechanic/requests/:id/complete` | |
| POST | `/mechanic/requests/:id/cancel` | `reason` |
| GET | `/mechanic/history` | paginated |

### Customer requests
| Method | Path | Notes |
|---|---|---|
| POST | `/requests` | `vehicle_type, problem_type, description, offered_charge, latitude, longitude` |
| GET | `/requests/active` | customer polls this; includes mechanic name/phone/garage once accepted |
| GET | `/requests/my` | paginated history |
| PATCH | `/requests/:id/cancel` | allowed in `searching` or `accepted` |

### Admin
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/nid?status=pending&page=1` | list (shows name, phone, nid_last4, submitted_at) |
| GET | `/admin/nid/:id` | detail incl. decrypted NID number (admin only) |
| GET | `/admin/nid/:id/image/:side` | `side` = `front`\|`back`; authenticated stream, `Cache-Control: no-store` |
| PATCH | `/admin/nid/:id` | `{ decision: 'approved'|'rejected', reject_reason? }` |

### Privacy rule for phone numbers
- Before accept: mechanic's incoming card shows **problem, vehicle, offered charge, distance, area**, and customer's first name only. **No phone numbers.**
- After accept: customer sees mechanic name, garage, phone; mechanic sees customer name and phone. After the request is completed/cancelled, the phone is no longer returned by `/active` endpoints.

---

## 7. Phases (step by step)

### Phase 0 – Project setup (≈ 0.5 day)
**Tasks**
1. Create monorepo `nearyou/` with `backend/` and `frontend/`. Initialize git. Add root `.gitignore` (`node_modules`, `.env`, `backend/storage`, `dist`).
2. Install PostgreSQL locally. Create DB `nearyou` and a **non-superuser** role `nearyou_user` with privileges only on that DB.
3. Backend: `npm init`, set `"type": "module"`, install:
   `express pg dotenv zod bcrypt jsonwebtoken cookie-parser cors helmet express-rate-limit multer file-type node-cron morgan uuid`
   dev: `nodemon`.
4. Frontend: `npm create vite@latest frontend -- --template react`, install: `react-router-dom axios`, Tailwind CSS (per official Vite guide), later `react-leaflet leaflet` (optional map).
5. Add scripts: backend `dev`, `start`, `migrate`, `seed:locations`, `seed:admin`.

**Acceptance:** both apps start; `GET /api/v1/health` returns `{ data: { ok: true } }`.

---

### Phase 1 – Backend foundation & security baseline (≈ 1 day)
**Tasks**
1. `config/env.js`: load `.env`, validate with zod (see Section 4), export frozen config.
2. `config/db.js`: `pg.Pool` from `DATABASE_URL`, helper `query()` and `withTransaction(fn)` (BEGIN / COMMIT / ROLLBACK, always release client).
3. `app.js` middleware order:
   1. `app.disable('x-powered-by')`; `app.set('trust proxy', config.TRUST_PROXY)`
   2. `helmet()`
   3. `cors({ origin: CLIENT_ORIGIN, credentials: true, methods: [...], allowedHeaders: ['Content-Type','Authorization'] })` – **exact origin, never `*`**
   4. `express.json({ limit: '10kb' })`, `cookieParser()`
   5. `morgan` (no bodies)
   6. global rate limiter (e.g. 300 requests / 15 min / IP)
   7. routes under `/api/v1`
   8. `notFound` + central `errorHandler` (hides internals when `NODE_ENV=production`; maps Postgres error `23505` unique violation to 409, validation errors to 400)
4. `utils/AppError.js`, `utils/asyncHandler.js`, `middlewares/validate.js` (zod wrapper).
5. `scripts/migrate.js` (runs SQL files, tracks in `schema_migrations`).
6. `middlewares/originCheck.js`: for cookie-based endpoints (`/auth/refresh`, `/auth/logout`), reject if the `Origin` header is present and is not `CLIENT_ORIGIN` (CSRF defense, together with `SameSite` cookie).

**Acceptance:** server refuses to start with a missing/short secret; unknown route returns JSON 404; an oversized JSON body is rejected.


---

### Phase 2 – Database & seeds (≈ 0.5 day)
**Tasks**
1. Create `001_init.sql` exactly as in Section 5; run `npm run migrate`.
2. Write `locations.json` (you verify coordinates) and `scripts/seed-locations.js`.
3. Write `scripts/seed-admin.js`: reads `ADMIN_SEED_*`, normalizes phone, bcrypt-hashes password, inserts `role='admin'` (skip if exists). Admin has no area/coordinates (allowed by the CHECK).

**Acceptance:** `\dt` shows all tables; districts/thanas/areas populated; admin row exists; trying to insert a user with phone `12345` fails the CHECK.

---

### Phase 3 – Locations API (≈ 0.25 day)
**Tasks**
1. Implement the 3 public GET endpoints (zod-validated integer ids, ordered by name).
2. Add a light rate limiter (e.g. 60/min/IP).

**Acceptance:** cascading calls return correct children; invalid id → 400.

---

### Phase 4 – Auth backend (≈ 2 days)
This is the most security-critical phase.

#### 4.1 Utilities
- `utils/phone.js`: `normalizePhone(input)` accepts `01XXXXXXXXX`, `8801XXXXXXXXX`, `+8801XXXXXXXXX`, strips spaces/dashes, returns `01XXXXXXXXX`, validates `^01[3-9]\d{8}$`, else throws 400. **Used everywhere a phone is read.**
- `utils/crypto.js`: `sha256Hex`, `hmacSha256Hex(secret, value)`, `randomToken(bytes)` (`crypto.randomBytes(...).toString('base64url')`), `encryptAesGcm / decryptAesGcm` (for NID), `timingSafeEqualHex`.

#### 4.2 Register – `POST /auth/register`
1. Validate: `full_name` 2–100 chars (trimmed), `phone` normalized, `password` 8–72 chars (bcrypt ignores bytes beyond 72; also require at least one letter and one number), `role` in `customer|mechanic` only, `area_id` exists.
2. If `latitude/longitude` not supplied → copy from `areas`. If supplied → validate ranges **and** require them to be within ~15 km of the chosen area's coordinates (stops obviously fake pins).
3. In one transaction: insert `users`; if mechanic, insert `mechanic_profiles` (`nid_status='not_submitted'`, `is_available=false`).
4. Duplicate phone → 409 with a generic message ("Phone number already registered"). Do not return tokens.
5. Rate limit: 10 / hour / IP.

#### 4.3 Login – `POST /auth/login`
1. Validate and normalize the phone.
2. Find user. **If not found, still run `bcrypt.compare` against a dummy hash** (constant-time behavior) and return the generic error `Invalid phone or password`.
3. If `locked_until > now()` → 429 "Too many attempts, try later".
4. Wrong password → `failed_login_count++`; at 5 failures set `locked_until = now() + 15 minutes`. Success → reset counters.
5. If `is_active = false` → 403 generic.
6. Issue tokens (4.5). Return `{ accessToken, user: {id, role, full_name, phone, area_id, ...} }`.
7. Rate limit: 10 / 15 min per IP **and** 5 / 15 min per phone.

#### 4.4 Access token
- JWT HS256, payload `{ sub: userId, role }`, `expiresIn: ACCESS_TOKEN_TTL`, signed with `JWT_ACCESS_SECRET`. Verify with `algorithms: ['HS256']` explicitly.
- `middlewares/authenticate.js`: read `Authorization: Bearer <token>`; verify; on expiry respond `401 { code: 'TOKEN_EXPIRED' }`, other failures `401 { code: 'UNAUTHORIZED' }`. Then load the user by id (`role`, `is_active`) from DB; reject if missing/inactive; attach `req.user = { id, role }` (use the **DB role**, not just the token role).
- `middlewares/authorize.js`: `authorize('mechanic')` etc. → 403 otherwise.
- `middlewares/requireApprovedMechanic.js`: loads `mechanic_profiles.nid_status`; 403 `{ code: 'NID_NOT_APPROVED' }` unless `approved`.

#### 4.5 Refresh token (rotation + reuse detection)
**Issue (login):**
1. `raw = randomToken(48)`; store `sha256Hex(raw)` in `refresh_tokens` with a new `family_id`, `expires_at = now + 15 days`, `user_agent`, `ip`.
2. Set cookie: name `REFRESH_COOKIE_NAME`, `httpOnly: true`, `secure: COOKIE_SECURE`, `sameSite: COOKIE_SAMESITE`, `path: '/api/v1/auth'`, `maxAge: 15 days`.

**`POST /auth/refresh`:**
1. Read cookie → if missing: 401.
2. Look up by `sha256Hex(raw)`.
3. Not found → 401 (clear cookie).
4. Found but `revoked_at` is set:
   - If it was revoked **less than 10 seconds ago** (two tabs refreshing simultaneously) → 401 without punishing.
   - Otherwise → **token reuse detected**: revoke **all** tokens in that `family_id`, clear cookie, 401.
5. Expired → 401.
6. User inactive → revoke family, 401.
7. Valid → in a transaction: revoke old (`revoked_at = now()`, `replaced_by = new.id`), create new token (same `family_id`, new 15-day expiry), set new cookie, return new `accessToken` + `user`.

**`POST /auth/logout`:** revoke the presented token's whole family, clear cookie (cookie options must match the original `path`), return 204. Always succeeds even if the cookie is missing.

#### 4.6 Forgot password flow (3 steps)
**Step 1 – `POST /auth/forgot-password` `{ phone }`**
1. Normalize phone. **Always return the same generic 200** ("If this number is registered, an OTP has been sent") whether the user exists or not (prevents account enumeration).
2. If the user exists and active:
   - Cooldown: if the latest `password_resets` row for the user is < 60 s old → silently skip.
   - Hourly cap: max `OTP_MAX_PER_HOUR` rows per hour → silently skip.
   - `otp = crypto.randomInt(100000, 1000000)`; store `hmacSha256Hex(OTP_HMAC_SECRET, otp + ':' + resetId)` (HMAC with a server secret, because a 6-digit OTP hashed with plain SHA can be brute-forced offline); `expires_at = now + 5 min`.
   - Invalidate older unconsumed resets for the user.
   - Send SMS via `services/sms.service.js`.
3. Rate limit: 5 / hour / IP and 5 / hour / phone.

**SMS service:** `sendSms(phone, message)`.
- `SMS_MODE=console` → print to terminal (dev only).
- `SMS_MODE=live` → call OneCodeSoft. **Read the OneCodeSoft API docs for the exact endpoint, parameters and auth, and implement exactly that. Do not guess the API.** Credentials come only from env. Set a request timeout (e.g. 8 s), never log the OTP in production, and treat SMS failure as a logged server error (the client still gets the generic response).
- Message example: `NearYou: Your password reset code is 123456. Valid for 5 minutes. Do not share it.`

**Step 2 – `POST /auth/verify-otp` `{ phone, otp }`**
1. Get the latest unconsumed, unexpired reset for that user. If none → generic 400 "Invalid or expired code".
2. If `attempts >= OTP_MAX_ATTEMPTS` → 400/429.
3. Increment `attempts` **before** comparing. Compare with `timingSafeEqual`.
4. Match → set `verified_at`, generate `resetToken = randomToken(32)`, store `sha256Hex(resetToken)` with `reset_token_expires_at = now + 10 min`, return `{ resetToken }`.

**Step 3 – `POST /auth/reset-password` `{ resetToken, newPassword }`**
1. Find reset by `reset_token_hash`, require `verified_at` set, `consumed_at` null, token not expired.
2. Validate new password (same rules). In one transaction: update `password_hash` (bcrypt cost 12), reset `failed_login_count`/`locked_until`, set `consumed_at`, **revoke all of the user's refresh tokens**.
3. Return 200. User must log in again.

#### 4.7 Me endpoints
`GET /me` returns user + (if mechanic) `mechanic_profiles` fields incl. `nid_status`. `PUT /me` uses a **whitelist** of fields. `PUT /me/password` requires current password, revokes all refresh tokens.

---

### Phase 5 – Frontend foundation & auth UI (≈ 2 days)
1. **Axios client** (`api/axiosClient.js`): `baseURL = import.meta.env.VITE_API_BASE_URL`, `withCredentials: true`, `timeout: 15000`.
2. **AuthContext** (`context/AuthContext.jsx`): state `{ user, isBootstrapping }`.
3. **Route guards** (`routes/`): PublicRoute, ProtectedRoute, RoleRoute.
4. **Pages:** Login, Register (customer & mechanic, with cascading District → Thana → Area dropdowns, mechanic extra fields), ForgotPassword.

---

### Phase 6 – Profiles, NID submission, Admin panel (≈ 2 days)
#### Backend
1. **Customer/Mechanic profile** endpoints (Section 6).
2. **NID upload** `POST /mechanic/nid`:
   - Allowed only for role `mechanic` and status `not_submitted` or `rejected` (not while `pending` or `approved`).
   - `multer` with memory storage, limits: 2 files (`front`, `back`), `NID_MAX_FILE_MB` each, then validate **magic bytes** with `file-type` (only `image/jpeg`, `image/png`). Reject others.
   - Upload to **Supabase Storage** (private bucket `mechanics_nid`) with **random UUID filenames** (never the original filename).
   - `nid_number`: digits only, length 10, 13 or 17. Store encrypted (AES-256-GCM) + `nid_last4`.
   - Transaction: insert `nid_verifications` (`pending`), set `mechanic_profiles.nid_status='pending'`, set `is_available=false`.
3. **Admin endpoints:**
   - List pending (paginated), detail (decrypts NID number), image stream / signed URL from Supabase Storage private bucket `mechanics_nid` (authenticated admin only).
   - `PATCH /admin/nid/:id`: transaction → `UPDATE nid_verifications SET status=$1, reviewed_by=$2, reviewed_at=now(), reject_reason=$3 WHERE id=$4 AND status='pending' RETURNING mechanic_id`; 0 rows → 409 (already reviewed). Then update `mechanic_profiles.nid_status`. Reject requires a non-empty reason.
4. Mechanic accounts with `nid_status != 'approved'` cannot toggle availability to true or access incoming/accept routes (`requireApprovedMechanic`).

#### Frontend
- Customer profile: view + edit (name, address, area/coordinates).
- Mechanic profile: view + edit garage info. If `nid_status !== 'approved'` show a persistent **banner**: "Submit your NID to activate your account".
- Admin pages: NID queue and review page (images loaded securely).

---

### Phase 7 – Job request & dispatch (backend) (≈ 3 days)
Core feature in `services/request.service.js` and `services/dispatch.service.js`.
- Sequential dispatch (nearest mechanic within 5 km, 90s timeout).
- Atomic accept via DB transaction.
- Statuses: searching -> accepted -> completed / cancelled / expired.

---

### Phase 8 – Job request UI (≈ 2 days)
Customer and Mechanic polling-based live interfaces.

---

### Phase 9 – Hardening, testing, deployment (≈ 1–2 days)
Security audit, automated tests, deployment setup.
