# Review a saved decision

This repository runs the export tests on Windows and Linux. On pull requests it also reads the original export JSON from the base commit and tests the proposed function against it. A changed expectation in the PR cannot by itself make an incompatible export pass. A new fixture has no baseline yet.

Reproduce locally from the repository root with `node tools/review-export.mjs <full-base-sha>` after fetching the base branch. The script reads only the named JSON file from that commit. Test code runs from the checkout. Review changes to test helpers and workflows like any other code.

## Use in another repository

1. Follow the [decision guide](../skills/clarify-by-example/references/decisions.md) and add the test to your regular CI command.
2. Adapt [review-export.mjs](../tools/review-export.mjs) to the path and function for each rule. Copy the pull request step from [Checks](../.github/workflows/checks.yml) with checkout history enabled.
3. For a deliberate change, explicitly version the new contract. In the migration PR explain the changed example and update the baseline step to check the still-supported version or retire the obsolete check with review. Keep coverage for unchanged behavior.

Installing a skill never adds workflows or enables branch protection. These checks cover only the functions wired to them.
