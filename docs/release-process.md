# Release readiness and distribution

A source commit is not a published release. The older v2.0.0 tagged assets remain distinct from the current source. Do not automatically publish or tag the next version merely because tests pass.

## Before publishing

- [ ] Maintainer confirms the intended licensing terms and permission to distribute contributions under those terms; record the outcome and add the approved license if appropriate.
- [ ] Confirm the proposed version and changelog.
- [ ] Review the complete PR; check that the main branch matches the chosen release revision.
- [ ] Run the Linux and Windows CI jobs and inspect any skipped checks.
- [ ] Test installation from the actual release artifacts on a clean project and record observed host activation separately.
- [ ] Confirm no secrets, personal data or unauthorized files are included.
- [ ] Publish the reviewed tag and artifacts only after explicit maintainer approval.

## Build from a clean checkout

```sh
npm run check
npm run bundle
```

The bundle script archives committed Git contents, not uncommitted edits. It produces:

| Artifact | Purpose |
| --- | --- |
| clarify-by-example.zip | Lightweight skill alone |
| clarify-demo.zip | Single standalone browser playground |
| clarify-toolkit.zip | Complete optional repository toolkit, including code, documentation and tests |
| release-manifest.json | Exact source SHA, version, byte counts and SHA-256 hashes of all three archives |

Compare the checksums after downloading and verify the manifest against a trusted copy from the reviewed release. A checksum detects a mismatch; it is not a signature or proof of provenance.

Keep release publishing manual until the licensing and review checklist is completed. No release permissions or branch protection changes are needed for local builds.
