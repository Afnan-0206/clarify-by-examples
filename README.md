![Clarify by Example — Should a CSV include 10 visible rows or all 32 matches?](docs/banner.svg)

[![Checks](https://github.com/Afnan-0206/clarify-by-examples/actions/workflows/checks.yml/badge.svg)](https://github.com/Afnan-0206/clarify-by-examples/actions/workflows/checks.yml)
[![Good first issues](https://img.shields.io/github/issues/Afnan-0206/clarify-by-examples/good%20first%20issue?color=176b54&label=good%20first%20issues)](https://github.com/Afnan-0206/clarify-by-examples/contribute)

# Clarify by Example

**Your AI wrote working code. Did it write the right code?** Clarify helps your coding assistant find existing requirements, ask a focused question only when needed, and turn the confirmed intent into a regression test. Optional local verification tools help preserve those decisions across future changes.

[GitHub repository](https://github.com/Afnan-0206/clarify-by-examples) · [Try the live playground](https://afnan-0206.github.io/clarify-by-examples/) · [5-minute walkthrough](docs/quickstart.md) · [Install](#install) · [Run a test](#run-a-test) · [Find an unassigned first issue](https://github.com/Afnan-0206/clarify-by-examples/issues?q=is%3Aissue%20is%3Aopen%20no%3Aassignee%20label%3A%22good%20first%20issue%22) · [Report a problem](https://github.com/Afnan-0206/clarify-by-examples/issues/new/choose)

## See a green test miss a real class of bug

In a fictional student resource library, a published-only download function passes a basic public-resource test, but exposes another workspace's resources. A saved intent contract distinguishes that behavior from the policy-aware implementation.

```sh
npm run demo:resources
```

The [runnable resource-access example](examples/resource-access/README.md) compares both implementations with the same five expectations using the Guardian. It is synthetic and does not certify a real application's security.

## Try it

A customer reports missing orders in a CSV. Both implementations produce a valid file. Which one is right?

> **Assistant** 32 orders match the filter, but page two shows 10. Which orders belong in the export?
>
> **You** All 32, regardless of the page.
>
> **Test** Export from pages one and two. Each file must contain IDs 1–32 exactly once and exclude ID 33.

Checking the row count alone would miss a duplicate that replaced a valid order.

**[Open the playground](https://afnan-0206.github.io/clarify-by-examples/)** to try it without installing anything. For offline use, [download the playground](https://github.com/Afnan-0206/clarify-by-examples/raw/refs/heads/main/docs/index.html) and open the saved HTML file in a browser. Choose a rule to see which implementation passes. Try exports, duplicate contacts, discounts or UTC end dates. Choose **Not sure yet?** to ask your assistant to check the project first, or pick a rule and download its test cases. The [playground source](docs/index.html) runs locally without a model or account. Expand **Try your own ticket** to prepare a question or write a test brief in plain language. JSON is optional.

<details>
<summary>Try the method in any chat without downloading anything</summary>

```text
Merge duplicate contacts by email. A was updated Tuesday and B on Monday
of the same week. In the file [A, B], the customer wants A.
Ask one question using [B, A] to distinguish two possible rules.
Wait for my answer, then give the expected winner for both input orders
and one case that must stay unchanged. Do not edit files.
```

If the newest contact wins, both orders keep A. If the first row wins, reversing the input keeps B.

</details>

## Install

Pick your assistant in the **[installation guide](docs/install.md)**. It includes an offline installer with dry runs and safe updates for the current reviewed checkout, pinned commands for the previous v3.1 snapshot and a manual option. To recover an installer-managed update, follow the [backup restore guide](docs/restore-skill.md). The skill itself needs no Node.js installation.

| Assistant | Suggested scope | Setup |
| --- | --- | --- |
| Codex | Your account | [Install for Codex](docs/install.md#codex) |
| Claude Code | Your account | [Install for Claude Code](docs/install.md#claude-code) |
| Cursor | Current project | [Install for Cursor](docs/install.md#cursor) |
| GitHub Copilot | Current project | [Install for Copilot](docs/install.md#github-copilot) |

Start a fresh chat in a project and try a read-only request.

```text
Use clarify-by-example to review this ticket: “Fix missing rows in CSV exports.”
Check our code and tests first. If the rule is already clear, show me where.
Otherwise, ask one question using a concrete example. Don't edit files.
```

Ready to implement? Ask **“Implement the agreed rule and add a regression test. Show what failed before the fix and what passed afterward.”**

## Troubleshooting

If the skill is missing, check your installation scope and start a new chat. See [setup checks and common errors](docs/install.md#troubleshooting) for help with GitHub CLI, duplicate copies and PowerShell.

## Run a test

With Git and Node.js 22 or newer, run the sample without installing dependencies.

```sh
git clone https://github.com/Afnan-0206/clarify-by-examples.git
cd clarify-by-examples
npm run regression
```

Expect eight passing cases across [exports](skills/clarify-by-example/examples/export.json) and [contacts](skills/clarify-by-example/examples/contacts.json). Run `npm run demo` to see a different example where reversing a contact import exposes a bug. The first failure in that demo is intentional.

To keep a rule across edits, ask the assistant to save the confirmed examples in `docs/clarify/` and connect them to the real feature. Saving decisions is optional. Your project needs its own tests to enforce them.

[Connect a project test](docs/connect.md) · [Check pull requests](docs/pull-requests.md) · [How decisions are stored](skills/clarify-by-example/references/decisions.md)

Validate a folder of saved decision files with `npm run decisions -- docs/clarify` after creating it. This checks file structure and duplicate IDs. Connect your own test adapter to verify behavior.

If the folder path contains spaces, quote the entire argument. These examples use the same relative folder (`docs/saved decisions`) from the repository root in each shell:

```powershell
# PowerShell
npm run decisions -- "docs/saved decisions"
```

```bat
rem Command Prompt (cmd)
npm run decisions -- "docs/saved decisions"
```

```sh
# POSIX shell
npm run decisions -- "docs/saved decisions"
```

## Experimental: intent contracts and PR review

Preserve confirmed requirements as versioned, searchable history and compare proposed behavior with the original examples. The optional core validates contracts offline, replays registered adapters and reports missing evidence or rewritten history.

```sh
npm run intent:test
npm run intent:review -- --directories examples/contracts examples/contracts
```

See the [intent contract guide](docs/intent-contracts.md) for the Git base replay command, scope lookup, exit codes and limits. Existing skill and decision files keep working unchanged. The general CLI, reusable GitHub Action, MCP server, dashboard and independent evaluation are roadmap items, not released features.

## Pick a mode

The assistant can infer the mode, or you can name one in your request.

| Mode | Example request |
| --- | --- |
| `quick` | Which example would settle this ticket? |
| `deep` | Fix the reporting date range and test both callers. |
| `review` | Which input would expose a regression in this diff? |
| `verify` | Which acceptance criteria have we actually tested? |
| `audit` | Which defects could our passing tests miss? |

## Explore

- **Examples** · [API retries](skills/clarify-by-example/examples/api-requirements.md) · [Customer imports](skills/clarify-by-example/examples/database-requirements.md) · [Discounts](skills/clarify-by-example/examples/business-logic.md) · [Shared queries](skills/clarify-by-example/examples/shared-query.md)
- **Internals** · [Skill instructions](skills/clarify-by-example/SKILL.md) · [Compare competing rules](skills/clarify-by-example/references/compare.md) · [Research](RESEARCH.md)
- **Evidence** · [Human behavior and edge cases](docs/behavior.md) · [Pilot results](evaluations/RESULTS.md) · [Evaluation protocol](evaluations/protocol.md) · [Compatibility checks](docs/adoption.md#what-we-tested)

The v2 pilot passed 100 of 100 synthetic tickets, compared with 99 for a short prompt and 98 for the baseline. Those tickets helped tune v2. The results do not establish v3 performance on new projects.

## Releases and feedback

Current source: 3.2.0 (proposed, not published). See the [changelog](CHANGELOG.md), [release checklist](docs/release-process.md) and [external tester kit](docs/tester-kit.md). Installation checks do not prove assistant activation; use the [activation protocol](docs/activation-check.md) to record actual evidence.

## Contribute

[Browse unassigned beginner tasks](https://github.com/Afnan-0206/clarify-by-examples/issues?q=is%3Aissue%20is%3Aopen%20no%3Aassignee%20label%3A%22good%20first%20issue%22) or [see all open contribution requests](https://github.com/Afnan-0206/clarify-by-examples/issues?q=is%3Aopen%20is%3Aissue%20label%3A%22help%20wanted%22). Each task explains where to start and how to check your work. Follow the [contributor guide](CONTRIBUTING.md) before opening a pull request.

Found an unexpected result? [Share a small, synthetic example](https://github.com/Afnan-0206/clarify-by-examples/issues/new/choose) with the input, the outcome you expected and what happened instead.
