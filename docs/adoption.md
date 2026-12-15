# Getting from a first try to a second ticket

15 December 2026 · Research and launch plan

**Start with developers reviewing a small AI-generated fix.** Give them a way to catch a plausible misunderstanding in one minute. A reviewer can reuse the exact input in a pull request, and a product owner can settle it without reading code.

## Evidence and limits

| Signal | Product decision |
| --- | --- |
| In the [2025 Stack Overflow survey](https://survey.stackoverflow.co/2025/), 66% cited AI solutions that were close but incorrect as a frustration. The survey did not measure this skill. | Lead with a wrong implementation that passes an obvious test. Reverse the upload to expose it. |
| [Developers discuss asking for questions before starting](https://www.reddit.com/r/ClaudeAI/comments/1wogcwa/ask_me_any_questions_before_starting/). [Another discussion](https://www.reddit.com/r/ClaudeAI/comments/1xrtmvs/asking_claude_what_do_you_need_to_know_before/) illustrates how familiar that prompt already is. These are anecdotes. | Give away a small prompt. Show when the installed version can resolve a decision from local evidence and skip the interruption. |
| [Grill Me](https://github.com/mattpocock/skills/blob/main/docs/productivity/grill-me.md) explores a plan through multiple rounds. [ClarifyCodeBench](https://arxiv.org/abs/2607.00711) evaluates the efficiency of clarification. [SWE-Clar](https://arxiv.org/abs/2610.31854) evaluates understanding separately from delivery. Neither benchmark evaluates this project. | Focus on a single ambiguous behavior and a test that can fail. Measure unnecessary questions and correctness separately. |
| The [local pilot](../evaluations/RESULTS.md) found a one-ticket difference between this skill and a short prompt. | Run a fresh comparison on unseen tickets before claiming better results. Publish misses and where plain prompting works equally well. |

## What we tested

GitHub CLI installed the private v2.0.0 release into four isolated Windows projects. Codex, Cursor and GitHub Copilot used `.agents/skills/clarify-by-example`. Claude Code used `.claude/skills/clarify-by-example`. This verifies file placement. Automatic activation, model behavior and host-specific permissions need separate in-editor testing.

The [browser demo](index.html) runs six possible decisions across three tickets. Chrome checks covered phone and desktop widths, prompt copying, correct pass/fail pairs and absence of network requests. The demo is deterministic. It cannot measure model reliability.

## Private pilot

GitHub reported zero recent views and clones at the initial check. This new private repository has no useful adoption baseline yet. The [traffic report](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository) covers a rolling 14 days. Downloads and clones cannot establish active use.

1. Invite five authorized testers who work with imports, reports or checkout logic. Include a reviewer and someone who writes tickets. Use synthetic data first.
2. Ask each person to choose a demo rule, then try one unresolved ticket and one with a documented rule in an approved project. Record whether setup worked, time to a useful check, unnecessary questions, and whether the check exposes a plausible bug.
3. Compare against the short prompt on comparable unseen tasks in fresh sessions with the same model and tools. Alternate which condition goes first. Have a reviewer who cannot see the condition grade the expected result against a rule fixed beforehand.
4. After seven days, ask whether they used it again without prompting. Count people who tried, succeeded and returned separately. Collect only voluntary anonymized feedback. Exclude maintainer checks.
5. Use three unassisted repeat users out of five as a working target for another pilot. This is a design threshold, not a statistically reliable estimate. If installs fail, fix setup. If checks are weak, add the anonymized failures to a new holdout set. If people prefer the short prompt, keep it prominent.

[Open the optional feedback form](https://github.com/Afnan-0206/clarify-by-examples/issues/new?template=first_try.md)

## Public launch checklist

Keep these steps on hold while the repository is private.

- Confirm ownership and reuse terms, review the entire history and assets for confidential content, and get explicit approval for public visibility. See [GitHub's licensing guide](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).
- Once approved, test an anonymous download. Serve the standalone demo from an approved static site and put its URL in the project About field. Keep the ZIP for offline use.
- Keep the `agent-skills` topic, standard directory and tagged releases. Run [GitHub skill validation](https://cli.github.com/manual/gh_skill_publish) with `gh skill publish --dry-run`. Current validation recommends license metadata.
- After public access is confirmed, test `npx skills add Afnan-0206/clarify-by-examples --skill clarify-by-example --list` and the actual install in a clean project before adding that route to the README. The [skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) is optional. [Skills.sh](https://www.skills.sh/docs/faq) describes discovery through aggregate installation telemetry. GitHub CLI downloads alone cannot establish a listing there.
- Share one worked example with a relevant developer community that allows self-promotion. Disclose authorship and ask for counterexamples. Review referrals and feedback after one week. Choose follow-up topics from actual failures.

### Draft introduction for an approved launch

> Two implementations pass the same test. A is newer than B and comes first in the file. Both “keep first” and “keep newest” return A. Now reverse the file. Which record should survive?
>
> I built Clarify by Example to find that second input before a coding assistant commits to a rule. Try the offline demo or paste the short prompt in the [README](https://github.com/Afnan-0206/clarify-by-examples). What is a small change in input that exposed a bug in your project?
