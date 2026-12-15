# Behavioral verification and test quality

## Begin with independent expectations

Recover each applicable decision from the original request, instructions or active contract. For a review, do this independently of the changed implementation and its new tests. Map each consequential requirement to a distinguishing example, affected code path, observable check and evidence. Preserve unresolved items explicitly.

Use the nearest boundary the requester cares about. Inspect both the response and actual state for writes, rendered output for UI work, and the outgoing payload or received effect for integrations. Avoid computing the expected value with the helper under test. Read-only review may use safe existing checks and isolated probes. Leave the source unchanged unless edits were requested.

## Make a weak test fail for the right reason

1. Pick the most plausible wrong rule. Choose a case where it disagrees with the confirmed outcome. Check exact IDs, counts, amounts or effects as appropriate. A 200 response, nonempty result or unchanged snapshot may still be wrong.
2. Add a nearby control, especially for a second consumer of the same rule. Confirm it is expected to keep working. Guard against silently skipped tests, empty datasets and mocks that return the expected value without exercising the changed path.
3. When implementing, run the focused check against the original behavior where feasible. An expected assertion failure demonstrates sensitivity to that defect. If the test already passes, inspect discovery, fixtures and call path. The behavior may already be correct.
4. If a weak check might still pass, try a small alternative in an isolated fixture or a temporary copy. For example, interchange the first two rows or substitute a page-only result with the same length. Never mutate the user's working files just to test the test. A reasoned counterexample is useful, but label it inferred until executed.
5. Run the scoped fix, relevant regressions and any required integration checks. Confirm that the intended test actually ran. A broken environment, import failure, timeout or skipped suite cannot show that a test distinguishes the rule. Avoid changing expected values solely to turn a run green.

## Report at the right level

Use one sentence for one straightforward result. For multiple criteria, a compact table helps. The following is illustrative.

| Agreed behavior | Path | Evidence | Result |
| --- | --- | --- | --- |
| Export exactly 32 matching IDs | CSV builder | Fixture returns only 10 on page two | Mismatch |
| Retain filter selection | Picker state | Targeted state test passed | Verified at unit level |
| Display downloaded CSV | Browser | Browser unavailable | Blocked |

- **Verified** — the relevant check ran on the target version and the observed result matches. Give the command or action and scope.
- **Mismatch** — report the triggering input, expected result and observed difference. For static findings, explicitly label the predicted failure as inferred.
- **Blocked** — name the prerequisite or execution error and the affected check.
- **Unverified** — identify skipped, proposed, stale or indirectly inferred checks and the smallest remaining test.

For review, lead with actionable defects ordered by impact and cite the smallest relevant file location. For audit, prioritize missing evidence over speculative concerns. If no defects are found, state the checked scope and remaining gaps. Do not infer readiness from a test count. Avoid totals unless each count can be traced to distinct criteria or actual test output.
