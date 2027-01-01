# مَدار · منصة إدارة الابتكار (MADAR Platform)

An Arabic-first institutional innovation management platform built with **Next.js 16**, **React 19**, **Tailwind CSS 4**, **TypeScript 6**, and **Payload CMS 4**.

## Quick Start
```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

## Scripts
- `pnpm dev` — Start development server
- `pnpm build` — Build Payload + Next.js production bundle
- `pnpm start` — Start production server
- `pnpm format` — Format code with `oxfmt`
- `pnpm generate:importmap` — Regenerate Payload admin import map
- `pnpm generate:types` — Regenerate `src/payload-types.ts`

## Cleanup & Independence Report
See [`CLEANUP_REPORT.md`](./CLEANUP_REPORT.md) for full details of what was cleaned, what Figma Make dependencies remain (and why `@payloadcms/figma` must be kept until a standalone DB/auth adapter replaces it), and verification results.

## Product & Phase Docs
- `MADAR-PRODUCT.md`
- `MADAR-AUTH.md`
- `MADAR-TENANCY.md`
- `MADAR-WORKSPACES.md`
- `MADAR-PHASE-5.md` … `MADAR-PHASE-10.md`
