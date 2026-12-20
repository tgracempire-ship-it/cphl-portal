# Visual redesign audit

## Current user-directed simplification

This section supersedes the earlier visual-direction notes below. The user requested a simpler site, a less synthetic appearance, refinement of the earlier portal, and a better position for the building photograph. The exact reference reviewed was https://www.wearetdci.org.ng/.

The homepage now has four sections. The original ASLM building photograph is shown whole beside the institutional introduction. Public headings use Public Sans and direct page names. Capabilities use a light surface; referral guidance has a separate section. The comparison slider is removed and heritage photographs have independent frames. The optional AI studio image is preserved but unused. The portal restores its light sidebar, separate summary cards and paired overview charts while retaining role-specific actions.

Functional corrections address collapsed sidebar control crowding, misleading empty-search results during loading, and page-level handling of expired or missing sessions. Session guards preserve access rules and redirect to login rather than dereferencing a missing user. API contracts and database schema are unchanged.

The first batch passed twenty of twenty-one browser tests, with one contrast failure on the newly light referral label. The bounded correction fixed that label. The final suite passed all twenty-one tests, and the final fifty-two screenshot checks reported no failures or page errors. Current verification is in `.impeccable/review/verification.md`; the earlier independent visual verdict applies to its earlier build, not this revision.

Read-only Vercel inspection confirmed the production alias serves a Ready deployment from 19 December and has no Git repository connected. Public checks loaded the earlier homepage, and recent runtime queries returned no errors. The local revision has not been published. See `.impeccable/review/vercel-investigation.md`.

## Earlier iteration record

This is a design and source review record, not a declaration that final QA has passed. Final automated and browser verification is recorded separately by the main implementation task.

## Implemented visual direction

The public pages now use an Epidemiological Command Broadsheet direction: navy and chalk, condensed Barlow headings, ruled editorial sections, credited real institutional photography and an interactive referral console in the opening composition. Supporting pages use distinct capability, heritage, publication and referral layouts.

The authenticated portal uses Public Sans, a dark role-aware sidebar, task-led dashboards and distinct table, agenda, index, feed and course compositions. Native dialogs replace visually improvised modal wrappers. Shared semantic tokens support light and dark modes, focus visibility and reduced motion.

## Evidence limits

- The first homepage baseline capture timed out. Homepage images labelled `before` are intermediate captures, not pristine originals; they must not be presented as a faithful untouched baseline.
- The official NCDC logo and credited IHVN/ASLM photographs provide the institutional identity. At the user's request, the campus facade now uses `cphl-building-studio.png`, an explicitly labelled AI-enhanced architectural treatment of the original ASLM photograph. The source remains intact; generated fine details and landscaping are interpretive. Other original generated images remain unused. The small ASLM laboratory photograph retains native-resolution-aware framing.
- Source-backed heritage milestones (1937, 1989, 2022), address and WHO-designated reference role are linked through `src/lib/institution.ts`. This does not establish blanket ISO or full institutional accreditation. Demo publications and announcements remain labelled examples. Referral guidance is illustrative and requires receiving-team confirmation; no universal clinical transport temperature is asserted.
- WCAG 2.1 AA is the target, not a certification. Compact metadata, dark mode, keyboard operation and phone table scrolling require continued review as content evolves.
- Automated visual captures are review artifacts, not pixel-diff approval or proof of all workflow correctness.

## Scope and follow-through

This work is a visual overhaul preserving existing routes, API contracts, database models, RBAC and workflow intent. The earlier handoff's backend feature expansion is deferred. No production Supabase implementation or deployment is claimed or authorized by this work.

`DESIGN.md` records actual implemented primitives; `.impeccable/design.json` extends them with motion, breakpoints and self-contained component previews. Source of truth remains `src/app/globals.css` and the component implementations. Test commands and local/demo database requirements are in `README.md`.

## Reviewer follow-through and verification snapshot

Phone homepage layouts place the referral console before the campus image. The portal phone drawer reuses the native Modal (`cphl-drawer`), with explicit focus cycling, Escape dismissal, opener restoration and automatic close at the desktop breakpoint. Wide tables expose a phone scrolling hint and focusable scroll regions. Safety and Admin compositions use named selectors.

Public and portal route loading skeletons are implemented. Next image optimization is enabled with AVIF/WebP formats. Comment drafts use a hydration-safe `useSyncExternalStore` hook with debounced local storage, and training resolves its initial tab from server search parameters.

Latest observed verification: the authentic-asset production build passed, retaining the same three pre-existing dynamic filesystem tracing warnings in unchanged `src/lib/db.ts` and `src/lib/storage.ts`. Five unit tests passed. Public/auth/source lint and Safety/Training/workflow lint reported zero issues. A fresh axe review of fourteen routes reported zero violations; the standalone homepage check reported no serious or critical violations. Fifty-two screenshot checks reported no failures or browser errors. These are scoped observations, not an accessibility certification.

Independent review found and corrected native dialog centering (`margin: auto`, with drawer `margin: 0`) and stacked the phone Safety/Training headers. The subsequent build passed. The final nineteen-test browser suite passed in two minutes, and the new capture batch again reported fifty-two checks without failures or browser errors. The independent reviewer inspected all fifty-six final screenshots and confirmed the corrected states; its visual disposition is **Ship**, with no unresolved material visual finding. See `.impeccable/review/finish-review.md`.

An earlier suite completed eighteen of nineteen tests: its remaining failure followed an API-only role switch whose delayed `router.refresh` navigated to login. The test now explicitly navigates to the project URL after switching roles; that corrected workflow passed in the final full suite.

The gallery compares an explicitly labelled AI-enhanced campus portrait with the original Milestone commissioning photograph, rather than implying an architectural before-and-after. The hero/login background uses IHVN's actual 2022 commissioning photograph. Institutional sources were checked by the main implementation task against NCDC, IHVN and ASLM primary publications. The later image-only enhancement has its own scoped verification addendum.
