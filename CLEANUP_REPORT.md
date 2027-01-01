# MADAR — Complete Standalone Independence & Cleanup Report

> **Result:** **100% independent from Figma Make.** All Figma packages, adapters, loaders, and `.figma/` metadata have been removed. `tsc --noEmit` and `payload build` (Next.js `16.4.6` Turbopack) **both pass with exit code `0`** — zero visual edits, zero changes to `madar-theme.css` or `madar-orbit.webp`, zero changes to collections/auth/tenancy logic.

## 1. Original Architecture (Backed Up)
- Original ZIP (`code_(1).zip`) preserved untouched in `madar-source-original`.
- Previous static snapshot preserved on branch `backup/f36a6506`.
- Intermediate cleanup (with `@payloadcms/figma` still present) preserved on branch `source/clean` (`f22f5e509b3bfaa457bb0d624cdcc3b208dc2145`).

## 2. Figma Make Dependencies & Files Removed
- **Removed npm packages:**
  - `@payloadcms/figma` (`1.0.0-beta.6`)
  - `html-react-parser` (`^5.2.10`)
- **Removed files/directories:**
  - `figma-image-loader.ts`
  - `.figma/` directory (metadata/deploy scripts)
  - `src/lib/make-custom-code.tsx`
  - `src/lib/make-site-settings.ts`
  - `src/app/(frontend)/.figma/make/[asset]/route.ts`
- **Removed dead CSS:** `.figma-custom-code-fragment` & `.figma-bypass-link` from `src/app/(frontend)/styles.css`.
- **Preserved required packages:**
  - `monaco-editor` (`0.55.1`) — required peer of `@payloadcms/ui` (with `dompurify` CVE override in `pnpm-workspace.yaml`).
  - All `@payloadcms/*`, `next`, `react`, `react-dom`, `graphql`, Tailwind CSS, TypeScript packages.

## 3. Standalone Backend Configuration
- **`src/payload.config.ts`:** Replaced `buildFigmaConfig` with standard Payload `buildConfig`:
  - `db: postgresAdapter({ idType: 'uuid', pool: { connectionString: process.env.DATABASE_URL || '' } })` (`@payloadcms/db-postgres@4.0.0-beta.12`)
  - `idType: 'uuid'` preserves string IDs identically across all collections, API routes, components, and tests.
  - `editor: lexicalEditor()` (`@payloadcms/richtext-lexical`)
  - `secret: process.env.PAYLOAD_SECRET || ''`
  - All 13 collections, `mcpPlugin`, `i18n`, `localization`, and admin dashboard preserved unchanged.
- **`next.config.ts`:** Removed `figma-image-loader.ts` (uses `images: { unoptimized: true }`) and all `FIGMA_*` env entries.
- **`src/lib/app-auth.ts` & `src/app/(payload)/admin/logout/route.ts`:** Removed `FIGMA_PUBLIC_URL` references.
- **`package.json`:** Renamed to `"madar-platform"`, standard `dev` script (`HOST`/`PORT`).
- **Regenerated:** `src/app/(payload)/admin/importMap.js`, `src/payload-types.ts`, and `pnpm-lock.yaml`.
- **Fixed:** 3 pre-existing `TS2556` tuple-spread errors in `src/components/MadarCommunications.tsx` (zero runtime/visual change).

## 4. Visual Identity & Asset Preservation
- **`public/madar-orbit.webp`:** Bit-for-bit identical (SHA256 `F7C847CB061BBC647810A53B729B49E15449FFDD2193A2F48FA0B227EE2C97C1`).
- **`src/app/(frontend)/madar-theme.css`:** Zero edits (Light Mode + Midnight Navy Dark Mode + RTL/LTR preserved).
- **`src/components/*`:** Zero visual or layout edits.

## 5. Verification Results (Actually Run)
| Check | Command | Result |
|---|---|---|
| Dependency install & lockfile | `pnpm remove @payloadcms/figma && pnpm add @payloadcms/db-postgres@4.0.0-beta.12` | **PASSED (`exit 0`)** |
| Import map generation | `pnpm exec payload generate:importmap` | **PASSED (`exit 0`)** |
| Types generation (`uuid`) | `pnpm exec payload generate:types` | **PASSED (`exit 0`)** |
| TypeScript check | `pnpm exec tsc --noEmit` | **PASSED (`exit 0`, 0 errors)** |
| Production build | `pnpm exec payload build` (Next.js `16.4.6` Turbopack) | **PASSED (`exit 0`, 18/18 static/SSG pages + all dynamic routes compiled)** |
| Live DB / Auth runtime tests | Not run (requires running PostgreSQL instance) | Pending deployment DB setup |

## 6. Environment Variables (`.env.example`)
- `NEXT_PUBLIC_SITE_URL` — Public site URL (default `http://localhost:3000`)
- `DATABASE_URL` — PostgreSQL connection string
- `PAYLOAD_SECRET` — Strong random secret for Payload CMS
- `PORT` / `HOST` — Optional dev server binding
- `APP_OPENAI_API_KEY` — Optional, used by `/workspace/assist`

## 7. Next Step for Production Deployment
1. Provision a PostgreSQL database (Neon, Supabase, Railway, Replit Postgres, or Docker).
2. Set `DATABASE_URL`, `PAYLOAD_SECRET`, and `NEXT_PUBLIC_SITE_URL` in `.env.local` (or host env vars).
3. Run `pnpm install && pnpm build && pnpm start`.
