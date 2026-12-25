# Production Readiness Assessment

Current phase: **functional MVP / pre-production validation (demo & testing deployment)**. Do not describe this deployment as operationally production-ready or claim institutional compliance certification until all release gates below are completed.

## Pivot & Implemented Architecture (24 December 2026)

Following stakeholder feedback noting that CPHL's upcoming SharePoint + LIMS rollout will manage general document folders and routine operational uploads, the platform was streamlined into a dedicated **CPHL Online Training, Video Competency & Certification LMS**:

- **Public Institutional Website:** Retains the simplified design, local fonts, specimen referral guide, verified photo credits, and AI-enhanced homepage building image (`/images/cphl-building-studio.png`).
- **Separated Workspace (`frontend/`, `backend/`, `shared/`):** Frontend Next.js app on Vercel (`Root Directory: frontend`, server-only `BACKEND_URL`) talking to an independent Backend Next.js API service on Render Free (`PORT`-aware).
- **Durable PostgreSQL & Private Media Storage (Supabase Free):**
  - Migrated Prisma from SQLite to PostgreSQL (`20261224000000_init_postgresql` + `20261224160000_training_lms_focus`) with Row Level Security (RLS) enabled on every `public` table and `anon`/`authenticated` PostgREST grants revoked.
  - Replaced ephemeral `/tmp` filesystem uploads with private Supabase Storage (`cphl-documents`), using backend-authorized direct uploads (`/api/uploads/authorize`), HMAC-signed user-bound tickets, server-side magic-byte signature validation (MP4, WEBM, MOV, PDF, DOCX, XLSX, PNG, JPG, WEBP, TXT, CSV, JSON), and authenticated HTTP `Range` streaming (`/api/files/[storageKey]`).
- **5-Role Server-Enforced RBAC:**
  - `GENERAL_USER`: Self-paced video courses, assessments, personal marks history, chained E-certificates, and retraining alerts.
  - `TIER2_MEMBER`: Learner capabilities plus unit-scoped Staff Marks & Certificate Expiry read visibility (`/gradebook`).
  - `TIER2_LEADER`: Full **Training Studio (`/studio`)** ownership strictly isolated to their unit (`SAFETY` vs `QMS`) — configure 6-week (42-day) and annual recurring intervals, upload training videos, add/edit/delete exam questions, bulk-import CSV/JSON question banks, inspect staff marks, and dispatch renewal notifications.
  - `SYSADMIN`: Cross-unit Training Studio, user/role administration (`/admin`), and global audit/reporting.
  - `AUDITOR`: Strictly read-only (`403` on every mutation) with global visibility into marks, certificate renewal chains, and CSV audit exports.

## Live Free-Tier Verification Results (25 December 2026)

Verified against `https://cphl-portal.vercel.app`, `https://cphl-backend.onrender.com`, and Supabase (`eu-central-1`):

- **Builds, Lint & Unit Suite:** `npm run lint` passed with 0 errors; `npm test` passed (`3` files, `11` unit tests covering 5-role RBAC isolation, video/PDF upload size & magic-byte checks, HMAC upload tickets, and Render cold-start retry rules ensuring mutations never auto-retry); both `build:backend` and `build:frontend` production builds succeeded.
- **Local Browser E2E Suite:** Passed responsive desktop/mobile public checks (`1440px`–`375px`), `axe-core` WCAG 2.1 AA check, modal keyboard focus traps, collapsed sidebar bounds, session-clear recovery, backend/frontend separation (`separation.spec.ts`), certificate renewal chaining (`learning.spec.ts`), and full Training Studio video upload + question authoring + gradebook verification (`workflows.spec.ts`).
- **Live Deployed Cloud Verification:**
  - **Public Desktop & Mobile (`https://cphl-portal.vercel.app`):** Verified at `1440x900` and `375x812` with zero horizontal overflow, verified AI-enhanced campus building image (`/images/cphl-building-studio.png`, HTTP `200`), and verified Vercel-to-Render `/api/health` proxy (`HTTP 200 {"status":"ok","service":"cphl-backend"}`). *(Note: local Nigerian mobile ISP intermittently times out TCP connections to `*.vercel.app` edge IPs while cloud checks and `*.onrender.com` remain reachable.)*
  - **Login, Logout & Strict Session Revocation:** Verified cookie persistence across reloads and strict PostgreSQL session revocation on `POST /api/auth/logout` (replaying a logged-out session cookie immediately returns `401`).
  - **All 5 Role Categories & Unauthorized Restrictions:** Verified `GENERAL_USER` (`403`/redirect from `/studio`, `/gradebook`, `/audit`, `/admin`), `TIER2_MEMBER` (unit-scoped `/gradebook`, blocked `403` from `/studio` and course creation), `TIER2_LEADER` (cross-unit `SAFETY` vs `QMS` mutations rejected with `403`), `SYSADMIN` (all-unit Studio & user admin), and `AUDITOR` (`403` on every mutating endpoint while retaining read-only global marks, expiry, and CSV report access).
  - **Supported Upload Size, Magic-Byte Validation & Unauthorized File Denial:** Verified live direct signed upload of a **14.5 MB PDF** (`15,204,352` bytes, SHA-256 verified) and a **10 MB MP4 video** (with authenticated `Range` streaming returning `206 Partial Content`), `413` rejection of a **16 MB PDF**, `400` rejection + storage deletion of a spoofed `MZ` executable renamed `.pdf`, `401` denial on unauthenticated `/api/files/<storageKey>`, `403` denial on restricted direct download by general learners, and `400` denial on public Supabase Storage URLs.
  - **Persistence Across Backend Redeploy / Container Replacement:** Replaced the Render backend container via a live redeploy (`dep-dcmrp8qvcj2c73bja7c0` → `dep-dcms56p42hec73bg8tag`) and confirmed both PostgreSQL course/question/attempt/certificate records and the 14.5 MB PDF + 10 MB MP4 private Storage objects survived intact before cleaning up the disposable QA course.

## Remaining Operational Release Gates

1. **Paid / Non-Sleeping Infrastructure:** Move off Render Free (which sleeps after 15 minutes idle) and Supabase Free (which pauses after 7 days without activity and lacks automated Point-in-Time Recovery backups) before storing authoritative staff compliance records.
2. **Identity & Credential Hardening:** Remove all `@cphl.demo` seeded accounts, enforce institutional SSO or strong password rotation + MFA, and configure automated SMTP/SMS delivery for expiry alerts alongside in-app notifications.
3. **Scheduled Background Expiry Cron:** Add a daily authenticated cron job to evaluate approaching expiry thresholds (`60/30/14/7/0` days) automatically even when staff have not logged in.
4. **Content & Curriculum Sign-Off:** Formal review of all biosafety, quality management, and genomics training videos and exam question banks by CPHL unit heads.
5. **Data Boundary:** Keep patient-identifiable clinical health data strictly out of this training platform.
