---
name: CPHL Digital Ecosystem
description: Simple institutional website and familiar light staff workspace
colors:
  navy: "#0a1e2e"
  chalk: "#f4f7f5"
  surface: "#ffffff"
  surface-muted: "#eaf0ed"
  border: "#d5dfda"
  border-strong: "#aebeb6"
  muted-ink: "#4c625d"
  emerald: "#14b884"
  accessible-green: "#08745a"
  primary-hover: "#173a46"
  warning: "#b45309"
  warning-soft: "#fef3c7"
  danger: "#b91c1c"
  success: "#15803d"
  info: "#0369a1"
typography:
  legacy-display:
    fontFamily: "Barlow Condensed, sans-serif"
    fontWeight: 600
    usage: "Retained login and small legacy identity details; main public headings use Public Sans."
  display:
    fontFamily: "Public Sans, sans-serif"
    fontSize: "clamp(38px, 4.3vw, 62px)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Public Sans, sans-serif"
    fontSize: "clamp(38px, 3.6vw, 54px)"
    fontWeight: 600
    lineHeight: 1.05
  workspace-title:
    fontFamily: "Public Sans, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Public Sans, sans-serif"
    fontSize: "14px"
    lineHeight: 1.9
  label:
    fontFamily: "Public Sans, sans-serif"
    fontSize: "12px"
    fontWeight: 500
rounded:
  sm: "0.25rem"
  md: "0.375rem"
  lg: "0.75rem"
  workspace: "8px"
spacing:
  field-inline: "12px"
  panel: "24px"
  section: "88px"
components:
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.chalk}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  referral-action:
    backgroundColor: "{colors.emerald}"
    textColor: "#071e25"
    padding: "13px 19px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.navy}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "4px 12px"
  workspace-panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.workspace}"
---

# Design System: CPHL Digital Ecosystem

## Overview

The user requested a simpler site, less synthetic styling, and refinement of the earlier portal rather than a replacement visual identity. The public homepage now has four sections: an institutional introduction with the real building photograph, capabilities, referral guidance, and updates. Supporting pages retain detailed institutional history and source material.

The visual reference is https://www.wearetdci.org.ng/: clear opening copy, prominent photography, quiet typography and straightforward navigation. CPHL retains its own identity, content and palette. No reference-site text or imagery is reused.

The staff portal restores the earlier light sidebar, separate summary cards and paired overview charts. Role permissions, existing workflows and the useful role-specific priorities are preserved. Keep forms, tables and statuses practical. Do not add decorative panels or extra interaction steps.

## Colors

### Primary

Navy anchors the public introduction, footer and primary actions. The portal sidebar follows the semantic surface color, white in light mode. The primary hover tone offers a visible state without changing the character of the surface.

### Secondary

Emerald highlights the public referral action and small identity details. Accessible green carries text links, focus and ordinary secondary controls on light surfaces. Keep these distinct: the brighter emerald is paired with dark ink.

### Tertiary

Amber warning text and pale amber surfaces identify illustrative or provisional material and retraining attention. Danger, success and information colors retain their semantic meanings in operational states.

### Neutral

Chalk is the page canvas; white separates working surfaces. Muted green-grey surfaces, borders and ink create hierarchy without decoration. Dark mode overrides the semantic CSS variables in `frontend/src/app/globals.css`; the public introduction and footer retain their institutional dark anchors.

**The Evidence Rule.** Keep placeholder and illustrative notices visible beside the material they qualify.

## Typography

**Display Font:** Public Sans, sans-serif, locally hosted variable weight. Barlow Condensed remains available for legacy surfaces, not the main public headings.

**Body Font:** Public Sans, sans-serif, locally hosted variable weight.

Display type creates institutional scale on public pages. Public Sans handles navigation, reading, form controls, tables and every portal heading. Metadata is deliberately smaller than reading copy; do not apply its density to paragraphs.

### Hierarchy

- Display: homepage headline; responsive overrides reduce the desktop scale.
- Headline: public section and editorial feature headings.
- Workspace title: practical, sentence-case task headings.
- Body: public explanatory paragraphs; operational body copy commonly uses 11–13px with generous leading.
- Label: compact navigation and field labels; fine metadata uses 9–11px.

Use Public Sans consistently for public headings and staff task execution. Keep display sizes moderate and labels explicit.

## Layout

