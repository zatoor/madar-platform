# Phase 6 — evaluation and institutional decisions

The evaluation dashboard, decision review, and employee tracking are views of the existing institutional workspace. Detail URLs use `?view=…&record=…`; the record parameter selects only from rows already returned for the authorized workspace and cannot widen its scope. Searching, date and status filters, department/challenge filters, sorting, and pagination operate on the loaded result set (up to 100). Missing relationship labels are not fetched outside the current role's existing reads.

## Existing API

All writes use the existing `POST /workspace/change` contract with the authorized workspace `scope`, idea `id`, and the fields below. The UI waits for `{ok:true}` before announcing success, then refreshes the workspace. The API still validates permissions, eligible relationships and workflow transitions.

| Action | Inputs | Roles |
| --- | --- | --- |
| `assign-evaluator` | `evaluator` | Department manager and institution administrator |
| `evaluate` | `score` (integer 0–100 serialized as a string), `recommendation` (nonblank, at most 1500 characters) | Assigned evaluator |
| `decide` | `decision` (`approved` or `declined`), `rationale` (nonblank, at most 1500 characters) | Department manager and institution administrator, after evaluation |

Approval is an idea workflow decision, not creation of a separate project record. The existing projects view remains a view of approved initiatives. The proposal is shown as one saved description, not reconstructed structured fields.

## Privacy and unsupported workflows

The frontend workspace projection does not send submitter identity to evaluators, management outcomes and reasons to evaluators, recommendations to employees, or descriptions and evaluation notes to HR. Employees see their own permitted score and recorded decision reason. Management can see assigned evaluator names only when present in the authorized evaluator list. The platform console and CMS Admin are unchanged. These are frontend data-minimization measures, not changes to backend access control.

Live evaluation has no saved in-progress or improvement stage, draft, multi-evaluator workflow, independent private comment field, per-criterion scoring, configurable weights, official RICE/ICE results, or server-side pagination control in this workspace. Assignment and scoring are used to describe confirmed progress; the criteria guide is qualitative beyond the combined score. Challenge labels can be unavailable, including for an employee's closed linked challenge. Evaluator access to challenge titles is not expanded.

## Demo and sign-in

The bilingual **Enter Demo Account** link goes to `/workspace/preview`, not `/demo`. Preview starts in a sample institution administrator workspace, with sample institutions, five institution roles, and shared workspace views. In-progress, completed, awaiting decision, accepted, rejected and improvement-request examples are fixtures; the RICE/ICE comparison is illustrative and computes no official score. Preview confirmations do not call production APIs or change records. The original `madar-orbit.webp` is unchanged; its desktop column is full bleed, the image retains its aspect ratio, and the artwork is omitted on compact layouts to prioritize sign-in.
