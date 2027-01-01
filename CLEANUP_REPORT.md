# MADAR — Professional Codebase Cleanup & Independence Report

> **Safety Summary:** Original exported source code (`code_(1).zip`) is preserved untouched in local backup `madar-source-original`. All edits were applied to a separate clean working tree (`madar-source-clean`) and pushed to branch `source/clean` on `zatoor/madar-platform`. No visual redesign was made, no database schemas/collections/auth policies were altered, and no deployment was performed.

## 1. Original Project Architecture
- **Framework:** Next.js `16.4.6` (App Router, Turbopack, `output: 'standalone'`), React `19.3.1`, TypeScript `6.0.3`, Tailwind CSS `4.0.0`.
- **CMS / Backend:** Payload CMS `4.0.0-beta.12` via `@payloadcms/figma` (`1.0.0-beta.6`), `@payloadcms/plugin-mcp`, `@payloadcms/plugin-cloud-storage`, `@payloadcms/richtext-lexical`, `@payloadcms/ui`.
- **Collections (`src/collections/`):** `Admins`, `Media`, `Folders`, `Tags`, `Users`, `Institutions`, `Departments`, `InstitutionMemberships`, `DepartmentAssignments`, `RoleGrants`, `InstitutionConfigurations`, `Challenges`, `Ideas`.
- **Frontend Routes (`src/app/(frontend)/`):** `/`, `/login`, `/demo`, `/platform`, `/workspace`, `/workspace/preview`, `/institutions/[institution]`, `/preview/[role]`, plus API routes `/session`, `/workspace/assist`, `/workspace/change`.
- **Payload / MCP Routes:** `/admin/[[...segments]]`, `/admin/logout`, `/api/[...slug]`, `/api/graphql`, `/api/graphql-playground`, `/.well-known/oauth-protected-resource/[[...path]]`.
- **Components (`src/components/`):** 18 modular MADAR components covering SignIn, Platform Workspace, Institution Workspace, Preview Mode, Idea Workflow, Delivery, Outcomes/ROI, Communications, Assistant, Visuals, Demo.
- **Core Lib (`src/lib/`):** `app-auth.ts`, `madar-request.ts`, `madar-roles.ts`, `madar-tenancy.ts`, `payload.ts`.
- **Tests (`tests/`):** `identity-managed.ts`, `identity-policy.mjs`, `tenant-authorization.ts`, `tenant-fixtures.mjs`, `workspace-ui.mjs`.

## 2. Figma Make-Specific Dependencies & Artifacts Identified
| Item | Status | Reason |
|---|---|---|
| `html-react-parser` (`^5.2.10`) | **Removed** | Only used by `src/lib/make-custom-code.tsx`; `.figma/make/site.json` defines no custom scripts or analytics. |
| `src/lib/make-custom-code.tsx` | **Removed** | Dead wrapper injecting empty custom scripts. |
| `src/lib/make-site-settings.ts` | **Removed** | Dead wrapper reading static fields from `.figma/make/site.json`. |
| `src/app/(frontend)/.figma/make/[asset]/route.ts` | **Removed** | Served `.figma/make/favicon.png` and `social-image.png`, neither of which exists (`public/favicon.svg` is used). |
| `.figma-custom-code-fragment` & `.figma-bypass-link` in `styles.css` | **Removed** | Unused styles tied to the removed wrapper (`addBypassLinks: false`). |
| `package.json` `"name": "figma-make-app"` | **Renamed** | Renamed to `"madar-platform"`. |
| `monaco-editor` (`0.55.1`) | **Preserved** | Required peer of `@monaco-editor/react` under `@payloadcms/ui` (per `pnpm-workspace.yaml` CVE override for `dompurify: 3.5.0`). |
| `@payloadcms/figma` (`1.0.0-beta.6`) | **Preserved** | Provides `buildFigmaConfig` (database/storage/admin wiring), `figmaNextImageLoader`, and Payload Admin `importMap.js` components. Removing it without replacing the DB/auth adapter would break the app. |
| `src/payload-types.ts` (`figmaHandle`, `figmaImageUrl`) | **Preserved** | Generated Payload schema fields from `@payloadcms/figma`. |
| `.figma/` directory | **Preserved (reference)** | Left untouched in repo root because Payload/Make scripts may reference `.figma/make/payload.json` or deployment metadata until migrated off `@payloadcms/figma`. |

## 3. Dependencies Removed or Replaced
- **Removed:** `html-react-parser` (`^5.2.10`) from `package.json`.
- **Lockfile synced:** `pnpm-lock.yaml` regenerated via `pnpm install` (`pnpm v10.34.11`, `+563` packages, exit code `0`).

## 4. Files Reorganized / Added / Updated
- **Removed (in `madar-source-clean` only):**
  - `src/lib/make-custom-code.tsx`
  - `src/lib/make-site-settings.ts`
  - `src/app/(frontend)/.figma/make/[asset]/route.ts`
- **Updated:**
  - `package.json` (name, `HOST` fallback in `dev`, removed `html-react-parser`)
  - `next.config.ts` (`NEXT_PUBLIC_SITE_URL` preferred over `FIGMA_PUBLIC_URL` fallback)
  - `src/app/(frontend)/layout.tsx` (clean static metadata, identical rendered DOM)
  - `src/app/(frontend)/styles.css` (removed dead Figma wrapper classes; `madar-theme.css` untouched)
  - `src/app/(payload)/admin/logout/route.ts` (`NEXT_PUBLIC_SITE_URL` preferred over `FIGMA_PUBLIC_URL`)
  - `src/components/MadarCommunications.tsx` (fixed 3 pre-existing TypeScript `TS2556` tuple-spread errors; zero runtime/visual change)
  - `pnpm-lock.yaml` (updated via `pnpm install`)
