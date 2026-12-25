# CPHL Online Training & Certification LMS

Public institutional portal and dedicated **Online Training, Video Competency & E-Certificate LMS** for the Central Public Health Laboratory (CPHL), Yaba, Lagos, organized as an npm workspace with two independently deployable applications.

> **Product Scope:** General document repositories and LIMS-connected folder workflows are handled separately by CPHL's internal SharePoint/LIMS rollout. This platform focuses specifically on **recurring online staff training (e.g., 6-week and annual cycles), unit-managed video modules, assessment question authoring, staff marks tracking, and automated certificate expiry notifications**.

```text
frontend/                 Next.js public website and staff training portal (Vercel)
  public/                 Verified images, AI-enhanced campus view, logos, local fonts
  src/app/                Public pages, login, learner LMS, Training Studio, Gradebook, API proxy
  src/components/         UI primitives, public layout, and role-scoped LMS workspaces
  src/lib/                Cold-start-resilient backend fetch and direct-upload client helpers
backend/                  Independent Next.js API service (Render Free)
  prisma/                 PostgreSQL schema, RLS migrations, and disposable demo seed
  scripts/                Dynamic PORT launcher, build-safe Prisma codegen, migration tool
  storage/uploads/        Local fallback uploads for offline development
  src/app/api/            Auth, unit courses/videos/questions, grading, reminders, exports, health
  src/lib/                PostgreSQL client, sessions, RBAC, private Supabase Storage, audit logs
  src/views/              Server-authorized page-data view loaders
shared/src/               Shared 5-role RBAC rules, view contracts, and date transport
scripts/                  Local dual-app runner and visual review helpers
tests/                    Vitest unit tests and Playwright end-to-end browser tests
docs/                     Free-tier deployment handoff and production-readiness assessment
```

## Key Capabilities

- **Public Institutional Website:** Preserves the clean design, verified NCDC/ASLM/IHVN credits, specimen referral guide, and AI-enhanced Yaba campus photograph.
- **Self-Paced Online Video & Refresher Courses (`/training`):** Staff watch unit video modules (streamed with HTTP `Range` support and confidential viewer watermarks), take assessments, view personal marks, and earn chained E-certificates.
- **Unit-Scoped Training Studio (`/studio`):** **Safety** (`TIER2_LEADER · SAFETY`) and **Quality** (`TIER2_LEADER · QMS`) leads manage their own unit's courses, recurring cycles (including **Every 6 Weeks / 42 days**), direct-uploaded MP4/WEBM videos, interactive exam question editing, and **CSV/JSON bulk question uploads**.
- **Staff Marks & Certificate Expiry Gradebook (`/gradebook`):** Unit leads, unit specialists, administrators, and read-only auditors monitor staff marks, pass rates, and expiry countdowns, dispatch 1-click renewal notifications, and export CSV compliance reports.

## Local Setup

Copy `backend/env.example` to `backend/.env` and `frontend/env.example` to `frontend/.env.local` (all `.env*` files are git-ignored). Install dependencies from the repository root with `npm ci`.

Apply PostgreSQL migrations (or initialize a disposable database):

```bash
npm run db:migrate:deploy --workspace @cphl/backend
```

Start both applications locally (`frontend` on `http://localhost:3001`, `backend` on `http://localhost:4000/api/health`):

```bash
npm run dev
```

Demonstration accounts (password `CphlDemo!2026` — demonstration/testing only, never for operational use):
`admin@cphl.demo`, `auditor@cphl.demo`, `qms.lead@cphl.demo`, `safety.lead@cphl.demo`, `qms.member@cphl.demo`, `safety.member@cphl.demo`, `staff@cphl.demo`.

## Build and Verification

```bash
npm run lint
npm test
npm run build:backend
npm run build:frontend
npm run test:e2e
```

## Deployment & Phase Status

See [docs/ANTIGRAVITY_DEPLOYMENT.md](docs/ANTIGRAVITY_DEPLOYMENT.md) for the free-tier architecture (**Vercel Frontend + Render Free Backend + Supabase Free PostgreSQL & Private Storage**) and [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) for operational gates. Current phase: **functional MVP / pre-production validation** (demo/testing deployment).
