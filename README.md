# NearYou – Web-Based Roadside Breakdown Support Platform

NearYou is an on-demand roadside assistance platform connecting vehicle drivers in Bangladesh with nearby qualified workshop mechanics.

---

## 🛠 Tech Stack

- **Backend:** Node.js 20+, Express.js (ESM), PostgreSQL 14+, `pg`, `zod`, `jsonwebtoken`, `bcrypt`, `node-cron`, `multer`, `file-type`
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router v7, Axios, Lucide React
- **Database:** PostgreSQL (with `pgcrypto` extension)
- **Document Storage:** AES-256-GCM encrypted local storage with path traversal protection & Supabase Storage integration

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v20 or newer
- **PostgreSQL**: v14 or newer (or Docker)
- **Git**

---

### 2. Database Setup (Docker or Local)

#### Option A: Run PostgreSQL via Docker
```bash
docker run --name nearyou-postgres \
  -e POSTGRES_USER=nearyou_user \
  -e POSTGRES_PASSWORD=your_password \
  -e POSTGRES_DB=nearyou \
  -p 5432:5432 \
  -d postgres:16-alpine
```

#### Option B: Local PostgreSQL
Create a database named `nearyou` and ensure your database user has read/write privileges.

---

### 3. Backend Setup

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Update the following in `backend/.env`:
   - `DATABASE_URL=postgresql://nearyou_user:your_password@localhost:5432/nearyou`
   - `JWT_ACCESS_SECRET` (minimum 32 random characters)
   - `OTP_HMAC_SECRET` (minimum 32 random characters)
   - `NID_ENCRYPTION_KEY` (32-byte base64 encoded string, e.g. generated via `node -e "console.log(crypto.randomBytes(32).toString('base64'))"`)

4. **Run Database Migrations & Seeds:**
   ```bash
   npm run migrate          # Runs 001_init.sql
   npm run seed:locations   # Seeds Dhaka district, thanas, and verified areas
   npm run seed:admin       # Seeds initial administrator account
   ```

5. **Start Backend Server:**
   ```bash
   npm run dev              # Development with nodemon
   # OR
   npm start                # Production start
   ```
   The backend API will run on `http://localhost:5000/api/v1` (Health check: `http://localhost:5000/api/v1/health`).

---

### 4. Frontend Setup

1. **Navigate to the frontend directory:**
   ```bash
   cd ../frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Ensure:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   ```

4. **Start Development Server:**
   ```bash
   npm run dev
   ```
   The web application will open on `http://localhost:5173`.

5. **Production Build & Typecheck:**
   ```bash
   npm run build
   ```

---

## 🔒 Security Architecture Highlights

1. **Token Strategy:**
   - **Access Token:** Short-lived JWT (15 minutes), stored strictly in `sessionStorage`.
   - **Refresh Token:** High-entropy random token, rotated upon use with family-based reuse detection (10s concurrency grace window), delivered as an `httpOnly, SameSite=Lax` cookie.
2. **Sequential Nearest Dispatch (Haversine):**
   - Matching happens strictly on the backend via parameterized SQL queries using the Haversine formula (max 5 km search radius).
   - Mechanic dispatches are sequential: closest mechanic receives an offer with a 90-second timeout; if rejected or timed out, the next closest mechanic is dispatched.
3. **Phone Privacy Protection:**
   - Pre-accept dispatch offers display customer first name, distance, and breakdown problem only. Customer phone numbers are strictly hidden.
   - Upon atomic job acceptance, two-way contact phone numbers are revealed with clickable `tel:` links.
4. **NID Identity Verification:**
   - Government NID numbers are encrypted at rest with **AES-256-GCM**.
   - Front/Back NID photos are verified with magic byte checking (`file-type`, JPEG/PNG only) and saved with random UUID filenames.
   - Images are served via authenticated admin streaming with `Cache-Control: no-store` and path traversal guards.
5. **Rate Limiting & Lockout Protection:**
   - Failed login lockout (5 consecutive failed attempts lock the account for 15 minutes).
   - Dedicated rate limits for login, registration, OTP requests, location queries, and service request creations.

---

## 👥 Default Roles & Credentials

- **Admin Account (Seeded):**
  - **Phone:** `01700000000` (configurable in `backend/.env` via `ADMIN_SEED_PHONE`)
  - **Password:** configured in `backend/.env` via `ADMIN_SEED_PASSWORD`
- **Customer Registration:**
  - Register at `/register/customer` with any valid Bangladeshi mobile number (`01[3-9]XXXXXXXX`).
- **Mechanic Registration:**
  - Register at `/register/mechanic` with workshop details and vehicle specializations.
