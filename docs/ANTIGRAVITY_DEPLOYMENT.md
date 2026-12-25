# Free-Tier Deployment Architecture & Handoff

## Scope & Hosting Stack ($0/month Free Plans Only)

This deployment supersedes earlier paid or two-Vercel-project instructions. The CPHL Online Training & Certification LMS runs across three free-tier services from a single npm-workspace repository (`tgracempire-ship-it/cphl-portal`):

| Layer | Provider & Plan | Configuration |
| --- | --- | --- |
| **Frontend** | **Vercel Hobby (Free)** | Existing project `cphl-portal`, `Root Directory: frontend`, `sourceFilesOutsideRootDirectory: true`, `Install Command: npm ci --prefix ..`, `Build Command: npm run build` |
| **Backend API** | **Render Web Service (Free)** | `Root Directory: backend`, `Build Command: npm ci --prefix .. && npm run build`, `Start Command: npm run start` (binds dynamically to Render `PORT` on `0.0.0.0`), Health Check: `/api/health` |
| **Database** | **Supabase PostgreSQL (Free)** | Prisma `provider = "postgresql"`, PgBouncer transaction pooler (`6543`) for runtime `DATABASE_URL` and session pooler (`5432`) for `DIRECT_URL`; PostgreSQL Row Level Security (RLS) enabled on all `public` tables |
| **Training Media Storage** | **Supabase Private Storage (Free)** | Private bucket `cphl-documents` (`public: false`); backend-authorized direct signed uploads (`/api/uploads/authorize`) + server-side magic-byte & size verification + authenticated HTTP `Range` streaming (`/api/files/[storageKey]`) |

## Environment Variables (Names & Placement Only)

Never commit `.env` files, never expose secrets via `NEXT_PUBLIC_*`, and never place database or Supabase keys on the Vercel frontend project.

### Frontend (Vercel `cphl-portal` — Server-Only)
- `BACKEND_URL` — HTTPS origin of the Render backend service (no trailing slash or `/api` suffix).

### Backend (Render Free Web Service — Server-Only)
- `DATABASE_URL` — Supabase Transaction Pooler PostgreSQL URI (`:6543/postgres?pgbouncer=true&connection_limit=5`).
- `DIRECT_URL` — Supabase Session Pooler PostgreSQL URI (`:5432/postgres`) used by `prisma migrate deploy`.
- `SESSION_SECRET` — Cryptographically random 64-character HMAC secret for session cookies and upload authorization tickets.
- `SESSION_COOKIE_NAME` — Cookie name (`cphl_session`).
- `SUPABASE_URL` — Supabase project HTTPS origin.
- `SUPABASE_SERVICE_ROLE_KEY` — Backend-only Supabase `service_role` key for signing direct upload URLs, verifying uploaded bytes, and streaming private media.
- `SUPABASE_STORAGE_BUCKET` — Private Storage bucket name (`cphl-documents`).
- `PORT` — Provided automatically by Render at runtime (defaults to `4000` locally).
- `NODE_VERSION` — `24` (matches workspace Node 24 runtime).

## Direct Upload & Cold-Start Design

1. **Bypassing Vercel's Request-Body Limit:** When a Unit Training Lead or SysAdmin uploads a training video (up to 45 MB on Supabase Free) or PDF handout (up to 15 MB) in `/studio`, the browser requests a short-lived signed upload URL and HMAC-bound `uploadTicket` from `POST /api/uploads/authorize`, `PUT`s the file bytes directly to Supabase Storage, and submits only lightweight JSON metadata + `uploadTicket` through `/api/training/courses/[id]/lessons`. The backend then inspects the stored bytes (`checkMagicBytes`, size cap, SHA-256) and deletes the object immediately if validation fails.
2. **Render Free Cold Starts:** Render Free web services spin down after ~15 minutes of inactivity and take ~45–65 seconds to wake. `frontend/src/lib/backend-fetch.ts` uses a 75-second timeout, pre-warms `/api/health` when `/login` loads, and retries **once** after 2.5 seconds **only** on idempotent `GET`/`HEAD` requests that hit a connection error or HTTP `502`/`503`/`504`. Mutations (`POST`/`PUT`/`PATCH`/`DELETE`) are **never** retried automatically.

## Free-Tier Quotas, Sleep/Pause Behaviour & Limitations

- **Render Free Web Service:** 750 free instance hours/month, 512 MB RAM, 0.1 CPU. Spins down after 15 minutes without inbound traffic; first request after idle experiences a ~45–65 second cold-start wake-up. Ephemeral container disk is not used for persistence because all records live in Supabase PostgreSQL and all uploaded media live in private Supabase Storage.
- **Supabase Free Plan:** 500 MB PostgreSQL database size, 1 GB Storage capacity, 50 MB max single-file Storage object size (enforced at 45 MB for videos and 15 MB for documents in app validation), 5 GB egress/month. **Inactivity Pause:** Supabase Free projects pause after **7 consecutive days of database inactivity** and must be resumed from the Supabase Dashboard (or kept active via scheduled institutional usage).
- **Vercel Hobby (Free):** ~4.5 MB serverless request-body cap (mitigated via direct signed uploads to Supabase Storage) and serverless execution duration limits; non-commercial demonstration/testing scope under Hobby terms.

## Deployed Free-Tier Targets (25 December 2026)

- **Frontend URL (Vercel Hobby):** `https://cphl-portal.vercel.app` (Project `cphl-portal`, ID `prj_Bq2WuhTJZILS07LF9la2pH8cisLD`, `Root Directory: frontend`)
- **Backend URL (Render Free):** `https://cphl-backend.onrender.com` (Service `cphl-backend`, ID `srv-dcmrp82vcj2c73bja4gg`, Region `Frankfurt (EU Central)`, `Root Directory: backend`, Instance `Free · $0/month`)
- **Database & Private Storage (Supabase Free):** Project `cphl-portal` (Region `eu-central-1` Frankfurt), private Storage bucket `cphl-documents` (`public: false`)
- **GitHub Repository:** `https://github.com/tgracempire-ship-it/cphl-portal` (`main`)

## Rollback Procedure

1. **Frontend Rollback:** In Vercel (`cphl-portal` -> Deployments), promote the previous known-good production deployment, or revert the Git commit on `main` (`git revert <commit-sha> && git push origin main`).
2. **Backend Rollback:** In Render (`cphl-backend` -> Events / Deploys), click **Rollback to this deploy** on the previous live build (or trigger Manual Deploy after `git revert`).
3. **Database Schema Rollback:** Schema changes are tracked as forward SQL migrations under `backend/prisma/migrations/`. Inspect `_prisma_migrations` before reverting breaking column changes, and export critical records via `/api/reports/export` CSV endpoints prior to destructive changes.
