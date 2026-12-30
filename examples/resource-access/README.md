# A green test can miss an access-control regression

This is a small, fictional resource library inspired by common multi-workspace applications. It is not a diagnosis of any real service.

**Ticket:** Allow students to download all available resources.

**Existing confirmed policy:** Published public resources are visible to everyone; published workspace resources require membership; drafts are never downloadable. Resource IDs must appear once in source order. These rules are synthetic and explicitly fixed before comparing implementations.

An implementation that filters only by published status passes a basic test containing public items. But with two students in different workspaces, it returns another workspace's resource as well.

Run from the repository root with Node.js 22 or newer:

```sh
node tools/resource-demo.mjs
```

Expected output includes:

```text
Basic public-only control: passed
Published-only implementation: blocked
Policy-aware implementation: passed
```

The [intent contract](contract.json) independently records five expected outputs. The Guardian invokes both actual example functions against the same saved data, rather than generating expectations from the implementation. A failing old implementation is intentional. Review actual authentication, download endpoints and database access separately; this toy function does not establish production authorization security.

Try changing the [reference implementation](download.mjs) locally to ignore workspace membership, then run the demo again. Restore your change afterward. The demonstration exits nonzero if its expected before/after distinction is lost.
