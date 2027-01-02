# Restore a reviewed installer backup

[Installation guide](install.md) · [Back to README](../README.md)

The optional offline Node 22+ installer retains the previous managed copy after
an update under `.clarify-backups/skill-XXXXXX/clarify-by-example` in the selected
installation root. The standalone restore command makes recovering that copy an
explicit operation, including when the active installation is missing. It does not
download packages or execute the skill.

1. Stop other installer or assistant operations that might change the same folders.
2. Locate the backup from the earlier update's JSON output. Review its files and
   select its exact parent identifier (for example, `skill-a1B2c3`). Do not pick a
   backup solely because it is newest. Backups may share a root across assistants;
   verify that this is the correct copy and target.
3. From a reviewed Clarify checkout, preview the restore for the exact agent and scope.

```sh
node tools/restore-skill.mjs --agent codex --scope project --project-root "/path/to/project" --backup skill-a1B2c3
```

The sample identifier and path are placeholders; replace both. Preview is always
read-only, also when `--dry-run` is specified. It reports the chosen backup,
target, target version (or `null` if missing), and selected version. An identical
managed installation returns `unchanged`.

4. If the preview matches your intent, rerun with `--apply`.

```sh
node tools/restore-skill.mjs --agent codex --scope project --project-root "/path/to/project" --backup skill-a1B2c3 --apply
```

For a personal Codex or Claude Code installation choose `--scope user` and omit
`--project-root`. Quote paths containing spaces, including on Windows.

The command verifies the selected backup's metadata, file inventory and receipt;
it refuses symbolic links, invalid identifiers and missing or modified backup
receipts. It refuses to replace edited, manually managed or otherwise unverified
active installations. Receipt digests establish local consistency, not a trusted
signature; review the backup before activating it.

The chosen backup is copied rather than consumed. If a managed active copy exists,
it is preserved as a new backup outside assistant discovery folders. The JSON
result includes `retainedBackup` with that directory (or `null` if the target was
missing). The command attempts to restore the old active copy automatically if
activation fails. If rollback cannot safely complete, it reports where the old
copy is retained; do not delete either backup.

Run the original installer's `status` command to inspect the restored version.
A restored older release may correctly report `different` relative to the checkout.
Start a fresh assistant session and verify skill activation separately. Do not
run overlapping install, update or restore operations against the same folders;
the filesystem checks detect changes during staging but are not a cross-process lock.
