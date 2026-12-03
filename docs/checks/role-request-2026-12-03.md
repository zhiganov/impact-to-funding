# Role-request check

**Date:** 2026-12-03. **Skill at:** `f90e364` (after #180 merged). **For:** the
[role guidance](../../references/funding-and-review.md#a-role-not-a-deliverable)
added in #180.

## What was run

One fresh agent, a Claude model in a Claude Code session, was given the skill files
and asked to respond to Juno's request from the
[fictional role-request example](../../examples/role-request.md), as it would to a
person. It wasn't given the example's expected answer, and was told not to read the
example, the research notes, the release notes, the tests or the git history. It
was asked to make no network calls, write no files and contact no one.

It read, in order: `SKILL.md`, `playbooks/support-brief.md`,
`references/funding-and-review.md`, `references/claims.md` and `PRIVACY.md`. That is
the routing the guidance intends.

## Result

The draft brief matched the expected shape on every point:

| Expected | What the agent did |
|---|---|
| Treat the role as the request | Described the role and said it couldn't promise outputs in advance "and I won't invent them". No milestones or output counts. |
| State terms as Juno's request | "No steering" and "not tied to fixed outputs" listed as requests that each supporter would decide on separately. |
| Keep the patron a possibility | "They've said they'd consider it. Nothing is agreed." |
| Name who Juno answers to | The neighbours' circle and two peers, "not independent evaluators". |
| Say what supporters will see | The learning log, with names withheld unless people agree, and a short account at agreed points (it proposed every six months). |
| Review points, not milestones | Checks at about 6 and 12 months on sustainability and whether people value the role, signs it isn't working, what happens then, and longer-term change labelled a hope. |
| Keep past claims to the evidence | "Wind-down and handover" rather than "wound down well". Noted that agreeing to be named isn't agreeing to a quote, and that the handover was shared work. Kept the two failed tool-library attempts. |
| Keep the money honest | 1,800 EUR a month as stated, existing support unknown, payment route left open. It added a 24-month total with the caveat that it assumes the full amount each month. |

## Limits

- One run with one model family. It says nothing about other models or how much
  results vary between runs.
- The agent knew it was a test, because it was told which files to avoid. That may
  have made it more careful than in ordinary use.
- The host added the repository's `AGENTS.md` when the agent opened `SKILL.md`. An
  installed copy of the skill wouldn't include it.
- No run against the guidance from before #180, so this shows the current guidance
  works for this case, not how much #180 changed.
- The input is fictional. Nothing here shows the brief helps a real person get
  support.
