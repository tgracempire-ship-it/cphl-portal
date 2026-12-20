# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (landing page):** partner health facilities, state epidemiology teams, referring laboratories and members of the public in Nigeria who need to trust the Central Public Health Laboratory (CPHL), Yaba, Lagos, understand its WHO/NCDC reference testing divisions, and follow exact sample referral procedures.
- **Secondary:** CPHL Yaba staff using the site as the gateway into the authenticated internal operations portal (General Users, QMS and Safety unit members, Tier 2 Leads, SysAdmin, read-only Auditors).

## Product Purpose

A two-layer platform for **Central Public Health Laboratory (CPHL), Yaba, Lagos** (67 Murtala Muhammed Way, Yaba — Lagos Campus of the NCDC National Reference Laboratory): a public institutional website (mandate, century-long Yaba Medical Compound heritage from 1925/1937/1989 to modern genomics & biorepository infrastructure, capabilities, outbreak briefs, sample submission, contact) and an authenticated internal operations portal (controlled documents with versioned unit review, projects with Google Docs/Sheets links, program-based training LMS with e-certificate expiry and retraining escalation, safety incidents and CAPA, immutable audit trail).

## Positioning

Nigeria's historic public health reference laboratory in the Yaba Medical Compound—tracing roots to the 1925 Rockefeller West African Yellow Fever Commission and 1937 Federal Laboratory Services, formally commissioned as CPHL on 3 November 1989 by Prof. Olikoye Ransome-Kuti, site of the 2014 Ebola EOC, and today operating under NCDC with full WHO Measles/Rubella accreditation, multi-pathogen genomic sequencing, and the National Biorepository Center, Lagos (commissioned 11 August 2022).

## Operating Context

- Located at **67 Murtala Muhammed Way, Yaba, Lagos, Nigeria**, operating under the Directorate of Public Health Laboratory Services, Nigeria Centre for Disease Control and Prevention (NCDC), Federal Ministry of Health and Social Welfare.
- Partner facilities refer specimens across southern Nigeria and nationwide for Measles, Rubella, Yellow Fever, Viral Hemorrhagic Fevers (Lassa), Mpox, Cholera, Meningitis, AMR and genomic surveillance.
- Staff work across legacy modernist wings and newly renovated molecular, genomics and biorepository suites; compliance is tracked through ISO 15189-aligned QMS reviews, safety reporting and mandatory program-based training.
- Users are frequently on mobile devices and variable Nigerian network connections (`*.vercel.app` is throttled on some local ISPs, so a custom domain is recommended for public rollout).

## Capabilities and Constraints

- Stack: Next.js App Router, TypeScript, Tailwind CSS v4, Prisma (SQLite demo; PostgreSQL/Supabase planned), deployed on Vercel.
- Public pages must never publish internal floorplans, camera locations, containment access procedures or security-sensitive infrastructure details.
- Not a patient-level clinical records system; zero patient-identifiable health information (PHI).

## Brand Commitments

- Name: **Central Public Health Laboratory (CPHL), Yaba, Lagos** — Campus of the **Nigeria Centre for Disease Control and Prevention (NCDC)**, Federal Ministry of Health & Social Welfare.
- Official Logo Assets available in repo:
  - `public/images/verified/ncdc-logo.png` (Official NCDC emerald starburst + Coat of Arms of Nigeria lockup; brand emerald `#008751`).
  - `public/images/verified/nigeria-coat-of-arms.png` (Federal Republic of Nigeria Coat of Arms).

## Evidence on Hand

- **Verified Institutional Facts:**
  - Address: `67 Murtala Muhammed Way, Yaba, Lagos, Nigeria`. NCDC Toll-Free Connect Centre: `6232`; Official Email: `info@ncdc.gov.ng`.
  - Heritage milestones: 1925 Rockefeller West African Yellow Fever Commission in Yaba (Dr. Adrian Stokes isolated yellow fever virus in 1927); 1937 Federal Laboratory Services bacteriology unit in Yaba; 1943–1949 Yellow Fever Research Institute & subsequent Federal Vaccine Production Laboratory; 3 November 1989 commissioned as CPHL by Prof. Olikoye Ransome-Kuti (supported by WHO, UNICEF, USAID); 2014 Lagos Ebola Emergency Operations Centre (EOC) host; 11 August 2022 National Biorepository Center, Lagos commissioned (NCDC, U.S. CDC, IHVN); 2023–2024 multi-pathogen genomics & facility renovation (NCDC, Africa CDC, ASLM, UKHSA).
  - Accreditations & designations: WHO-designated regional/zonal reference laboratory for Measles, Rubella and Yellow Fever; achieved full WHO laboratory accreditation for Measles and Rubella; participates in NCDC's ISO 15189 quality management framework.
- **Verified Real Photographs in Repo (`public/images/verified/`):**
  - `public/images/verified/aslm-cphl-1.jpg` — Actual front facade of CPHL Yaba at 67 Murtala Muhammed Way showing its two-storey recessed-bay modernist concrete architecture and NCDC/CPHL rooftop signboard.
  - `public/images/verified/cphl-yaba-building-ihvn-1.jpg` — High-resolution (`1600x1067`) photo of the CPHL Yaba National Biorepository Center commissioning plaque (11 August 2022).
  - `public/images/verified/aslm-cphl-2.jpg` — Actual renovated laboratory bench interior at CPHL Yaba.
- **Illustrative / Synthetic Assets (`public/images/*.jpg`):**
  - `hero-institute.jpg`, `heritage-then.jpg`, `campus-now.jpg`, `genomics-lab.jpg` remain AI-generated editorial illustrations and must be labelled illustrative wherever used alongside real photos, until higher-resolution archival 1920s–1950s Yaba photos (from Rockefeller Archive Center Series 495O / NLM) or new campus photography are added.
- **Do Not Fabricate:** Exact sample turnaround counts, staff headcounts, or unverified per-assay ISO accreditation scope numbers.

## Product Principles

1. Lead with CPHL Yaba's real century-long scientific lineage and verified WHO/NCDC mandate—never generic medical-template filler.
2. Keep the referring facility's next action (how to package and submit a sample to 67 Murtala Muhammed Way, Yaba) one interaction away.
3. Pair historic Yaba stewardship (1925/1937/1989) with modern multi-pathogen genomics and biobanking.
4. Biosecurity before showmanship: zero floorplans, camera angles, or access details on public pages.
5. Fast, high-contrast, and resilient on mobile and low-bandwidth Nigerian connections.

## Accessibility & Inclusion

WCAG 2.1 AA target; keyboard operable; respects reduced-motion; legible on mobile screens in bright daylight.
