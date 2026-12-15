# Contributing

Start with an example. A useful report includes a short ticket, one input, two plausible outcomes and the evidence that resolves the choice. Synthetic values are fine. Leave credentials, personal records and confidential code out of submissions.

## Local workflow

Use Git and Node.js 22 or newer. There are no dependencies to install.

| Command | Purpose |
| --- | --- |
| `npm run demo` | Watch one example expose a wrong implementation |
| `npm test` | Test packaging assumptions, comparison logic, trial tools and saved release examples |
| `npm run validate` | Check each synthetic project against the reference and two defective versions |
| `npm run score` | Replay the saved pilot and summarize the results |
| `npm run check` | Run the full test, validation and scoring sequence |
| `npm run bundle` | Create a skill-only ZIP in `dist/` from the committed contents of HEAD |

## Where to make changes

- Keep the main workflow in [SKILL.md](skills/clarify-by-example/SKILL.md) concise. Put optional depth in the relevant reference or example.
- Add tests for both when the assistant should ask and when repository evidence should settle the question. Include a case where the obvious implementation fails.
- Keep the recorded pilot immutable. For new tickets, start with a separate fixture and a fresh evaluation group. Follow the [protocol](evaluations/protocol.md) to avoid disclosing answers.
- Keep optional tools offline and ensure the core skill remains usable without Node.js.

Use a branch and open a pull request with the input, expected behavior, actual evidence and any remaining gaps. GitHub runs the checks on Linux and Windows.

## Reporting sensitive issues

Do not post sensitive details in issues. Contact the repository owner privately with a minimal reproduction. Review any unfamiliar JavaScript before running it. The evaluation tools execute local code.
