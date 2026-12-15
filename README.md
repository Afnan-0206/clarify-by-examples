![Clarify by Example. A CSV export could include ten visible rows or all thirty-two matches.](docs/banner.svg)

[![Checks](https://github.com/Afnan-0206/clarify-by-examples/actions/workflows/checks.yml/badge.svg)](https://github.com/Afnan-0206/clarify-by-examples/actions/workflows/checks.yml)
[![Release](https://img.shields.io/badge/skill-v2.0.0-176b54)](https://github.com/Afnan-0206/clarify-by-examples/releases/latest)
[![Agent Skills](https://img.shields.io/badge/Agent_Skills-SKILL.md-405883)](skills/clarify-by-example/SKILL.md)

**Clarify by Example** helps your coding assistant catch a misunderstanding before it becomes a bug. It checks the code and tests, asks one concrete question when the answer is missing, then turns your decision into a regression check.

> **You** · Fix CSV export. Users say rows are missing.
>
> **Assistant** · If 32 orders match the filter and 10 are visible, should the export include all 32 or only those 10?
>
> **You** · All 32.
>
> **Acceptance check** · Export from page two. Every matching order appears once, no excluded order appears, and switching pages leaves the result unchanged.

If your project already defines the rule, the assistant skips the question.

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

<details>
<summary>Install manually or limit installation to one project</summary>

Download **clarify-by-example.zip** from the [latest release](https://github.com/Afnan-0206/clarify-by-examples/releases/latest). Extract it and copy the entire `clarify-by-example` folder into the directory below. You can also copy [the skill folder](skills/clarify-by-example) from a clone.

| Assistant | For your user | For one project |
| --- | --- | --- |
| Codex | `~/.agents/skills/` | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |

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

The pilot measures performance on a small development set. It cannot predict how much time the skill will save your team.

## Troubleshooting

- **Unknown `gh skill` command** — update GitHub CLI or use the manual install above.
- **Repository not found** — check `gh auth status` and confirm your account can open this repository.
- **Skill missing** — open a fresh session, check the folder depth and remove any duplicate copy only after saving your edits.
- **PowerShell blocks npm scripts** — use `node tools/demo.mjs` from the cloned repository.
