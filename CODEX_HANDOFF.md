# CPHL Digital Ecosystem — Project Dossier & Codex Handoff

## 1. Project Identity & Mandate
- **Institution:** Central Public Health Laboratory (**CPHL**), Yaba, Lagos, Nigeria.
- **Architecture:** Two-layer Next.js App Router platform:
  1. **Public Institutional Website (`/`, `/capabilities`, `/heritage`, `/publications`, `/submit-sample`):** Mandate, Yaba heritage & interactive "Then & Now" comparison, Capabilities Directory (Genomics, Reference Diagnostics, QMS, Biosafety), Publications/Outbreak Briefs, and Partner Sample Submission guidelines.
  2. **Authenticated Internal Operations Portal (`/login`, `/dashboard`, `/documents`, `/projects`, `/training`, `/safety`, `/calendar`, `/notifications`, `/audit`, `/admin`):** 5-role server-enforced RBAC (`GENERAL_USER`, `TIER2_MEMBER`, `TIER2_LEADER`, `SYSADMIN`, read-only `AUDITOR`), unit-scoped controlled documents with immutable versioning and comment attachments, projects & subtasks with Google Docs/Sheets live URL review & initiator closure loop, program-based Training LMS (`BSL-3`, `GENOMICS`, `GENERAL_LAB`) with watermarked/print-restricted course viewer, quizzes, immutable E-certificate renewal chains, 60/30/7/0-day alerts, Lead escalations, automatic BSL-3 `PENDING_RETRAINING` flagging, Safety Incident/Near-Miss & CAPA management, `Cmd+K` search/command palette, and immutable audit trail with CSV exports.

## 2. Verified CPHL Yaba Facts, Official Logos & Real Building Photos (Use These!)
- **Read `PRODUCT.md` first** — it now contains verified historical, accreditation, address, and asset records for CPHL Yaba:
  - **Official Affiliation:** **Central Public Health Laboratory (CPHL), Yaba** — Lagos Campus of the **Nigeria Centre for Disease Control and Prevention (NCDC)** National Reference Laboratory, under the Federal Ministry of Health & Social Welfare.
  - **Verified Address & Contact:** **67 Murtala Muhammed Way, Yaba, Lagos, Nigeria** (historic Yaba Medical Compound) · NCDC Toll-Free Connect Centre: **`6232`** · Email: **`info@ncdc.gov.ng`**.
  - **Verified Heritage Timeline:** **1925** Rockefeller West African Yellow Fever Commission in Yaba (Dr. Adrian Stokes isolated yellow fever virus in Lagos in **1927**) → **1937** Federal Laboratory Services (Bacteriology/TB in Yaba) → **1943–1991** Yellow Fever Research Institute & Federal Vaccine Production Laboratory → **3 November 1989** commissioned as CPHL by Minister of Health **Prof. Olikoye Ransome-Kuti** (with WHO, UNICEF, USAID) → **2014** hosted Nigeria's **Ebola Emergency Operations Centre (EOC)** → **11 August 2022** commissioned the **National Biorepository Center, Lagos** (NCDC / U.S. CDC / IHVN) → **2023–2024** multi-pathogen genomics & lab renovation (Africa CDC / ASLM / UKHSA).
  - **Verified Designations:** WHO-designated Reference Laboratory for **Measles, Rubella, and Yellow Fever** (full WHO accreditation for Measles & Rubella); Molecular/Virology & Next-Gen Genomics (VHFs/Lassa, Mpox); Bacteriology & AMR (Cholera, Meningitis, TB); National Biorepository Center; NCDC ISO 15189 QMS framework.
  - **Official Logos & Real Photos Downloaded in `public/images/verified/`:**
    - `public/images/verified/ncdc-logo.png` — Official NCDC (`#008751` green starburst) + Coat of Arms lockup.
    - `public/images/verified/nigeria-coat-of-arms.png` — High-res Nigerian Coat of Arms (`960px` PNG).
    - `public/images/verified/aslm-cphl-1.jpg` — **Real front building facade of CPHL Yaba** (two-storey recessed-bay modernist concrete building with NCDC/CPHL 67 Murtala Muhammed Way signboard).
    - `public/images/verified/cphl-yaba-building-ihvn-1.jpg` — High-res (`1600x1067`) **National Biorepository Center, Lagos** commissioning plaque at CPHL Yaba.
    - `public/images/verified/aslm-cphl-2.jpg` — **Real renovated laboratory interior** inside CPHL Yaba.
