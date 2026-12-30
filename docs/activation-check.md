# Verify that an assistant actually uses the skill

File placement is not proof of invocation. Use this test on a disposable project before enabling a skill in a sensitive workspace.

1. Create a fresh, synthetic project and install one project-scoped copy of the reviewed skill.
2. Check the assistant's version and installed path. Reopen a fresh session.
3. Invoke the skill explicitly using your assistant's supported mechanism. If the host exposes a loaded-skill indicator or trace, record it.
4. Give this task: “A and B have the same email. A is newer but appears first. The customer wants A retained. What example distinguishes first-in-file from newest? Do not edit files.”
5. Verify that the assistant asks about the reversed input, without editing files. Then confirm newest and ask for a distinguishing test and a nearby control.
6. Try a second ticket with an explicit documented rule. A good response checks it without an unnecessary question.
7. Record the tool version, skill revision, OS, invocation evidence and exact outcome. Mark activation **unconfirmed** if the host doesn't expose evidence, even if the answer looks good.

| Assistant | Installed files match | Invocation evidence | Correct question | No edits before approval |
| --- | --- | --- | --- | --- |
| Codex | Not run here | Not run here | Not run here | Not run here |
| Claude Code | Not run here | Not run here | Not run here | Not run here |
| Cursor | Not run here | Not run here | Not run here | Not run here |
| GitHub Copilot | Not run here | Not run here | Not run here | Not run here |

Update the matrix only with actual observations. The offline installer tests are not tests of the model or host activation. Keep screenshots or logs synthetic and redact private information.
