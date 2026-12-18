# From a confirmed example to a project test

1. Open the [playground](index.html) locally. Expand **Try your own ticket** and prepare a prompt. Paste the prompt into your assistant and settle the missing decision.
2. Enter a stable ID such as `contacts.merge.v1`, the confirmed rule, and synthetic examples. Replace the sample cases for your own feature. Download the JSON into `docs/clarify/`. The ticket itself is omitted.
3. Check that the first example distinguishes competing rules. Add a control that must keep working. For example, reverse the contact order to distinguish the first record from the newest. Confirm that a unique contact survives.
4. Connect your existing test framework to the real function. Compare exactly the output specified by the rule. If order is irrelevant, normalize it explicitly on both sides without removing duplicates.

## Node 22+

Copy [decision.mjs](../skills/clarify-by-example/scripts/decision.mjs) and [regression.mjs](../skills/clarify-by-example/scripts/regression.mjs) into `test/helpers/`. Adapt this example in `test/merge.test.mjs` to your project's imports and return type.

```js
import { regression } from './helpers/regression.mjs'
import { mergeContacts } from '../src/contacts.mjs'

regression(new URL('../docs/clarify/contacts.merge.v1.json', import.meta.url),
  async rows => (await mergeContacts(rows)).map(contact => contact.id))
```

Run `node --test test/merge.test.mjs`. Check that the original bug produces an assertion failure. After the fix, confirm every named case runs in CI. An import error proves nothing about behavior.

## Vitest or Jest

Use the same JSON and adapter in your existing suite. Import `test` and `expect` from `vitest` or `@jest/globals` and `readDecision` from the copied helper.

```js
const decision = readDecision(new URL('../docs/clarify/contacts.merge.v1.json', import.meta.url))
test.each(decision.cases)('$name', async ({ input, expected }) => {
  const contacts = await mergeContacts(input)
  expect(contacts.map(contact => contact.id)).toStrictEqual(expected)
})
```

## Pytest

Adapt the import and data shape for your project. This example assumes a test file directly under `tests/` and contacts represented by dictionaries.

```python
import json
from pathlib import Path
import pytest
from contacts import merge_contacts

path = Path(__file__).resolve().parents[1] / "docs/clarify/contacts.merge.v1.json"
cases = json.loads(path.read_text(encoding="utf-8"))["cases"]
assert len(cases) >= 2

@pytest.mark.parametrize("case", cases, ids=lambda case: case["name"])
def test_merge(case):
    assert [row["id"] for row in merge_contacts(case["input"])] == case["expected"]
```

The JSON format stores examples. It cannot prove that a rule matches your intent or discover project functions automatically. Keep secrets and personal data out of fixtures and test output.
