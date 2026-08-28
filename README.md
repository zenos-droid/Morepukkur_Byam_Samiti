# MOREPUKUR BYAM SAMITI

Club Fee Management System with a preserved React frontend and a real Express backend.

## Project Structure

```text
morepukur byam samiti/
├── frontend/   React + Vite application
├── backend/    Express API + JSON database
└── README.md
```

## Install

From the project root:

```bash
npm install
```

You can also install independently:

```bash
cd backend && npm install
cd ../frontend && npm install
```

## Environment

Create `backend/.env` from `backend/.env.example`:

```bash
PORT=3000
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace-with-a-long-random-secret
SERVE_FRONTEND=false
```

Create `frontend/.env` from `frontend/.env.example`:

```bash
VITE_API_PROXY_TARGET=http://localhost:3000
```

## Run Locally

Terminal 1:

```bash
npm run dev:backend
```

Terminal 2:

```bash
npm run dev:frontend
```

Local URLs:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000/api`
- Health check: `http://localhost:3000/api/health`

## Build

```bash
npm run build
```

To serve the built frontend from the backend in production, build both apps and set `SERVE_FRONTEND=true` in `backend/.env`.

## Seed Logins

Admin:

- Phone: `9830011221`
- Password: `admin@mbs2026`

Member:

- Phone: `9876543210`
- Password: `member@mbs2026`

## Backend Features

- Phone/password login with bcrypt password hashing and JWT authentication.
- `ADMIN` and `MEMBER` role authorization enforced by backend middleware.
- Admin and member account management with unique phone numbers.
- Last-active-admin protection.
- Month-by-month dues with historical fee snapshots.
- Late fine calculation on the backend: `max(0, day - 15) * 10`.
- Secure temporary cash payment QR sessions with expiry and single-use status.
- Admin confirmation required before cash payments are marked paid.
- Payment history and payment reversal audit trail.
- Dashboard metrics from stored dues/payments.
- Persistent JSON database at `backend/data/club_db.json`.
# Morepukkur_Byam_Samiti
A club fees management Saas
