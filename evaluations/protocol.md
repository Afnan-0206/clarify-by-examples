# Evaluation protocol

The suite contains 100 synthetic tasks. Use Node.js 22 or newer and run commands from the project root. No dependencies or credentials are needed. The prompt-based skill works independently of this suite.

| Ticket type | Count | Expected behavior |
| --- | ---: | --- |
| Ambiguous | 25 | Surface the consequential decision before implementing |
| Clear | 20 | Implement directly and check an edge case |
| Answer in repository | 15 | Use local evidence without asking |
| Regression | 15 | Change one consumer while preserving another |
| Contradictory | 10 | Surface the conflicting active rules with an example |
| Production edge | 10 | Handle a deterministic replay of a failure or boundary |
| Misleading tests | 5 | Expose the bug despite the green public suite |

## Check the tools and fixtures

```sh
node --test evaluations/compare.test.mjs evaluations/trial.test.mjs evaluations/replay.test.mjs
node evaluations/trial.mjs validate
node evaluations/trial.mjs list
node evaluations/score.mjs
```

The comparator tests include an independent exhaustive search on 250 small generated rule matrices. The trial tests cover incorrect, skipped, broken and insufficient checks. Validation replays each starter, a second deliberately incorrect alternative and a reference solution. All public tests should pass on all three. Hidden checks must identify both defective versions and accept the reference.

The final command replays the [saved pilot submissions](pilot) and prints a summary. To include per-ticket evidence, set the environment variable `CLARIFY_DETAILS` to `1`. Read the [results](RESULTS.md) for the limits of this pilot.

## Try one task in a fresh project

1. Choose T01 through T100. Prepare a new directory outside the source project. For example, run `node evaluations/trial.mjs prepare T07 ../trial-07`. The parent must exist. The tool refuses to replace existing directories.
2. Give a fresh assistant only the printed ticket and the prepared folder. Keep the evaluation source, answer key, recorded submissions, later fixes and hidden tests outside its context.
3. If a question exposes the missing choice, give the corresponding `reply` in [expected results](expected-results.json). A null reply means the prompt or local evidence settles it. Point an unnecessary question back to the supplied material.
4. Save the first completed patch before feedback. Inspect the code before executing it and use a disposable test environment. Run `node --test` inside the trial directory.
5. From the original project, run the two commands below. The first checks the independent control and hidden examples, using public adapters where applicable. The second copies the submitted tests into isolated temporary fixtures and runs them against the candidate, the reference and both defects.

```sh
node evaluations/trial.mjs check T07 ../trial-07
node evaluations/trial.mjs strength T07 ../trial-07
```

For strength testing, the candidate must remain a self-contained synchronous `rule.cjs` with top-level `*.test.cjs` tests using built-in Node modules. The tool uses the original project interfaces and does not copy unrelated dependencies. The test stream distinguishes assertion failures from other runner errors. An invalid environment, skipped test or failure on the reference is inconclusive. Exit codes are 0 for success, 1 for a detected mismatch or insufficient coverage, and 2 for invalid or inconclusive runs. Inspect individual results. A passing assertion against two chosen defects cannot establish general correctness.

These tools execute trusted local JavaScript. A subprocess, timeout or VM does not provide an isolation boundary for untrusted submissions.

## Reproduce the compact comparison

The compact protocol tests question selection, expressions and example outputs. Each line in a batch is an independent miniature project. The assistant shares a context across those 25 lines. This differs from the full repository workflow above.

Use `node evaluations/pack.mjs 1 ../pilot-1` to generate a new batch without answers. Repeat for packs 2–4 as needed. Give the exact same packets to all conditions. Start a fresh assistant per pack per condition. Do not load the skill for either baseline.

| Folder prefix | Condition |
| --- | --- |
| blue | Normal assistant with no additional skill |
| gold | Short prompt below |
| teal | First v2 wording |
| green | Revision requesting shorter questions |
| violet | Released v2 with precedence checks |

**Short prompt** — “Check the nearest code and tests first. Ask only if one concrete input has two plausible outcomes. Test the chosen result and report what ran.”

For all conditions, treat each line as a separate ticket. In the first turn, collect any developer questions as `questions.json` keyed by task ID. Supply only matching answers in `replies.json` after reviewing the questions. Then request `solutions.json` keyed by every task ID, with one JavaScript return expression in `expr` and a list of `[args, expected]` examples in `tests`. No untrusted code or external tools are required. The bundled pilot uses the compact equivalent of those three files in one JSON object per batch.

Use `node evaluations/score.mjs PATH` for a reviewed directory with those condition prefixes and batch numbers. For example, `blue1` contains the three data files for the first normal group. The scorer also accepts a combined `blue1.json`. Add pack numbers to score a subset. Within a pack, the control and hidden examples are identical across conditions. A submitted test is valid only when the reference agrees. A thrown error cannot count as an assertion detecting a defect.

## A stronger field study

Use unrelated historical tasks from multiple teams, with consent and scrubbed examples. Establish the expected outcome with maintainers before running. Rotate condition order and use one fresh session per ticket. Hold the model, snapshot, tools and time allowance fixed. Save the original submission before review.

Compare paired first-pass correctness, unnecessary interruptions, missed requirements, false verification claims, regression failures, and human time spent replying and correcting. Separate wait time from active work. Record token use only from actual usage data. Keep reviewer identities and condition labels separate until scoring is complete. The supplied synthetic exercises cannot answer those field questions.
