# MADAR Phase 4 — frontend integration

## Routes and tenancy

- `/` and `/login` are static login entry points. `/workspace` is the private workspace launcher. Existing `/workspace?scope=<slug>/<role>` links resolve to the dedicated `/institutions/<slug>?role=<role>` frontend route.
- `/institutions/<slug>` is request-time. A signed-out visitor sees only the requested slug they provided, not a canonical institution name, logo, membership or workflow. The password form posts the same credentials to `POST /session` and returns the browser to the requested route. Once signed in, the page uses existing backend `scopes()` / `chooseScope()` results and denies missing or foreign scopes before requesting workflow data. The slug is not authority.
- The switcher lists only contexts confirmed by the existing backend and navigates by document URL. The workspace mounts with a key that includes the account and scope, so local tabs, drafts, search, and previous records do not carry across institutions. `?view=` provides browser history and direct links to presentation views already available for the role. Those UI links are not authorization rules.
- `/platform` is request-time, using the existing `operator()` check and access-checked institution read. It never fetches institutional ideas, challenges, employee rosters, or evaluator notes. It is not Payload `/admin`.
- The old `/demo` and `/preview/<role>` remain directly addressable as legacy test surfaces, with no live navigation links to them.

## Connected capabilities

| Experience | Existing contract used |
| --- | --- |
| Institution identity and settings | Access-checked `institutions` and `media` reads, and the existing scoped configuration read. Logos use Payload media URLs and an initial fallback. Configured color accents are decorative; text uses contrast-safe MADAR tokens. Settings are read-only. |
| Institution administrator | Scoped department, membership, grant and assignment reads, identity record histories, and the existing lifecycle actions in `/workspace/change`. Workspace metrics and reports derive from the returned rows. |
| Department manager | Authorized department names, department-scoped challenges and ideas, the existing eligible evaluator list and workflow actions. The manager does not get a roster that the service does not return. |
| Employee | Available challenges, personal submissions, feedback returned by Payload, approved initiatives and recorded reward status. |
| Evaluator | Assigned idea queue, existing scoring inputs and submitted evaluation history. |
| HR | Authorized directory and completed eligible ideas, existing reward review, and reports derived from the returned rows. HR pages do not render private idea descriptions, recommendations, or decision rationale. |
| Platform operator | Institution directory and status, pending institution onboarding list, and totals from existing institution reads. Status breakdowns describe the displayed slice. |
| All live workspaces | Existing `/session`, `/workspace/change`, and opt-in-gated `/workspace/assist` contracts. No API, backend, schema or SQL change. Light/dark/system appearance is a frontend display preference, not a persisted institution edit. |

## Unconnected frontend boundaries

- **Public branding:** the existing contract does not expose institutional branding to anonymous visitors. A separate reviewed public branding projection would be needed to display verified names/logos before sign-in.
- **Invitations:** local draft review only. An authorized invite list with pending/accepted/expired/revoked status, send/revoke operations, a verified delivery and redemption path, and structured errors are needed. No successful send, acceptance, or activation is displayed.
- **Provisioning and settings:** no new account or initial membership/assignment granting action, branding/logo upload or save action, account profile edit, SSO activation, or recovery. Existing lifecycle actions cover only the transitions the backend already permits.
- **Reporting and operations:** no dedicated department roster, independent project registry, notifications feed, participation denominator, points ledger, platform account/onboarding mutation interface, or platform configuration/activity contract is connected. Projects show approved initiatives, not independent project records. Metrics are based on up to 100 displayed rows per source, not full participation statistics.
- The shared shell, entry, role navigation, and core workflow controls offer Arabic RTL and English LTR. Existing record content is not translated automatically; the pre-existing AI assistant interface retains Arabic copy.

## Frontend files

- Routes: `src/app/(frontend)/page.tsx`, `workspace/page.tsx`, `institutions/[institution]/{page,loading,error}.tsx`, `platform/{page,error}.tsx`.
- Presentation and adapters: `src/components/MadarSignIn.tsx`, `MadarWorkspace.tsx`, `MadarWorkspaceSurface.tsx`, `MadarInstitutionUI.tsx`, `MadarInstitutionPages.tsx`, `MadarPlatformWorkspace.tsx`, `madar-workspace-model.ts`.
- Theme: `src/app/(frontend)/madar-theme.css`.
- Isolated rendering tests: `node --test tests/workspace-ui.mjs`. The two clearly labeled fixtures never reach application routes or Payload. These tests validate frontend presentation, not backend security.
