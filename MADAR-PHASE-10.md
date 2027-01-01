# Phase 10 — Notifications and institutional communication

## Live workspace

The bell and Notifications view use existing workspace navigation. The list is a **read-only activity summary**, not a delivered or complete inbox. `workspaceActivity` accepts the already-authorized workspace projection; it does not fetch or join other scopes. Feed rows contain a category, a localized event label, an optional title and timestamp, and an existing destination. No recommendations, descriptions, decision rationales, identities, or contact details are copied into notification rows. The data window remains the existing workspace window (up to 100 records per query). No unread indicator or live read actions are shown.

| Category | Supported live signals |
| --- | --- |
| Ideas | Submitted timestamps and recorded approval or decline for an employee’s own ideas or a manager’s existing scope. |
| Challenges | Current manual closure where returned to management; upcoming deadlines within seven days for open, authorized challenges. A deadline is labeled as due time, never as an event delivery time. |
| Evaluations | Current assignments in scoped data and recorded evaluation completions. An assignment without an event timestamp is shown undated. |
| Projects | Scoped approvals ready for delivery and recorded completion status; no live tasks or milestones. |
| Recognition | Existing HR eligibility and approved recognition records; employees see approvals for their own returned records. |
| Administration | Recent membership and department-assignment status history from the existing administrator-only projection, without staff names. |

Record navigation uses the current workspace’s existing `view` and `record` query parameters, the role view allowlist, and the already scoped destination components. Idea, evaluation, challenge, and delivery details open where supported. Recognition opens its existing role-specific list and administration opens the existing membership view. A URL does not grant access. No authorization or tenant code changed. The Platform Operator sees a platform-only availability notice and link to administrative activity; the separate CMS Admin is unchanged.

## Missing integrations

There is no recipient-scoped feed or read-receipt contract, no personal notification preferences or delivery service, no authorized announcement read/write/publish contract, and no conversation, participant, message, or send contract. The configuration schema’s existing institution-level `notifications.emailEnabled` flag does not establish personal settings or email delivery. Challenge launch events and unrelated challenge activity, evaluation due dates, assigned live tasks, milestone events, and other unsupported event types are not inferred. The live sections expose availability states, not mock success.

`FeedState` separates ready, loading, and failure presentation for a future feed. Preferences are informational in live workspaces. Live communication shows announcement availability and manager-only management availability; the message layout has an empty conversation list and disabled composer. A future backend would provide authorized feed records, receipts, preferences, announcement audiences and CRUD, and conversation participants and messages, with permission checks on each operation.

## Preview

Both sample institutions reuse their existing role projection and have sample read/unread states, category filtering, personal preference controls, deadline and delivery-task examples, and announcement examples. Preview administrators can publish to the institution or a selected department; preview department managers are limited to their sample department. Newly created sample announcements can be opened, edited, or removed in that workspace. Sample state stays in React memory on the keyed workspace and resets on reload or institution/role change. No settings or publications carry across users or roles, and no server request is made by these interactions.
