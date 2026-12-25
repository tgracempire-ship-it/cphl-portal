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

## Remaining Operational Release Gates

1. **Paid / Non-Sleeping Infrastructure:** Move off Render Free (which sleeps after 15 minutes idle) and Supabase Free (which pauses after 7 days without activity and lacks automated Point-in-Time Recovery backups) before storing authoritative staff compliance records.
2. **Identity & Credential Hardening:** Remove all `@cphl.demo` seeded accounts, enforce institutional SSO or strong password rotation + MFA, and configure automated SMTP/SMS delivery for expiry alerts alongside in-app notifications.
3. **Scheduled Background Expiry Cron:** Add a daily authenticated cron job to evaluate approaching expiry thresholds (`60/30/14/7/0` days) automatically even when staff have not logged in.
4. **Content & Curriculum Sign-Off:** Formal review of all biosafety, quality management, and genomics training videos and exam question banks by CPHL unit heads.
5. **Data Boundary:** Keep patient-identifiable clinical health data strictly out of this training platform.
