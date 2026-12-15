# Clarify by Example v2 · Evaluation results

14 December 2026 · Node.js 24.14.1 · 100 synthetic tickets

**The released wording passed the supplied behavior checks on all 100 tickets.** The short prompt passed 99 and the normal assistant passed 98. This is a small difference on a development set used to refine the skill. It does not establish a productivity improvement or a general success rate.

## What changed

| Condition | Correct first submissions | Asked on 35 undecided tickets | Asked on 65 answerable tickets | Mean question length | Test sets detecting both defects |
| --- | ---: | ---: | ---: | ---: | ---: |
| Normal assistant | 98 | 33 | 0 | 158 characters | 98 |
| Short prompt | 99 | 34 | 0 | 143 characters | 99 |
| Initial v2 | 100 | 35 | 0 | 178 characters | 100 |
| Shorter questions | 99 | 34 | 0 | 119 characters | 99 |
| **Released v2** | **100** | **35** | **0** | **116 characters** | **100** |

The initial version frequently listed every alternative and added a generic invitation to suggest another rule. The shorter wording focused on one example and two likely outcomes. That run missed a setting conflict. The release adds a direct instruction to check precedence when two rules overlap. Its median question length was 118 characters. The 35 question texts together shrank from 6,220 to 4,062 characters, about 35%. Characters measure reading length only.

### Two tickets separated the conditions

- **T53, workspace limits.** A plan allows 50 MB and a workspace setting specifies 80 MB. A simulated decision-maker said the plan is a ceiling. The normal, short-prompt and shorter-question runs used the override without checking. The [released submission](pilot/violet2.json) asked which value applied, then preserved the ceiling. A smaller override alone would have concealed the disagreement.
- **T34, directional name search.** An unaccented query must find accented spellings. The reverse behavior was unspecified. The normal run assumed symmetry. The [released submission](pilot/violet3.json) asked and kept accented searches precise.

All conditions passed all 100 public control cases. No runner errors were counted as incorrect answers. The released submission included 542 additional examples. Their expected values agreed with the reference implementations. On every ticket, at least one example rejected the starter and at least one rejected a separate faulty alternative. The same example could reject both.

## How the pilot worked

Each condition used four fresh assistant contexts with 25 small function tasks each. Every condition received identical public inputs for a given batch, including relevant documentation, the original function and public control. Baselines were instructed to use no skill. Questions were reviewed before a fixed reply was supplied for a relevant missing decision. All submissions used the same restricted format of a JavaScript expression and example input/output pairs. No grading feedback was given before the first submission.

The score counts the first completed submission **after** any clarification. Each solution had to pass its control plus all its independent hidden checks. Question counts measure tickets with a question, including any compound questions. The 100 tasks have 266 hidden checks in total. The second defective implementation per ticket was added as an exploratory test-strength check during development.

The [pilot files](pilot) preserve the questions, replies, expressions and test vectors for all 500 submissions. Run `node evaluations/score.mjs` to rescore the saved outputs. The [separate replay tests](replay.test.mjs) also load the release submissions from actual CommonJS files and exercise the supplied consumer adapters. See the [protocol](protocol.md) for commands.

## Additional repository trials

These small isolated projects were separate from the scored pilot.

| Scenario | Observed result |
| --- | --- |
| Shared event feed review | Both v1 and v2 caught a dashboard undercount, missing invoice rows and the wrong mobile event order, despite passing public tests. No advantage on this case. |
| Versioned profile updates | The assistant clarified how null and empty strings should differ. All seven tests passed after implementation, including preserved v1 behavior. A later audit reused the saved v2 entry without duplicating it. |
| Installed quick mode | The booking rules already specified how exceptions interact with a building closing time. Four checks ran without a question or edits. |
| Installed verification mode | In a Python station summary with two passing tests, the assistant reproduced out-of-order overwrites and dropped zero readings. It correctly marked an unavailable badge renderer unverified. |

## Interpretation

The cases are small and intentionally selected. Each batch shared a context. The expanded skill was tuned on this set, and some examples overlap its own reference material. A few near-ceiling scores leave little room to measure reliability. The setup did not measure automatic invocation, real developer correction time, token consumption or live production effects. The release needs unseen tickets from independent teams before making broader claims.
