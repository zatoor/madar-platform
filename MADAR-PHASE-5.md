# Phase 5 — challenges and ideas

The institution workspace keeps its Phase 4 URL and server-authorized scope. The Challenges view now provides search, status counts and filtering for managers, a detail view, and launch/close controls. Employees browse open challenges and can carry a challenge selection into the idea form or submit independently. Evaluators and HR keep their Phase 4 navigation and do not gain challenge access.

| Workflow | Existing `/workspace/change` JSON fields (plus `scope`) |
| --- | --- |
| Launch, institution administrator or assigned department manager | `action: "challenge"`, `title`, `objective`, `owningDepartment` (blank for institution-level ownership by an institution administrator), `deadline` (`YYYY-MM-DD`, end of UTC day), `budget` (decimal string, JOD) |
| Close, management | `action: "close-challenge"`, `id` |
| Submit, employee | `action: "idea"`, `title`, `description`, `challenge` (blank for an independent idea) |

The existing response contract is `{ok: true}` on success and `{error: string}` on rejection. Live forms confirm before sending and refresh the server view after success. Search and counts work on the existing scoped result set (up to 100 records per collection), not a new reporting API. The idea form saves one description; guidance for the problem, solution, benefits, resources, and implementation difficulty does not add structured fields. Editing, reopening, deleting, drafts, scheduled launch, and attachments are not exposed.

Open `/workspace/preview` directly to use the isolated sample workspace. It offers two invented institutions and five institution-scoped roles. The sixth application role remains exclusive to the separate platform console. Sample switching discards form state, and Preview confirmation neither writes sample records nor invokes production APIs. Legacy `/preview/{role}` URLs use the same isolated presentation; there is no Preview or demo link in the live navigation.

The login artwork is the existing `public/madar-orbit.webp`, referenced by the pre-Phase-4 sign-in and restored historically in `ea4f64d`. Its original 960 × 1280 bytes were recovered from Git LFS. The login layout is unchanged structurally.
