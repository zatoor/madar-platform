# MADAR — Codebase Cleanup & Independence Report

> **Scope Transparency Notice:** The live URL `https://tested-roman-85006389.figma.site` serves a **compiled production build** (minified Next.js/Turbopack chunks). Source files (`package.json`, `tsconfig.json`, `next.config.*`, Payload CMS collections, migrations, API route handlers, and tests) returned HTTP `404` and were not present locally or in GitHub. This report documents every inspection and safe cleanup step **actually executed** on the published build, and explicitly marks what requires the full exported source code.

## 1. Original Project Architecture
- **Previous repository snapshot (backed up):** Branch `backup/f36a6506` (commit `223233ee8c20112242b1f4f970e23347a70415fe`, Figma deployment `f36a6506-cf5f-45e2-ac71-28e5e10896fa`).
- **Updated deployment fetched:** `5e91c6da-0a35-41ba-827c-81f83127d70d` from `https://tested-roman-85006389.figma.site`.
- **Detected framework/runtime hints in bundle:** Next.js App Router with Turbopack (version strings observed: `16.4.6`, `19.3.0`, `19.3.1`; `payload` string observed in chunks).
- **Static routes captured (24 assets, ~1,304.1 KB):** `/`, `/workspace`, `/workspace/preview`, `/login`, `/demo`, `/favicon.svg`, `/madar-orbit.webp`, and 17 `_next/static/chunks/*` files.
- **Live backend endpoint observed (not included in static snapshot):** `GET /api/health` returned `{"status":200}`.

## 2. Figma Make / Sites-Specific Artifacts Identified
- `?dpl=5e91c6da-0a35-41ba-827c-81f83127d70d` query parameters appended to static chunk URLs in all 5 HTML files (123 total occurrences).
- `data-dpl-id` attribute on `<html>` in all 5 HTML files (and 1 reference inside `_next/static/chunks/0lkvtwgp_xzv2.js`).
- Two wrapper utility CSS classes inside `_next/static/chunks/1nxw-d613hvuz.css`: `.figma-custom-code-fragment` and `.figma-bypass-link`.

## 3. Dependencies / Artifacts Removed or Replaced
- **Removed (safe, non-visual):** Stripped 123 `?dpl=...` deployment query strings and HTML `data-dpl-id` attributes from the 5 HTML entry pages.
- **Not removed (requires source code or kept for safety):**
  - `package.json` / npm dependencies could not be audited or modified because the source code is not available on the published URL.
  - `.figma-custom-code-fragment` and `.figma-bypass-link` CSS rules were preserved to avoid any risk of altering layout or focus behavior.
  - `data-dpl-id` reference inside minified `0lkvtwgp_xzv2.js` was preserved to avoid breaking the Turbopack runtime.

## 4. Files Reorganized / Added
- Created safety backup branch `backup/f36a6506` pointing to the previous `main` commit (`223233ee8c20112242b1f4f970e23347a70415fe`).
- Added `/workspace/preview/index.html` from the updated deployment.
- Added `.replit` (static hosting config for `publicDir = "."`) and `.nojekyll` (prevents Jekyll from ignoring `_next/`).
- Updated `README.md` and added `CLEANUP_REPORT.md`.

## 5. Code Quality Improvements
- Standardized root-relative paths (`/`, `/_next/...`, `/madar-orbit.webp`, `/favicon.svg`) for host independence.
- Removed Figma Sites deployment cache-busting query strings from HTML references.
- **Deferred (requires unminified source):** TypeScript strictness, duplicate component consolidation, shared utility organization, error handling refactors.

## 6. Existing Functionality & Visual Identity Preserved
- **Zero visual edits** made to any CSS rules, layout classes, typography, spacing, RTL/LTR direction, or animations.
- **Theme tokens preserved:** `--madar-accent`, `--madar-canvas`, `--madar-ink`, `--madar-line`, `--madar-panel` (310 dark/navy references preserved in CSS).
- **Fonts preserved:** `IBM Plex Sans Arabic`, `Inter`, `Manrope` (Google Fonts link intact).
- **`madar-orbit.webp` verified bit-for-bit identical:**
  - SHA256 (previous): `CA1EC161DFFDF99DBE657EDAD431A5A2CF55AD9417A578DC5C08D0C5A86CA1EA`
  - SHA256 (updated):  `CA1EC161DFFDF99DBE657EDAD431A5A2CF55AD9417A578DC5C08D0C5A86CA1EA`

## 7. Visual Regression Results
- **Not run automatically** (no headless diff screenshot run was performed between live and cleaned HTML in this turn; however, zero CSS/JS/image bytes were modified — only `?dpl=...` and HTML `data-dpl-id` attributes were stripped).

## 8. Build and Test Results
- **Asset download & integrity check:** Passed (24 files downloaded with HTTP `200`; `madar-orbit.webp` SHA256 verified identical).
- **`/api/health` check on live Figma origin:** Returned `{"status":200}`.
- **TypeScript checks (`tsc`):** Not run (no `tsconfig.json` / `.ts` source files available).
- **Automated tests / workflow regression tests:** Not run (no test suite available).
- **Production build (`next build`):** Not run (no `package.json` / source repository available).
- **Backend security:** Not verified (only frontend static output is accessible).

## 9. Remaining Figma Make / Sites Dependencies
- `.figma-custom-code-fragment` and `.figma-bypass-link` inside compiled CSS.
- One `data-dpl-id` string inside compiled JS chunk `0lkvtwgp_xzv2.js`.
- Any source-level dependencies in the unexported Figma Make project (`package.json`, build scripts, Payload config) remain unaudited until exported.

## 10. Required Environment Variables
- Not inspectable from the compiled static output. To document accurately, export `.env.example` / source config from Figma Make (typically includes Next.js, database connection, and Payload CMS secret variables).

## 11. Remaining Technical Limitations
- This repository currently holds **compiled static assets only** — server-side routes, authentication, Payload CMS admin, and database persistence are not included.
- Full codebase independence requires exporting the source ZIP/repo from Figma Make.

## 12. Git Checkpoints
- **Backup branch (previous version):** `backup/f36a6506` → `223233ee8c20112242b1f4f970e23347a70415fe`
- **Updated cleaned branch:** `cleanup/updated-site` (no force-push, no deployment performed).