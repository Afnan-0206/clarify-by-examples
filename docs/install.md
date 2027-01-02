# Install Clarify by Example

[Try the live demo](https://afnan-0206.github.io/clarify-by-examples/) · [Back to the README](../README.md) · [Manual setup](#manual-setup) · [Troubleshooting](#troubleshooting)

Use a recent [GitHub CLI](https://cli.github.com/manual/gh_skill_install) signed in to GitHub. Run **one** command for your assistant. If you prefer to inspect and copy the files yourself, use manual setup.

These commands pin the [v3.1 source snapshot](https://github.com/Afnan-0206/clarify-by-examples/tree/bf4e9d58fe0868385594018ce4f5b54b361c4e6b/skills/clarify-by-example) because an unversioned install can select an older tagged release. The pin stays on this revision until you choose another. Check for local changes before replacing an installation.

## Local, offline installation from a reviewed checkout

The optional Node 22+ installer copies the skill from your current checkout; it does not fetch packages or execute the coding assistant. Choose a project or user scope explicitly. The core skill still does not require Node to run.

From the Clarify checkout, replace `/path/to/project` with your own project directory (quote Windows paths too):

```sh
node tools/install-skill.mjs status --agent codex --scope project --project-root "/path/to/project"
node tools/install-skill.mjs install --agent codex --scope project --project-root "/path/to/project" --dry-run
node tools/install-skill.mjs install --agent codex --scope project --project-root "/path/to/project"
```

Use `claude-code`, `cursor` or `github-copilot` instead of `codex` where applicable. For a personal Codex or Claude Code installation choose `--scope user` and omit `--project-root`.

To update, first obtain a reviewed, newer version of the checkout. Run the same command with `update` instead of `install`, preferably with `--dry-run` first. The installer checks its own receipt against the installed files. It refuses manually managed, locally edited, older, and same-version-but-different copies rather than guessing which files to replace. A successful update retains the old version outside the assistant's discovery folders under `.clarify-backups` at the installation root. Review backups manually before deleting or restoring them; never keep two active copies.

A `current` status confirms that the installed files match the source; it cannot confirm that an editor has loaded or followed the skill. The pinned GitHub CLI commands below remain available for the previous reviewed snapshot.

### Diagnose installations before opening a new session

From a reviewed checkout, run the read-only diagnosis command. It checks the selected project's installation and, for Codex and Claude Code, the user installation as well. It does not create, repair, or replace either copy.

```sh
node tools/install-skill.mjs doctor --agent codex --project-root "/path/to/project"
```

Read the JSON `scopes` and `warnings` fields. A `multiple-installations` warning means there are two distinct skill directories; compare their states and versions before deciding which one you want. A `different` state means the installer-managed contents differ from the checkout. `modified`, `unmanaged`, `unsafe`, and `unavailable` are reasons to inspect manually rather than overwrite. Cursor and Copilot use project scope, so their user scope is `not-applicable`. If neither supported scope contains a copy, the report says `not-installed`.

This command reports findings as JSON even when warnings exist (exit code 0 means the diagnosis ran, not that all installations are healthy). It never establishes which copy an assistant loaded or that the assistant followed the skill: `activation` always remains `unverified`. Use the [activation protocol](activation-check.md) for that separate check.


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

### Check the installed version on Windows

Run this in PowerShell from your project root. It checks both Codex locations in the [manual setup table](#manual-setup), reading the installed `SKILL.md` rather than the copy in a clone. `Join-Path` and `-LiteralPath` handle spaces in your home or project path without renaming any folders.

```powershell
$skillPaths = @(
    (Join-Path $HOME '.agents/skills/clarify-by-example/SKILL.md')
    (Join-Path (Get-Location).Path '.agents/skills/clarify-by-example/SKILL.md')
)
foreach ($skillPath in $skillPaths) {
    if (Test-Path -LiteralPath $skillPath -PathType Leaf) {
        $content = Get-Content -LiteralPath $skillPath -Raw
        $header = [regex]::Match($content, '(?s)\A---\r?\n(.*?)\r?\n---')
        $version = [regex]::Match($header.Groups[1].Value, '(?m)^[ \t]+version:[ \t]*([^\r\n]*)')
        $versionValue = $version.Groups[1].Value.Trim()
        if ($version.Success -and $versionValue.Length -gt 0) {
            "${skillPath}: version $versionValue"
        } else {
            "${skillPath}: no metadata version found. Inspect this file and compare it with the intended release."
        }
    } else {
        "${skillPath}: missing. Check the project root and chosen scope; follow Manual setup if this is where you intended to install."
    }
}
```

A missing copy is normal if you installed only in the other scope. If both exist, compare their reported versions and contents; do not assume the newer copy is the one loaded. Check your editor's skill indicator or invocation history for the loaded path where available. Back up local edits before updating or removing an unintended duplicate, then start a fresh chat and repeat [the first-session check](#check-your-first-session). File presence and a version only confirm what is on disk, not editor activation.

[See what was tested](adoption.md#what-we-tested) · [Report a setup problem](https://github.com/Afnan-0206/clarify-by-examples/issues/new?template=first_try.md)