- **Biosecurity & Integrity:** Still never fabricate sample counts or turnaround metrics, never expose internal floorplans/security cameras/access points, never store clinical PHI, and keep `AUDITOR` strictly read-only (`403 Forbidden` on all mutating routes).

## 3. Current Stack & Deployment
- **Stack:** Next.js 16.5.3 (App Router, React 19, TypeScript strict), Tailwind CSS v4 (`@tailwindcss/postcss`), Prisma 6.19.3 (SQLite local dev + `/tmp/cphl-dev.db` Vercel demo fallback; ready for Supabase PostgreSQL), Zod, Recharts, Lucide, Framer Motion, Vitest 3.
- **Vercel Production:** `https://cphl-portal.vercel.app` (Team `tgrace`, project `cphl-portal`, ID `prj_Bq2WuhTJZILS07LF9la2pH8cisLD`). Note: some Nigerian ISPs throttle `*.vercel.app`; attach a custom domain for public launch.
- **Seeded Demo Accounts (Password: `CphlDemo!2026`):**
  - `admin@cphl.demo` (`SYSADMIN`)
  - `auditor@cphl.demo` (`AUDITOR` — read-only)
  - `qms.lead@cphl.demo` (`TIER2_LEADER` / `QMS`)
  - `safety.lead@cphl.demo` (`TIER2_LEADER` / `SAFETY`)
  - `qms.member@cphl.demo` (`TIER2_MEMBER` / `QMS`)
  - `safety.member@cphl.demo` (`TIER2_MEMBER` / `SAFETY`)
  - `staff@cphl.demo` (`GENERAL_USER` — seeded with expired BSL-3 cert & `PENDING_RETRAINING`)

## 4. Locked Landing-Page Redesign Direction & Rendered Comps
- **Visual World:** **Epidemiological Command Broadsheet** (`seed:9464f0d0c0e35b15`).
- **Rendered Comps Ready in `.impeccable/mocks/` (each with `.png.json` prompt sidecar & embedded prompt provenance):**
  1. `.impeccable/mocks/comp-01-dispatch-matrix.png` — Asymmetric 3-zone broadsheet + right-side Specimen Dispatch Ticket.
  2. `.impeccable/mocks/comp-02-datum-crosssection.png` — Edge-to-edge Then-to-Now diptych split by emerald calibration line + horizontal Specimen Intake Console + dark ruled Capabilities index.
  3. `.impeccable/mocks/comp-03-broadsheet-index.png` — Left vertical dark-slate command rail + chalk-white 1px-ruled 4-column Division & Specimen Referral Matrix.
  *(Note: When building from any of these comps, replace any unverified dates like "EST. 1928/1952" or unverified TAT/ISO claims visible inside the generated mock pixels with verified CPHL Yaba copy or clearly marked placeholders per `PRODUCT.md`.)*
- **Palette:** Deep command slate `#0A1E2E`, signal emerald `#14B884`, chalk data stock `#F4F7F5`, muted thermal amber `#E08A1E`, separated by `1px` architectural datum hairlines.
- **Typography:** Self-hosted condensed architectural grotesque display `.woff2` font (`public/fonts/`), clean body sans, and `tabular-nums` monospace for codes, temperatures, and dates.
- **First Viewport:** Asymmetric national reference intake broadsheet featuring a working interactive **Specimen Dispatch / Referral Selector** alongside the Yaba heritage-to-genomics visual narrative.
- **Craft Bans:** No eyebrow/kicker labels above headings, no gratuitous `01/02/03` section numbering, no uniform 3-card icon grids, no gradient text, no thick `>1px` left-border callouts.

## 5. Next Engineering Priorities
1. Complete the **Epidemiological Command Broadsheet** redesign across `src/app/(public)/*` with self-hosted `.woff2` display font and themed browser surfaces (`::selection`, focus rings, scrollbars).
2. Deepen internal portal UX: in-browser watermarked document preview drawer, nested comment reply UI, project subtask creation UI, SysAdmin course/alert controls, and printable E-certificate view.
3. Add **Supabase PostgreSQL + Supabase Storage** production adapters (`DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`) + CSRF Origin checks on mutating routes.
4. Expand **Vitest** unit tests and add **Playwright** E2E tests covering all 5 roles, upload validation, certificate renewal chains, and responsive `1440px` / `390px` viewports.
