# Selecting revealing cases

Pick one likely mistake on the affected path. Use fixed, synthetic inputs. Hold unrelated variables constant. Keep only the examples needed to distinguish plausible rules and protect known behavior.

| Dimension | Case to try | Check |
| --- | --- | --- |
| Identity | The same email in two accounts, then two names under one account | Exact surviving IDs, fields and isolation |
| Order | Newest item first and then last | A timestamp rule survives permutation when timestamps differ |
| Missing data | Omitted property, explicit null, zero or false | Which values clear, default or survive |
| Pagination | Two matching rows on separate pages plus one excluded row | Exact membership, multiplicity and required order |
| Threshold | One unit below, exactly on, one unit above | Which side includes equality |
| Time | Last local afternoon and next midnight, including a clock change if relevant | Correct zone and granularity. A local day can be shorter or longer than 24 hours |
| Rounding | Two items whose individual rounded total differs from rounding once | Exact amount in the agreed minor unit |
| Retry after commit | Write succeeds, response is lost, same request repeats | Both return value and number of durable effects |
| Concurrent requests | Pause two operations after the same initial read, then release them in a controlled order | Final state, accepted results and duplicate effects |
| Partial failure | Valid item, invalid item, valid item | Atomic rollback or explicitly allowed partial results |
| Stale responses | New request resolves first, older one last | Which response becomes visible |
| Capacity | Exactly one batch, then one more item | Last item, total count, continuation and termination |
| Compatibility | Original client omits a new option | Existing callers keep their promised result |

These checks depend on the contract. Do not assume retries are idempotent, order is irrelevant or a batch is atomic. State conditional outcomes until the rule is known.

Use fake clocks, controlled promises, fixtures and local substitutes where possible. Avoid timing races based on sleep. A sequential replay does not verify true concurrency. A simulated queue cannot establish live delivery. Name the layer actually exercised. For large datasets, start with a small artificial batch size when the same boundary can be reproduced that way.
