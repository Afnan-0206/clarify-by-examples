# Intent contracts (experimental)
 
The existing skill and saved decision JSON remain supported without additional dependencies. This optional foundation is for teams that want to preserve confirmed requirements across changes, not a claim that AI can infer or guarantee human intent.

## Workflow

1. Inspect tickets, closest documentation, existing decisions and callers.
2. Ask the smallest question that resolves a consequential ambiguity. Do not invent confirmation.
3. With permission, record the rule, confirmation basis, affected paths and distinguishing examples in a contract.
4. Register a trusted adapter to the actual feature, not a duplicate implementation.
5. Replay previously reviewed expectations against the proposed code. Report missing adapters, changed history and mismatches.
6. A human reviews new contracts, migrations and evidence. A green result is limited to registered examples.

## Data format and version history

See the [schema](../schemas/intent-contract.schema.json) and [export example](../examples/contracts/orders.export.1.json). A contract contains:

| Field | Meaning |
| --- | --- |
| schemaVersion | Format version; currently 1 |
| id | Stable feature identifier, without a revision suffix |
| revision | Positive increasing integer, starting at 1 |
| supersedes | Null for revision 1; previous revision number otherwise |
| rule | Explicit agreed behavior |
| basis | Non-sensitive confirmation source; this field does not authenticate approval |
| scope | Repository-relative files or directory prefixes, not globs |
| cases | Distinct inputs, expected results and a nearby control |

Keep every confirmed revision. When requirements actually change, add the next revision rather than overwriting an old record. The catalog rejects duplicate or missing revisions and finds active contracts by changed path. Review compares all old records by stable ID and revision, not filename. It replays active base expectations even if a proposed contract changes the scope. A valid migration may require updating the trusted adapter to check both versions; an unresolved incompatibility stays blocked until separately reviewed. Never use a new revision simply to hide a failing test.

Contract files are data only: they cannot load modules, run commands or select an arbitrary executable. Use synthetic values. Recorded basis and scope are reviewable claims, not proof of user approval or complete impact analysis.

## Run the sample

From the repository root using Node 22 or newer (no dependencies):

```sh
npm run intent:test
npm run intent:review -- --directories examples/contracts examples/contracts
```

The sample returns a JSON report with status `passed`, the registered export rule and four passing cases. Compare a clean base commit with the current contract folder:

```sh
node tools/review-intent.mjs --git-base FULL_BASE_SHA examples/contracts
```

Replace the placeholder with a fetched 40-character commit SHA. This command reads base contract blobs from Git, never checks out base code, and uses the registered adapter from the current checkout. For this repository only, the base catalog lives in `examples/contracts/`. Optional additional arguments are changed repo-relative paths to flag scope matches. The tool checks all active base rules regardless of scope matches.

| Exit | Meaning |
| --- | --- |
| 0 | Registered examples passed; no review-required or blocking findings |
| 1 | History removed/rewritten or behavior failed |
| 2 | Invalid invocation or unreadable/invalid data |
| 3 | Human review needed, e.g. new revision, missing adapter or empty catalog |

The comparison does not independently prove requirements, detect every affected caller, or prove an adapter itself is trustworthy. Review adapter and workflow changes like application code. Run only trusted code in an isolated CI environment, with a job timeout; the local verifier does not sandbox adapters. The runtime additionally checks version chains, duplicate inputs, safe JSON numbers and portable paths beyond the structural JSON schema.

## Integrate with your project

The core modules expose `loadCatalog`, `historyFor`, `affectedContracts`, `loadGitCatalog` and `reviewContracts`. Use a fixed registry mapping a contract ID to a reviewed function which invokes the actual code under test. See [the sample tool](../tools/review-intent.mjs) for wiring.

The existing GitHub Checks workflow runs the core and command integration tests. A reusable GitHub Action, PR comments and configurable project installation are follow-up work. No tokens, paid APIs, external services or workflow permissions are needed for this foundation.
