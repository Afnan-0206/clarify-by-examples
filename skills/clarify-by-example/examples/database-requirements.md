# Customer records with the same email

**Request** — Deduplicate customers in the import preview.

**Assumed project facts for this example** — The importer groups by exact email within each account. Timestamps are UTC. The preview returns whole customer rows. No winner rule is documented. No stored records should be edited.

| ID | Account | Name | Email | Updated |
| --- | --- | --- | --- | --- |
| 102 | A | Rahul Kumar | rahul@example.com | March 3 |
| 101 | A | Rahul | rahul@example.com | January 9 |
| 103 | B | Rahul | rahul@example.com | March 4 |

**Ask** — “In account A, Rahul and Rahul Kumar have the same email. Should the preview keep 101 with the January update, keep 102 with the March update, or handle them another way?”

**Answer** — Keep the most recently updated whole row. For equal timestamps, keep the smaller ID.

**Acceptance checks**

- Preview the rows above. Expect IDs 102 and 103 exactly once, with the March 3 name on 102. Record 103 belongs to another account.
- Reverse the input. Expect the same two rows. An implementation that keeps the first input now fails.
- Give 101 and 102 identical timestamps. Expect 101 and 103. Repeating the preview with its own output leaves the rows unchanged.

A preview decision does not grant permission to delete persistent records. For a real merge, check references, field conflicts and recoverability before proposing writes. If “original” refers to creation time, obtain that evidence separately. An update time alone cannot prove creation order.