- **Added:**
  - `.env.example` (documented environment variables, zero secrets)
  - `README.md`
  - `CLEANUP_REPORT.md`

## 5. Code Quality Improvements
- Eliminated unused runtime HTML parser and wrapper modules from root layout rendering.
- Made site origin resolution environment-agnostic (`NEXT_PUBLIC_SITE_URL` with `FIGMA_PUBLIC_URL` fallback).
- Preserved all existing API contracts, Payload collections, roles, tenancy checks, and business logic untouched.

## 6. Existing Functionality & Visual Identity Preserved
- **Zero edits** to `src/app/(frontend)/madar-theme.css`, `src/components/*`, `src/collections/*`, `src/lib/app-auth.ts`, `src/lib/madar-tenancy.ts`, `src/lib/madar-roles.ts`, or `public/*`.
- **Light Mode & Midnight Navy Dark Mode:** Preserved identically.
- **Arabic RTL & English LTR:** Preserved identically.
- **`public/madar-orbit.webp` SHA256 (verified identical to original ZIP):**
  `F7C847CB061BBC647810A53B729B49E15449FFDD2193A2F48FA0B227EE2C97C1`

## 7. Visual Regression Results
- **Automated screenshot diff:** Not run (dependencies not installed in this environment; no live dev server started).
- **Static DOM equivalence:** Confirmed `src/app/(frontend)/layout.tsx` emits the exact same HTML structure (`<html lang="ar"><body className="min-h-screen bg-white text-zinc-950 antialiased"><div id="root" tabIndex={-1}>{children}</div></body></html>`), metadata title, description, robots directive, and `/favicon.svg` icon as before.

## 8. Build and Test Results
- **Dependency install (`pnpm install`):** **Passed** (exit code `0`, `563` packages installed, `pnpm-lock.yaml` updated, `html-react-parser` removed).
- **TypeScript check (`pnpm exec tsc --noEmit`):**
  - Initial run caught 3 pre-existing `TS2556` errors in `src/components/MadarCommunications.tsx` (lines 28, 47, 59 — spreading union-of-tuples `label`).
  - After minimal type-safe fix (`t(label[0], label[1])`), re-run **passed with exit code `0` (`0` errors)**.
- **Production build (`pnpm exec payload build`):** **Blocked by Figma Make dependency** — exited `1` with:
  `FigmaEnvironmentError: Environment ID could not be resolved. Set FIGMA_EID or initialize the project.` at `buildFigmaConfig` (`src/payload.config.ts:17`).
- **Reference integrity check (no dangling imports to removed files):** Passed.
- **JSON validity check (`package.json`, `tsconfig.json`):** Passed.
- **`public/madar-orbit.webp` SHA256 check:** Passed (bit-for-bit identical).
- **Automated backend/security tests:** Not run (require running Payload runtime / DB adapter).

## 9. Remaining Figma Make Dependencies
1. `@payloadcms/figma` (`1.0.0-beta.6`) in `package.json`, `src/payload.config.ts`, `figma-image-loader.ts`, and `src/app/(payload)/admin/importMap.js`.
2. `FIGMA_PUBLIC_URL` fallback checks in `next.config.ts`, `src/lib/app-auth.ts`, and `src/app/(payload)/admin/logout/route.ts`.
3. `figmaHandle` / `figmaImageUrl` generated fields in `src/payload-types.ts`.
4. `.figma/` metadata/scripts directory.

## 10. Required Environment Variables
See `.env.example`:
- `NEXT_PUBLIC_SITE_URL` (public site URL, defaults to `http://localhost:3000`)
- `PORT`, `HOST` (optional dev server binding)
- `APP_OPENAI_API_KEY` (optional, used by `/workspace/assist`)
- Legacy while on `@payloadcms/figma`: `FIGMA_PUBLIC_URL`, `FIGMA_CONTENT_API_CONTENT_SYSTEM_ID`, `FIGMA_CONTENT_API_URL`, `FIGMA_OAUTH_CLIENT_ID`

## 11. Remaining Technical Limitations & Next Stage
- Full independence from Figma Make requires a dedicated **backend-independence phase** to replace `buildFigmaConfig` with standard Payload `buildConfig` + a standalone database adapter (`@payloadcms/db-postgres` or `@payloadcms/db-sqlite`), standard Next.js image config, and regenerated `importMap.js` / `payload-types.ts`.
- Run `pnpm install` locally to update `pnpm-lock.yaml`, then run `pnpm exec tsc --noEmit` and `pnpm build`.

## 12. Git Checkpoints
- **Repository:** `https://github.com/zatoor/madar-platform`
- **Previous static site backup:** `backup/f36a6506` (`223233ee8c20112242b1f4f970e23347a70415fe`)
- **Published v2 static site (GitHub Pages):** `main` (`e389ee5620605e39f914e5f84f66a71d3fab09a5`)
- **Cleaned complete source code:** `source/clean` (pushed from `madar-source-clean`)
