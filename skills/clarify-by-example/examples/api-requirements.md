# Retries at a public API boundary

**Request** — Add a retry limit of three to the read client.

**Assumed project facts** — The transport retries transient failures only. The public option is undocumented. Current tests cover immediate success and one transient failure.

**Ask** — “The first three calls time out and the fourth succeeds. Should we give up after three total calls or allow the fourth call as the third retry?”

**Answer** — Three retries after the original call.

**Example test** — Use the project's fake transport and clock. No network calls are needed. Adapt the following pseudocode to its test framework.

```text
transport returns [timeout, timeout, timeout, OK("ready")]
result = read(retries=3)
expect result == "ready"
expect transport.calls == 4

transport returns [timeout, timeout, timeout, timeout, OK("late")]
expect read(retries=3) raises timeout
expect transport.calls == 4
```

The first case detects stopping early. The second catches an unbounded retry loop. Check the unchanged path with immediate success in one call. If the public contract already defines retries as additional calls, skip the question. Keep this change scoped to reads.
