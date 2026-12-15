# One range, two consumers

**Request** — Review a patch to include the selected end day in a report. The patch adds a day to the upper limit in a shared timestamp query.

**Illustrative evidence** — The date picker labels both days as included. The report uses UTC. The shared query uses an exclusive upper bound. A separate sync worker submits adjacent precise timestamp windows to that same query.

**Impact** — The picker and worker have different input types. Shifting the shared limit also changes the worker. The contracts are compatible when the picker supplies the next UTC midnight and the query keeps the exclusive cutoff.

| Caller | Input | Observable check |
| --- | --- | --- |
| Picker | March 1–31 | March 31 at 14:00 is included |
| Picker | Same selection | April 1 at midnight is excluded |
| Worker | March 31 at 10:00 up to 11:00 | An event at 11:00 is excluded |
| Worker | Adjacent window starting at 11:00 | The event appears exactly once across both windows |

**Example review finding** — Moving the upper bound in the shared query also extends sync windows by a day. The 11:00 event would be delivered twice. This is inferred from the proposed change. Run the adjacent-window check to confirm. Keep the date conversion at the picker boundary.

A picker-only test could pass with the proposed patch. The worker check distinguishes the patch from a caller-specific conversion. A review request ends with the finding unless the user also requested implementation.
