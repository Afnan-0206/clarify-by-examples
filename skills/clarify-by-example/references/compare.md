# Choosing an example when several rules fit

Use this optional local helper when three or more outcomes, several fixtures or repeated comparisons make manual reasoning error-prone. The skill also works without Node. For a simple choice, compare cases directly.

## Format

The [sample](../examples/order-rules.json) groups records that share one key. Each possible rule predicts the ID of the surviving row. Run from the skill directory with Node.js 22 or newer.

```sh
node scripts/compare.mjs examples/order-rules.json
```

Pass a path to an existing JSON file or use `-` for standard input. Prefer stdin for scratch examples. The program only reads the supplied data and prints a comparison. It cannot run a project, choose a business policy, or establish that a test ran. Keep secrets and personal data out of examples.

- Give 2–12 distinct `rules` in a fixed order and 1–64 `cases` with distinct IDs and inputs. Include initial state and action in `input` when needed.
- Each `outputs` array holds one **predicted result per rule**, in rule order. Use exact JSON values, including null when meaningful. Array order matters. Normalize unordered sets while retaining duplicates. Use strings for large IDs and precise decimals.
- For a case the user has answered, include `answer` with the exact expected **value**. Omit unanswered fields. Never fill them from guesses.
- Once a rule is settled, set top-level `chosen` to its name. Add `observed` to a case only with the value from a real run. Keep the command and evidence source separately. Use at most 1 MiB of JSON.

## Read the result

With no choice yet, `next` points to an input that minimizes the largest remaining group after one answer. Ties favor separating more pairs, then earlier examples. `outcomeGroups` lists rules that agree on this input. Prefer a higher-impact question when warranted.

In the sample, answering “A” on `newer-first` leaves both first and newest. Reversing the rows distinguishes them. An answer outside all predictions produces `conflict`. Revisit the rules. `one-candidate` means only one **listed** rule fits. `need-new-input` means available cases cannot separate the remaining candidates.

With `chosen`, `minimumChecks` is a smallest set that distinguishes that rule from every separable rival in the supplied data. `indistinguishable` lists rivals requiring new examples. Keep regression controls even when outside that set. For `newest`, the two opposite orderings are both necessary in the sample.

`plan`, `partial`, `consistent` and `mismatch` describe the supplied observations only. Inspect `missing`, `mismatches` and `compatibleWithObservations` before drawing conclusions. An exit code of 0 indicates a valid comparison, including unanswered cases. Code 1 indicates conflicting answers or mismatched observations. Code 2 indicates invalid input or a read error. Never use exit code 0 as a test pass signal.
