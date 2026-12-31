# Contributing

## Choose a task

| Interest | Start here |
| --- | --- |
| First contribution | [Unassigned good first issues](https://github.com/Afnan-0206/clarify-by-examples/issues?q=is%3Aissue%20is%3Aopen%20no%3Aassignee%20label%3A%22good%20first%20issue%22) |
| Playground and accessibility | [Offline UI](docs/index.html) and [browser checks](tools/repository.test.mjs) |
| Regression tests | [Saved example](skills/clarify-by-example/examples/export.json) and [runner tests](tools/decision.test.mjs) |
| Feedback without code | [Share a first try](https://github.com/Afnan-0206/clarify-by-examples/issues/new?template=first_try.md) |

Check for an active volunteer or an existing pull request. Leave a short comment describing your plan. Fork the repository, clone your fork and create a branch with `git switch -c fix/short-name`.

## Submit a pull request

Follow the issue's verification steps. Push your branch to your fork and open a PR against `Afnan-0206/clarify-by-examples:main`. Put `Closes #123` on its own line with the actual issue number. Keep the Example and Verification headings and fill them in. Include text results even when attaching screenshots.

Contributor checks validate the structure of labeled tasks and look for evidence sections on linked PRs. They do not judge correctness. The separate Checks workflow runs project tests. Maintainers review scope and evidence before merging.

For example, a CSV fix could include the following evidence. Replace the sample with your actual observations.

```markdown
## Example
Page two shows IDs 11–20. The file should contain IDs 1–32 once each.

## Verification
The old export included only 10 IDs. After the fix the test found all 32,
excluded ID 33 and passed on both pages. Browser download remains untested.
```

Start with an example. A useful report includes a short ticket, one input, two plausible outcomes and the evidence that resolves the choice. Synthetic values are fine. Leave credentials, personal records and confidential code out of submissions.

## Local workflow

Use Git and Node.js 22 or newer. There are no dependencies to install.

| Command | Purpose |
| --- | --- |
| `npm run demo` | Watch one example expose a wrong implementation |
| `npm run regression` | Check the eight export and contact cases |
| `npm test` | Test packaging assumptions, comparison logic, trial tools and saved release examples |
| `npm run validate` | Check each synthetic project against the reference and two defective versions |
| `npm run score` | Replay the saved pilot and summarize the results |
| `npm run check` | Run the full test, validation and scoring sequence |
| `npm run bundle` | Create skill and playground ZIPs in `dist/` from the committed contents of HEAD |

The playground keyboard checks are opt-in. By default, `npm test` skips them
and needs no dependencies, even on CI runners that already set `CHROME_BIN`.
To run them, install the driver with `npm install --no-save --package-lock=false playwright-core`,
set `CLARIFY_PLAYGROUND_CHROME_BIN` to your Chrome or Chromium executable, and
run `npm test`. For example, on a Linux runner that supplies `CHROME_BIN`,
use `CLARIFY_PLAYGROUND_CHROME_BIN="$CHROME_BIN" npm test` after installing
the driver. The checks open the local HTML file offline at 360 px and 1280 px.

## Where to make changes

- Keep the main workflow in [SKILL.md](skills/clarify-by-example/SKILL.md) concise. Put optional depth in the relevant reference or example.
- Add tests for both when the assistant should ask and when repository evidence should settle the question. Include a case where the obvious implementation fails.
- Keep the recorded pilot immutable. For new tickets, start with a separate fixture and a fresh evaluation group. Follow the [protocol](evaluations/protocol.md) to avoid disclosing answers.
- Keep optional tools offline and ensure the core skill remains usable without Node.js.

GitHub runs the checks on Linux and Windows. For interface changes include keyboard steps and a small-screen check. For documentation changes preview the Markdown and run `node --test tools/repository.test.mjs`.

## Reporting sensitive issues

Do not post sensitive details in issues. Contact the repository owner privately with a minimal reproduction. Review any unfamiliar JavaScript before running it. The evaluation tools execute local code.
