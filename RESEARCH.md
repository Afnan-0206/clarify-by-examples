# Why clarify a requirement with an example?

A coding assistant can often find the rule in a project. When it cannot, showing two different results for the same input lets a developer settle the decision quickly. The selected example then gives reviewers a way to catch a plausible implementation that solves the wrong problem.

## What the evidence supports

Among 12,687 respondents to the 2026 Stack Overflow question on late discovery, 9,968 reported finding important context after work had begun at least sometimes. Of those 12,687, 4,503 said this happened often or very often. In a separate question, 63.2% reported incomplete information as an obstacle and 60.9% reported important knowledge held by people. These responses overlap. [Knowledge survey data](https://survey.stackoverflow.co/2026/knowledge/data) and [sampling method](https://survey.stackoverflow.co/2026/methodology).

In a separate single-choice question, unclear priorities or requirements led at 16.6% of 18,214 answers. That is a plurality. Atlassian identified finding information as the biggest source of friction in its own survey. These findings favor checking project evidence before interrupting the developer. [Stack Overflow work data](https://survey.stackoverflow.co/2026/work/data) and [Atlassian developer experience report](https://www.atlassian.com/blog/development/developer-experience-report-2026).

Verification is already common. Among 13,162 respondents, 76.5% reported running an AI answer locally and 63.9% comparing it with project context. The product opportunity is to give those checks a precise target. [AI survey data](https://survey.stackoverflow.co/2026/ai/data).

## How this changes the workflow

| Evidence | Design decision |
| --- | --- |
| [Developers describe sparse tickets and reliance on a single expert](https://www.reddit.com/r/ExperiencedDevs/comments/1fvncig/) and [others describe tracing old decisions through commits and tickets](https://news.ycombinator.com/item?id=46726249). | Inspect applicable tests, callers and project rules. Ask only for what remains unknown. |
| [Repeated clarification can stall work](https://www.reddit.com/r/ClaudeAI/comments/1gwtu3t/). [A developer describes the cost of revising a long specification](https://news.ycombinator.com/item?id=45935925). | Start with one decision. Allow clear tasks to proceed directly. |
| [GPUStack users expected all matching rows across pages](https://github.com/gpustack/gpustack/issues/6013). [An eLabFTW export omitted bookings on the final day](https://github.com/elabftw/elabftw/issues/6411). | Design examples where outputs differ. One page or a mid-month timestamp would conceal these bugs. |
| [An Apache JMeter report specifies inclusive dates and identical endpoints](https://github.com/apache/jmeter/issues/6609). | Reuse an already specified outcome as a regression check. Asking again would waste time. |

These examples illustrate failure modes. They cannot establish how frequently each occurs.

## Alternatives and limits

[GitHub Spec Kit](https://github.com/github/spec-kit/blob/main/templates/commands/clarify.md) already supports targeted clarification. [Anthropic feature-dev](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/feature-dev/commands/feature-dev.md) already explores code before asking. [Example Mapping](https://cucumber.io/docs/bdd/example-mapping/) and [an existing agent implementation](https://github.com/vnovakovits/claude-skills/blob/main/plugins/engineering-practices/skills/example-mapping/SKILL.md) connect examples to requirements. The practical bet here is that carrying one distinguishing input through investigation, a short decision and verification adds enough value to justify a dedicated skill.

[Ask or Assume?](https://aclanthology.org/2026.findings-emnlp.15/) reports improved performance in some controlled setups with simulated users. Its results vary by model and prompting. [ReqClarifyBench](https://arxiv.org/abs/2610.13022) also cautions that stronger clarification need not produce a better specification. Neither study measures this skill.

The [synthetic pilot](evaluations/RESULTS.md) compares it against ordinary coding and a short prompt. The [evaluation protocol](evaluations/protocol.md) describes how to repeat the comparison with unseen tickets and reviewer time measurements. There is no measured productivity claim here.
