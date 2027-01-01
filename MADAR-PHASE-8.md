# Phase 8 — Outcomes, ROI and impact analytics

## Live workspace

Phase 8 adds read-only analytics to the existing institutional workspace, not a new route, new access policy, or second reporting dataset. Both management roles can open the executive reporting center (`?view=reports`), financial ledger (`?view=finance`), and department comparison (`?view=department-performance`). Employee history (`?view=history`) shows personal submission and decision status, permitted reward history, and links back to the existing idea detail. HR sees scoped directory/completion/reward counts and the existing reward review and approved history, without descriptions, private recommendations, reasons, or author associations. Evaluator, platform operator and CMS Admin access are unchanged.

The reused Payload workspace reads already enforce authenticated institutional and role scope. Management groups records by the owning department ID only when its label exists in the authorized department list. Unresolved/independent records are shown separately. Filters run locally on up to 100 returned rows per source, not against a complete report. Date filters use inclusive UTC **submission** dates; activity charts use saved submission/decision event months. The active challenge snapshot follows the department/challenge filters only. Per-department charts are comparisons of returned records, not a performance ranking or a measure of who participated.

## Financial definitions

- **Actual cost and savings** remain JOD and come from completed approved ideas. Card totals sum each recorded field separately and show which fields are missing. A real zero is displayed as zero; missing values are unavailable.
- **Net benefit** is savings minus cost only when both actual amounts exist. Its total uses only paired records, so it need not equal the difference of the headline cost and savings totals.
- **Actual ROI** is `(savings − cost) ÷ cost × 100` for a completed initiative with both amounts and positive cost. Aggregate ROI is weighted by actual costs: compute from the sum of the eligible costs and savings, not from an average of percentages. The eligible input sums and record coverage are displayed beside it. Zero-cost records may contribute to net benefit, never to ROI.
- Live completion dates, dated transactions, and expected savings are unavailable; submission, decision, and reward dates are not used as finance dates. Preview-only completion dates demonstrate what a dated outcomes chart would look like.

## Contracts and remaining gaps

No new APIs or production mutations. Phase 7's `POST /workspace/change` action `complete` still sends the authorized `scope`, idea `id`, and actual `cost` and `savings`, then refreshes after `{ok:true}`. HR uses the same endpoint with `action: "reward"`, `scope`, and idea `id`. Eligibility and authorization stay on the server; the view only surfaces completed ideas with positive recorded net benefit for review and preserves recorded approvals. A reward approval is not a payout; values, balances, points, payment processing and separate recognition types are not connected.

There is no authorized institutional/department author linkage, reporting participation denominator, full historical reporting endpoint, or report export service. Live employee history uses the already restricted personal idea list. Browser printing remains available in Reports; there is no generated PDF download or Excel export.

## Isolated preview

Both sample institutions have different departments, simulated contributors, and actual-reporting examples with gains, losses, missing fields, zero cost, pending delivery, and recorded recognition. Cedar includes the JOD 1,000 cost / JOD 1,500 savings example (net JOD 500; ROI 50%). HR can confirm a sample approval in memory and find it in sample approval history; switching scope or reloading resets it. Sample interactions send no requests to `/workspace/change`. Phase 7 sample project boards and the original bilingual sign-in demo links and artwork are preserved.
