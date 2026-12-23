# Install Clarify by Example

[Try the live demo](https://afnan-0206.github.io/clarify-by-examples/) · [Back to the README](../README.md) · [Manual setup](#manual-setup) · [Troubleshooting](#troubleshooting)

Use a recent [GitHub CLI](https://cli.github.com/manual/gh_skill_install) signed in to GitHub. Run **one** command for your assistant. If you prefer to inspect and copy the files yourself, use manual setup.

These commands pin the [v3.1 source snapshot](https://github.com/Afnan-0206/clarify-by-examples/tree/bf4e9d58fe0868385594018ce4f5b54b361c4e6b/skills/clarify-by-example) because an unversioned install can select an older tagged release. The pin stays on this revision until you choose another. Check for local changes before replacing an installation.

## Codex

Install for your user account. To limit it to one project, run from the project root and replace `--scope user` with `--scope project`.

```sh
gh skill install Afnan-0206/clarify-by-examples clarify-by-example@bf4e9d58fe0868385594018ce4f5b54b361c4e6b --agent codex --scope user
```

## Claude Code

Install for your user account. To limit it to one project, run from the project root and replace `--scope user` with `--scope project`.

```sh
gh skill install Afnan-0206/clarify-by-examples clarify-by-example@bf4e9d58fe0868385594018ce4f5b54b361c4e6b --agent claude-code --scope user
```

## Cursor

Run from the project root. Cursor and Copilot share the project folder. Install once if you use both.

```sh
gh skill install Afnan-0206/clarify-by-examples clarify-by-example@bf4e9d58fe0868385594018ce4f5b54b361c4e6b --agent cursor --scope project
```

## GitHub Copilot

Run from the project root. Cursor and Copilot share the project folder. Install once if you use both.

```sh
gh skill install Afnan-0206/clarify-by-examples clarify-by-example@bf4e9d58fe0868385594018ce4f5b54b361c4e6b --agent github-copilot --scope project
```

## Manual setup

1. [Download the same v3.1 snapshot](https://github.com/Afnan-0206/clarify-by-examples/archive/bf4e9d58fe0868385594018ce4f5b54b361c4e6b.zip) and extract it.
2. Inside the extracted repository, open `skills`. Copy the entire `clarify-by-example` folder into the destination below, creating parent folders as needed.
3. Check that the path ends in `clarify-by-example/SKILL.md`. Keep the examples, scripts, agents and references alongside it.

| Assistant | User folder | Project folder |
| --- | --- | --- |
| Codex | `~/.agents/skills/` | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Cursor or GitHub Copilot | Use project scope | `.agents/skills/` |

On Windows, `~` refers to your home folder. Project paths are relative to the repository root.

## Check your first session

Open a fresh chat and select the skill from your assistant's skills menu if available. In Codex try `$clarify-by-example`. In Claude Code try `/clarify-by-example`.

```text
Use clarify-by-example in quick mode. For this fictional import, A is newer
and appears first. Both A and B have the same email. We know A wins.
What one question distinguishes first-in-file from newest? Do not edit files.
```

Look for a question about the reversed order. Keeping B would mean first-in-file. Keeping A would mean newest. A plausible answer by itself cannot confirm activation. Check your assistant's skill indicator or invocation history where available.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Unknown `gh skill` command | Update GitHub CLI or follow manual setup. |
| Repository unavailable | Run `gh auth status` and check access to the [repository](https://github.com/Afnan-0206/clarify-by-examples). |
| Skill missing | Check folder depth, project scope and your editor's skill support. Start a fresh session. |
| Older behavior persists | Check for duplicate user and project copies. Back up edits before replacing a folder. |
| PowerShell blocks npm scripts | Run `npm.cmd run regression` or `node tools/demo.mjs` from the cloned repository. |

[See what was tested](adoption.md#what-we-tested) · [Report a setup problem](https://github.com/Afnan-0206/clarify-by-examples/issues/new?template=first_try.md)
