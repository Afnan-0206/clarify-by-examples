# From vague ticket to a regression test

This is a short, practical walkthrough. You can try the method in the [offline playground](index.html), or use the installed skill with your coding assistant.

## 1. Start with the user-visible outcome

Ticket: "CSV export misses some orders on page two."

Before editing anything, ask the assistant:

```text
Use clarify-by-example in quick mode to inspect this CSV export ticket.
Read the relevant code, tests and documented requirements first.
If the export scope is still unclear, ask one question with concrete row IDs.
Do not edit files until the behavior is decided.
```

The key question is not *why does export fail?* but *which rows should be in the file?* For example, when 32 orders match the filter and only 10 are displayed, should export contain 10 or 32?

## 2. Confirm a rule, not just an example

Suppose the answer is "all 32 matching orders, regardless of the current page."

Use the same input in a test, but add a nearby control: a non-matching row must stay out. Verify exact IDs, not just the number of rows. A file containing 32 rows with one duplicate and one missing order must fail.

| Setup | Action | Expected result |
| --- | --- | --- |
| Orders 1–32 match; order 33 does not; page 1 visible | Export CSV | IDs 1–32 exactly once, no 33 |
| Same filter; page 2 visible | Export CSV | Identical set of IDs 1–32 |
| Filter matches no orders | Export CSV | No data rows; preserve the project's documented empty-export behavior |

The third row is a proposed edge case, **not** a confirmed requirement until you check the project.

## 3. Keep the regression executable

Ask your assistant to implement the confirmed rule and use your project's existing test framework. A meaningful regression test must call the real export behavior, not merely compare two hard-coded lists. Where safe, show that the test fails against the old implementation and passes with the fix.

Optional: store the decision in `docs/clarify/orders-export.json` following the [decision format](../skills/clarify-by-example/references/decisions.md). Run:

```sh
npm run decisions -- docs/clarify
```

This checks the saved JSON format and duplicate IDs; it does **not** execute your application's export tests.

## 4. Report evidence precisely

Summarize the confirmed rule, changed file(s), test command, observed outcome and any remaining gap. Don't claim the browser download, production database or another API caller was verified unless you actually checked it.

For changes to this repository itself, run `npm run check` and follow the [contribution guide](../CONTRIBUTING.md).

## Common mistakes

- Asking the user when the answer is already documented in an applicable contract.
- Treating the current implementation as the requirement when it may contain the bug.
- Asserting only the row count instead of the exact IDs.
- Turning an unconfirmed edge case into a new product rule.
- Saying a test passed when you have only drafted it.

[Try a ticket](index.html) · [Install the skill](install.md) · [Connect real tests](connect.md)
