# CPHL Digital Ecosystem — Central Public Health Laboratory

A two-layer institutional platform combining:

1. **Public Institutional Portal (`/`, `/capabilities`, `/heritage`, `/publications`, `/submit-sample`)** — Mandate, interactive Then & Now heritage gallery, capabilities directory, outbreak briefs/publications, and sample submission guidelines. No security-sensitive floorplans, access points, or patient-identifiable data (PHI) are published.
2. **Authenticated Internal Operations Portal (`/login`, `/dashboard`, `/documents`, `/projects`, `/training`, `/safety`, `/calendar`, `/notifications`, `/audit`, `/admin`)** — Role-scoped enterprise operations powered by server-side RBAC, private validated file uploads, immutable document versioning, Google Docs/Sheets project review loops, program-based LMS with E-certificate retraining chains, safety incident/CAPA tracking, and an immutable audit trail.

## Tech Stack

- **Framework:** Next.js App Router (TypeScript strict mode)
- **Styling:** Tailwind CSS v4 with custom light/dark institutional design tokens (locally hosted `Public Sans` + `Barlow Condensed`)
- **Database:** Prisma 6 (SQLite for zero-config local dev; PostgreSQL-ready by updating `provider` and `DATABASE_URL`)
- **Validation & Security:** Zod, `crypto.scrypt` password hashing, opaque DB-backed `HttpOnly` sessions, magic-byte upload validation, strict `AUDITOR` read-only mutation guard
- **Charts & Testing:** Recharts, Vitest

## Quick Start

```bash
cd cphl-portal
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Open `http://localhost:3000`.

## Demo Accounts (Password: `CphlDemo!2026`)

| Email | Role | Unit | Notes |
|---|---|---|---|
| `admin@cphl.demo` | `SYSADMIN` | GENERAL | Full system administration |
| `auditor@cphl.demo` | `AUDITOR` | GENERAL | Strictly read-only (all mutations return `403`) |
| `qms.lead@cphl.demo` | `TIER2_LEADER` | QMS | Approves QMS docs, receives escalations |
| `safety.lead@cphl.demo` | `TIER2_LEADER` | SAFETY | Approves Safety docs, manages CAPAs & escalations |
| `qms.member@cphl.demo` | `TIER2_MEMBER` | QMS | Uploads/comments in QMS, assigns projects to General Users |
| `safety.member@cphl.demo` | `TIER2_MEMBER` | SAFETY | Uploads/comments in Safety, manages CAPAs |
| `staff@cphl.demo` | `GENERAL_USER` | GENERAL | Seeded with an **expired BSL-3 cert** (`PENDING_RETRAINING`) |

## Running Tests & Production Build

```bash
npm test
npm run build
npm run test:e2e
npm run test:visual
```

## Switching to PostgreSQL

In `prisma/schema.prisma`, change:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Set `DATABASE_URL` in `.env` to your PostgreSQL connection string, then run `npx prisma db push` and `npx tsx prisma/seed.ts`.

## Security & Scope Notes

- **Download Controls:** LMS materials flagged `disableDownload` apply dynamic viewer watermarking, context-menu deterrence, and print-blocking CSS. Authorized users can still capture displayed screens, so controls are paired with access auditing rather than claiming absolute DRM.
- **Placeholder Institutional Content:** Sample announcements and publication records remain labelled demo content. Institutional address, reference role and the 1937/1989/2022 heritage milestones use published sources centralized in `src/lib/institution.ts`; no blanket ISO or full institutional accreditation is asserted.
- **No Patient Records (PHI):** Do not store patient-identifiable clinical records in this platform.

## Visual system and browser review

This iteration is a visual overhaul of public pages and the authenticated workspace. Routes, database models, API contracts, RBAC and workflow intent are preserved; the original handoff's backend feature expansion is deferred. No deployment or production Supabase implementation is included in this scope.

See [DESIGN.md](DESIGN.md) for implemented design tokens and component guidance, [.impeccable/design.json](.impeccable/design.json) for preview extensions, and [DESIGN_AUDIT.md](DESIGN_AUDIT.md) for evidence limits. Public Sans variable and Barlow Condensed semibold are served locally from `public/fonts`; their OFL license files are included there. The supplied official NCDC logo and original IHVN/ASLM photographs retain source credits. The simplified homepage shows the original building photograph prominently; heritage photos use independent frames. The optional AI studio treatment remains saved in `public/images/cphl-building-studio.png` with its prompt/provenance but is no longer shown. The portal restores the familiar light sidebar, separate summary cards and paired charts.

Browser tests use Playwright's installed Chrome channel. `npm run test:e2e` expects a prior `npm run build` and starts the built application on port 3001, unless `PLAYWRIGHT_BASE_URL` points to an already running application. Tests use the seeded demo accounts above. Workflow tests create labelled E2E demo records: run them only against a local/demo database.

`npm run test:visual` requires an already running app (default `http://localhost:3000`, override with `PLAYWRIGHT_BASE_URL`) and writes multi-viewport public/portal captures plus `browser-report.json` into `.impeccable/review`. It also signs into seeded demo accounts. These captures support manual review; they are not a pixel-diff regression gate. Test commands document the verification procedure and do not claim final QA has completed.

Accessibility review against an already running app (default port 3001, override with `PLAYWRIGHT_BASE_URL`):

```bash
node scripts/accessibility-review.mjs
```

This Chrome/axe review signs in with the seeded administrator demo account and checks fourteen additional public/portal routes. The homepage is covered separately by the browser test suite. Automated scans supplement keyboard and visual review.

On Windows, stop app and test processes before `npm run build` regenerates Prisma. Do not overlap Vitest/Prisma tests with `prisma generate`: active processes can lock the Prisma engine file.

Reviewer follow-through includes AVIF/WebP image optimization, public/portal route skeletons, an accessible native mobile drawer and a dedicated referral section. Comment drafts use a hydration-safe `useSyncExternalStore` hook with debounced local storage; the training initial tab is resolved from server search parameters. These details preserve the existing workflow contracts.
