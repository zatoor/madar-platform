# Phase 7 — Project management and implementation

## Live institutional workspace

`/institutions/{institution-slug}?view=impact` displays approved **ideas**, not distinct project records. Both management roles can search by idea or linked challenge title, filter by available department label and recorded completion, read initiative details and saved idea dates, and review actual JOD outcomes. Employees can follow their own approved ideas without write controls. Counts use the same filtered dataset as the cards; recorded financial totals use only completed rows with both amounts. The dataset is the existing scoped read (up to 100 ideas), not a full institution report. An optional `record` parameter opens a record only if it appears in the authorized approved list. The management reports view adds a read-only delivery summary; HR's existing completion and rewards reporting and the evaluator workflow are unchanged.

Management can record actual costs and savings using the **existing** `POST /workspace/change` action `complete`, with the scoped idea ID and the `cost` and `savings` fields. The existing server validates role, scope, approval, completion state and amounts. The workspace waits for `{ok:true}` and refreshes after confirmation. An approved idea with no completion flag is not necessarily underway. A completion date is not returned, and no project schedule is inferred from challenge deadlines or idea dates.

No live project register, conversion, project ownership/team assignments, tasks, milestones, risk feed, delivery dates or project-level reports are backed by the current collections or endpoint. There are no production simulation controls for them.

## Isolated preview

Open `/workspace/preview` from either language's existing demo link. The two sample institutions each include a completed project, a project needing attention, and an approved idea eligible for the sample conversion. Managers can convert that idea once, add and assign sample tasks, and move tasks on the keyboard-accessible board. The board, milestone indicators, overdue and blocked signals, and summary update from the same in-memory state. Employees can move sample delivery-lead tasks only, HR can see a completed-project summary, and evaluators keep their evaluation workflow. Project edits survive navigation inside the same sample workspace but reset on institution/role switch or reload. No fetch, browser storage or Payload mutation is involved in sample project actions.

Platform operator and Payload Admin remain separate. No changes to routing, sign-in artwork, auth, tenant resolution, APIs, schemas, migrations, or production data were made.
