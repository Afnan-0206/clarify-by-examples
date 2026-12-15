# Locating the missing decision

When the ticket omits a rule, use one relevant pattern to search for evidence first.

| Ticket phrase | Evidence to inspect | Input that forces a choice |
| --- | --- | --- |
| Remove duplicates | Unique key, normalization, merge logic, dependent IDs | Same key, two names, newer row first. Which identity and fields survive? |
| Retry three times | Caller settings, public docs, attempt counter | A service succeeds only on call four. Does the request succeed? |
| Sort by priority | Secondary sort in other views, pagination contract | B then A at equal priority. Which appears first? |
| Support partial updates | Parser, schema, existing clients | Existing nickname “Sam”, field omitted vs explicit null. Which clears it? |
| All matching items | Filters, selection state, page loading, access scope | A match on another page and an excluded row. Which IDs are affected? |
| End of month | Input granularity, business zone, query callers | Last afternoon of the month and the following midnight. Which appears? |
| Apply discount | Amount units, calculation sequence, examples | A basket meets the threshold before a coupon only. Does it qualify? |
| Notify on change | Event type, transaction boundary, deduplication key | Repeat the same event after success. How many messages are delivered? |
| Apply an exception | Parent rule, local setting, precedence and fallback | An organization defaults to 14 days and one team requests 30. Which duration actually applies? |

## Test precedence before accepting an apparent default

Try a local value on each side of the broader setting as well as the absent case. A smaller number can satisfy both “replace” and “take the minimum.” A larger one can separate them. Check whether the broader rule is a default, a ceiling or a floor. Names alone rarely settle it. Ask only when the difference matters and the project gives no answer.

Look for the same trap when exclusions and inclusions overlap, a failed job is still being retried or multiple discounts apply. For a directional rule, swap the roles. An import accepting a legacy format says nothing by itself about what the export should emit.

## When local sources disagree

Check for different scopes before asking. A date-only picker may include the final day while the shared timestamp query uses an exclusive end. A new product decision can supersede a legacy test. A test of a different API version may have no bearing on the change.

If a conflict survives, cite the two specific facts, present a single case and name the consequences. Keep code observations and product intent separate. An implementation and the test copied from it may represent only one interpretation.

If there is no shared premise yet, settle the upstream decision first. A question about the winning record is premature when the two records might represent different people.
