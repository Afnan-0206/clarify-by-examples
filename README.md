![Clarify by Example. A CSV export could include ten visible rows or all thirty-two matches.](docs/banner.svg)

[![Checks](https://github.com/Afnan-0206/clarify-by-examples/actions/workflows/checks.yml/badge.svg)](https://github.com/Afnan-0206/clarify-by-examples/actions/workflows/checks.yml)
[![Source](https://img.shields.io/badge/main-v3.0.0-176b54)](skills/clarify-by-example/SKILL.md)
[![Agent Skills](https://img.shields.io/badge/Agent_Skills-SKILL.md-405883)](skills/clarify-by-example/SKILL.md)

# Clarify by Example

**Turn a vague ticket into a regression test.** Your coding assistant checks the project, asks one concrete question if a decision is missing, then uses your answer to check the fix.

[Try without installing](#try-without-installing) · [Install in your editor](#install) · [See the evidence](evaluations/RESULTS.md) · [Report a confusing result](https://github.com/Afnan-0206/clarify-by-examples/issues/new/choose)

> **You** · Fix CSV export. Users say rows are missing.
>
> **Assistant** · If 32 orders match the filter and 10 are visible, should the export include all 32 or only those 10?
>
> **You** · All 32.
>
> **Acceptance check** · Export from page two. Every matching order appears once, no excluded order appears, and switching pages leaves the result unchanged.

If your project already defines the rule, the assistant skips the question.

## Try without installing

**In a browser** — Open [docs/index.html](docs/index.html) on GitHub, click **Download raw file** and open the saved file in a browser. Choose a sample to compare two implementations. Or expand **Try your own ticket** to prepare a prompt and download a decision file. The page works offline. Your coding assistant interprets the prompt. The browser checks the file format only.

### Keep a decision across edits

Ask your assistant to “Save this confirmed rule in docs/clarify, connect the examples to the real feature and run the regression test.” Use synthetic inputs. Review saved expectations before committing.

Try the included [export test](skills/clarify-by-example/examples/export.test.mjs) in a clone with Node 22+ and no dependencies.

```sh
npm run regression
```

All three cases should pass. To see why they matter, run `node --test tools/decision.test.mjs`. It checks that the runner rejects both page-only results and the right number of wrong IDs.

[Connect a project test](docs/connect.md) · [Review changes in CI](docs/pull-requests.md)

**In any chat** — Paste this standalone prompt for a preview of the method.

```text
Ticket: Merge duplicate contacts by email.
A was updated on Tuesday, B on Monday of the same week. They share an email.
For [A, B] the customer wants A. Two rules still fit.
Ask one question using the reversed order to tell those rules apart.
Wait for my answer. Then give both input orders, expected winners and
one case that must stay unchanged. Don't edit files.
```

Answer **“Keep the most recently updated contact.”** Expect A in both orders. If you pick **“Keep the first row”**, the reversed upload should keep B. The installed skill also looks for answers in your project.

## Install

Choose your assistant. Use a recent [GitHub CLI](https://cli.github.com/manual/gh_skill_install) signed into an account with access to this repository. No API key, package install or background service is needed for the skill.

**Codex**

```sh
gh skill install Afnan-0206/clarify-by-examples clarify-by-example --agent codex --scope user
```

**Claude Code**

```sh
gh skill install Afnan-0206/clarify-by-examples clarify-by-example --agent claude-code --scope user
```

**Cursor or GitHub Copilot** — Run one command from your project root. Both use the same project folder, so install once if you use both.

```sh
gh skill install Afnan-0206/clarify-by-examples clarify-by-example --agent cursor --scope project
```

```sh
gh skill install Afnan-0206/clarify-by-examples clarify-by-example --agent github-copilot --scope project
```

Start a fresh agent chat and say “Use clarify-by-example to check this ticket for a missing decision.” Check your editor's skill support if it does not appear. [See the install checks and their limits](docs/adoption.md#what-we-tested).

<details>
<summary>Install manually or limit installation to one project</summary>

For v3, [download main](https://github.com/Afnan-0206/clarify-by-examples/archive/refs/heads/main.zip) and extract it, or use a clone. Copy the entire [skill folder](skills/clarify-by-example) into the directory below. Older release archives contain the version shown on their tag.

| Assistant | For your user | For one project |
| --- | --- | --- |
| Codex | `~/.agents/skills/` | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Cursor or GitHub Copilot | Use the project option | `.agents/skills/` |

On Windows, `~` means your user folder. The resulting path should end in `clarify-by-example/SKILL.md`. Keep the examples, scripts and references alongside it. If you have a previous copy, back up local edits first and avoid duplicate installations.

With GitHub CLI, run the command from the target project and replace `--scope user` with `--scope project` for a project-only install.

</details>

## Try it in a fresh session

Open a project and paste this read-only request in Codex. In Claude Code, replace `$clarify-by-example` with `/clarify-by-example`.

```text
$clarify-by-example quick
We need to remove duplicate contacts from an import.
Check the existing rules, then show me the one example that needs a decision.
Do not edit files.
```

To carry the answer through to code, say **“Implement that rule and add a regression test.”** For instance, if the newest update wins, reverse the two records in the test. That catches code which simply keeps the last row.

## Pick a mode

The assistant can infer the mode. Use these words to narrow the task.

| Mode | Prompt after the skill name |
| --- | --- |
| `quick` | What is the one missing decision in this ticket? |
| `deep` | Fix the reporting date range and preserve the sync API. Test both callers. |
| `review` | Review this diff for regressions. Show the input that breaks each affected path. |
| `verify` | Check each acceptance criterion. Separate observed results from untested behavior. |
| `audit` | Which defects would our passing tests still miss? |

Review, verification and audit stay read-only unless you request edits. To preserve a confirmed rule across sessions, ask the assistant to **save it in the project decision log**. [Decision memory](skills/clarify-by-example/references/decisions.md) is opt-in.

## Run the demo without an AI assistant

With Git and Node.js 22 or newer, run these commands in a terminal. The demo works locally after cloning. No `npm install` is needed.

```sh
git clone https://github.com/Afnan-0206/clarify-by-examples.git
cd clarify-by-examples
npm run demo
```

The first implementation intentionally fails the reversed-order case. The corrected one passes all three examples. The demo uses sample data and leaves your files alone.

## Explore

- **Worked examples** · [API retries](skills/clarify-by-example/examples/api-requirements.md) · [Customer imports](skills/clarify-by-example/examples/database-requirements.md) · [Discounts](skills/clarify-by-example/examples/business-logic.md) · [Shared queries](skills/clarify-by-example/examples/shared-query.md)
- **How it works** · [Instructions](skills/clarify-by-example/SKILL.md) · [Optional comparison tool](skills/clarify-by-example/references/compare.md) · [Research](RESEARCH.md)
- **Evidence** · [100 synthetic tickets and results](evaluations/RESULTS.md) · [Replay the pilot](evaluations/protocol.md) · [Contribute a case](CONTRIBUTING.md)

The v2 pilot passed 100 of 100 synthetic tickets. A short prompt passed 99, and the baseline passed 98. This development set helped tune the skill. It cannot predict how much time your team will save.

## Troubleshooting

- **Unknown `gh skill` command** — update GitHub CLI or use the manual install above.
- **Repository not found** — check `gh auth status` and confirm your account can open this repository.
- **Skill missing** — open a fresh session, check the folder depth and remove any duplicate copy only after saving your edits.
- **PowerShell blocks npm scripts** — use `node tools/demo.mjs` from the cloned repository.