Public content uses a 1248px maximum width with responsive gutters. The homepage introduction pairs direct copy with the original ASLM building photograph, shown whole with its source caption below. The specimen referral form has its own section. Public navigation becomes a disclosure below 1000px. Hero and content columns stack below 900px.

Heritage photographs have separate static frames and source credits. The old comparison slider has been removed because unrelated photographs should not clip each other. The AI studio treatment remains saved as an unused optional asset; do not present it as a documentary photograph.

The desktop portal has a 256px light sidebar, a compact 64px top bar and separate 12px-radius summary cards. Charts appear together above the work lists. On phones, navigation uses the accessible native drawer and summary cards form two columns. The collapsed desktop sidebar stacks header/footer controls so they fit.

## Elevation & Depth

Depth comes primarily from tone, rules and photographic overlays. Light-mode cards have no shadow. Elevated surfaces use `0 16px 48px #0a1e2e1a`; native dialogs use `0 24px 80px #0005` and a dark translucent backdrop. Dark-mode shadow overrides live with the semantic tokens.

**The Quiet Surface Rule.** Keep everyday panels flat; reserve strong elevation for dialogs.

## Shapes

Public sections remain flat. The homepage referral form, workspace panels and summary cards use a 12px radius. Photographs use small 4px corners. Circles are reserved for avatars and status marks; fine borders define lists, indexes and tables.

## Components

### Buttons

Shared portal buttons offer primary, secondary, outline, ghost, danger and link variants, with 32px, 36px and 44px height options. Default controls use modest corners, explicit hover changes, focus rings and reduced disabled opacity. The homepage referral action uses navy with light text; the dark referral-guide console retains its emerald action. Both preserve visible focus and sufficient height.

### Inputs / Fields

White or semantic surface fills, strong borders and modest corners keep fields recognizable. Shared fields are 36px high; login fields and dialog controls receive larger local sizing. Focus uses an accent ring or a two-pixel outline with offset. Preserve native select and validation behavior.

### Navigation

The public masthead combines the CPHL typographic lockup with the official NCDC logo, quiet links and an active underline. Preserve logo proportions and legibility. The portal restores the light sidebar with a navy active item and persistent role context. Dark mode follows semantic tokens. The native phone drawer retains focus containment, Escape dismissal, opener restoration and automatic close at the desktop breakpoint.

### Cards / Containers

Workspace panels group related work with a fine border, flat surface and compact heading. Projects form a ruled index, notifications form a feed, calendar items form an agenda, and courses form a catalog. Preserve these different reading patterns rather than forcing all modules into a uniform card grid.

### Loading States

Public and portal routes use structural loading skeletons that echo their content hierarchy. Keep loading surfaces quiet and respect the global reduced-motion override.

### Status Chips

Compact rounded status badges accompany text labels. Color supports the explicit status; it does not replace it. Amber retraining notices contain a clear next action.

### Institutional Photography

The AI-enhanced studio treatment of the ASLM facade photograph anchors the homepage, with its enhancement labelled and source credited. IHVN commissioning and ASLM campus photographs appear in independent heritage frames with published source links. The original photograph remains preserved on disk. Institutional sources are centralized in `frontend/src/lib/institution.ts`.

### Referral Console

A native stream selector changes illustrative guidance and links to `/submit-sample?stream=...`. Keep receiving-team verification visible and avoid universal transport or temperature claims.

### Dialogs

Use the native dialog component for workflow forms and the portal mobile drawer. Preserve explicit Tab/Shift+Tab focus cycling, Escape dismissal, opener focus restoration, explicit close controls and a scrollable constrained viewport. Entry motion is brief; reduced-motion preferences disable meaningful movement.

## Do's and Don'ts

### Do:

- Do retain published source credits on real photography and illustrative labels on any synthetic imagery used in future.
- Do pair bright emerald with dark ink and use accessible green for light-surface text.
- Do keep task priority, role context and status text legible in the portal.
- Do preserve keyboard focus, mobile disclosures, table scrolling and reduced-motion behavior.

### Don't:

- Don't present demo announcements or illustrative referral guidance as verified operational instructions.
- Don't use condensed display type for operational forms or tables.
- Don't replace varied module compositions with repeated decorative cards.
- Don't alter the supplied official logo or fabricate accreditation scope, statistics or clinical handling requirements.
