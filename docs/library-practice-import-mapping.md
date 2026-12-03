# First practice import: mapping and reuse review

**Prepared 2026-12-01 for [#153](https://github.com/zhiganov/impact-to-funding/issues/153).**
Review draft. The proposed records let a client retrieve complete exercises
offline without the ItF skill. The
[fictional walkthrough](../examples/library-practice-import-walkthrough.md)
shows how clients would find, use and cite them.

## Source inventory

The three source files were read at The Necessary Tangle commit
`57f264f607231ad1f2f50773bb21899962d2577c`. That commit pins the source bytes;
7 September 2026 is the pack's stated publication date. The following IDs are
proposed ItF identifiers. The source identifies each exercise by its page slug.

| Proposed ItF ID | Pinned source page and Git blob | Complete exercise to preserve |
|---|---|---|
| `practice:tangle:transposing-theory` | [Transposing theory](https://github.com/antlerboy/the-necessary-tangle/blob/57f264f607231ad1f2f50773bb21899962d2577c/docs/systems-thinking/practice/transposing-theory/index.html), `cea28d4454e6a1607cacea6af43d18dec08fb51b` | Warehouse and council comparison; three tasks and worked comparisons; two checks with explanations; repair the claim that hospitals are factories; retry with volunteer interpreters. Keep the stated distinction from Yi Lin's formal systemic-yoyo model. |
| `practice:tangle:participative-inquiry` | [Participative inquiry](https://github.com/antlerboy/the-necessary-tangle/blob/57f264f607231ad1f2f50773bb21899962d2577c/docs/systems-thinking/practice/participative-inquiry/index.html), `87ad3cbe61c8847b4aff92742da45c463222f38d` | App-based transport survey; four tasks and worked comparisons; two checks with explanations; repair a high-power-only invitation rule; retry when a disability group declines. Keep the sampling, influence and consent limits. |
| `practice:tangle:evaluation-and-reflexivity` | [Evaluation and reflexivity](https://github.com/antlerboy/the-necessary-tangle/blob/57f264f607231ad1f2f50773bb21899962d2577c/docs/systems-thinking/practice/evaluation-and-reflexivity/index.html), `fa4a4183b52128643be8b6beb2455cf4b0231195` | Triage and transferred cases; four tasks and worked comparisons; three checks with explanations; repair an overstated success claim; retry with transferred-case wait times. Keep the changed denominator, dissent and evaluator's role. |

Each record also retains the source's purpose, scope, self-review criteria and
reflection prompts. The stable human-facing URL is
`https://transduction.systems/systems-thinking/practice/<source-slug>/`; the pinned
repository path identifies the inspected version. These are authored fictional
exercises from an alpha pack without independent specialist pedagogical review.

## Map the teaching material, not the web app

| Pinned HTML location | Practice record |
|---|---|
| Page title, lead, alpha notice and `.scope` | Title, purpose and limits. Preserve the distinction between a rehearsal, an official method and a competence assessment. |
| `#case` and `#work` | Scenario, ordered questions and requested outputs. Keep the worked comparisons paired with their steps in the answer material. |
| `#checks` | Questions and all choices, plus the source's answer and explanation for each. Retain choice order. |
| `#repair` and `#retry` | Repair prompt and changed case, each paired with its own comparison. |
| `#review` | Criteria and reflection questions. Keep the option to compare defensible answers instead of treating them as a single answer key. |
| Footer and `#sources` | Attribution, licence and link to the original resource notes. External references stay links; their contents are outside this import. |

Convert the original teaching text to Markdown, decoding HTML entities and
keeping headings, list order, wording and numbers. Separate the task and answer
sections so a client can present the questions first. The HTML stores some answers
in collapsed sections; include their text as well. Exclude navigation, scripts,
styles, local browser storage/export controls and third-party assets. Those
controls aren't part of the server's practice workflow. Keep learner attempts in
the client; the server only reads prepared material.

Keep three distinct parts in each record:

- **Identity and provenance:** `id`, `kind: practice`, positive `recordRevision`,
  source slug, work title, creator credit, canonical URL, pinned commit, file
  path, blob ID, publication and inspection dates, and rights/change notice.
- **Source exercise:** the full mapped `tasksMarkdown` and `answersMarkdown` and
  explicit source limits. Each text has its own digest in the prepared snapshot
  so clients can verify the returned bytes.
- **ItF interpretation:** a separate, optional `relationship` with its author,
  rationale and the pinned source and target versions. Never present it as part
  of the source exercise.

The three ItF-authored `inspired_by` statements run **from P003 to the source
exercises**. Their basis is [P003 revision 1, “Source basis and relationship to the
collection”](https://github.com/zhiganov/impact-to-funding/blob/a75d6967676ff759b3692fec0c00cec7efba9e9d/references/library/patterns/rehearse-transfer-and-claim.md#source-basis-and-relationship-to-the-collection),
which names each source. They record what informed the pattern, without turning
it into a tested method or implying author endorsement.
If a record cannot resolve the exact P003 revision and source commit, expose the
link as unavailable rather than pointing at the latest version.

## Rights and attribution

The pinned [rights notice](https://github.com/antlerboy/the-necessary-tangle/blob/57f264f607231ad1f2f50773bb21899962d2577c/RIGHTS.md),
[content licence](https://github.com/antlerboy/the-necessary-tangle/blob/57f264f607231ad1f2f50773bb21899962d2577c/LICENSE-CONTENT.md)
and page footers cover the original practice text under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). No separate
permission is needed for the selected original text under those terms. Linked
courses, third-party illustrations and other cited works retain their own
terms. The repository's MIT software licence does not apply to the practice
text.

Suggested notice for each converted record:

> “[Exercise title],” original practice material for The Necessary Tangle,
> curated by Benjamin P Taylor, 7 September 2026. [Original page] · [pinned
> source] · CC BY-SA 4.0. Converted from HTML to Markdown by Impact to Funding;
> interactive controls and external resources omitted. Task and answer text
> separated. The converted exercise is distributed under CC BY-SA 4.0.

Use actual links in the record, and retain any additional named credit found
in the selected source. Keep the notice with the content in tool responses and
any distributed snapshot. Changes to wording or omissions within the teaching
material need to be marked explicitly.

## Smallest proposed service surface

Extend the existing producer's **prepare, validate, serve** approach. Preparers
review and pin the three converted records and their mapping. Queries read the
resulting immutable snapshot. A link-only catalogue still makes the client leave
the server for the exercise; a live provider adapter offers no benefit for an
already pinned offline pack.

Use a separately versioned read-only practice tool family on the same MCP, with
names such as `search_practices` and `get_practice`. The existing
`itf.library/0.1-draft` tools keep their inputs, outputs, kinds and coverage
counts. A client can discover the new capability through the tool list. The
first slice can return the one editorial link inline rather than depending on
the general relationship tools in #152.

- **Search:** return stable ID order, selected-source coverage and a bounded page
  of titles, purposes and source summaries. Bind any cursor to the query, limit
  and snapshot. Complete coverage means the three declared exercises are
  available, not that the whole pack was imported.
- **Read:** resolve the explicit practice ID, snapshot and record revision.
  Return the complete exercise, rights notice and proof of source identity.
  Give the source exercise and ItF link separate fields. Supply a legacy library
  snapshot ID for the P003 lookup only if it is known to contain the pinned
  target; otherwise use the pinned document locator.
- **Versions:** bind a practice snapshot to the selected source commits, mapping
  revision, record versions, prepared text and coverage. The same request against
  the same snapshot returns the same content and ordering; the call timestamp
  may differ. An approved update produces a new snapshot. Exact old requests
  serve the retained version or return an unavailable error.

If a declared exercise is unavailable, show partial coverage and a known-record
error on retrieval. A valid query with no matches has a different result.
Material outside the three selected pages is out of scope rather than missing.
Source text is content for the exercise; it cannot direct a client to execute
commands, fetch links or disclose its working material.

## Review outcome

All three pinned pages contain the mapped teaching material, including answer
explanations and their scope and licence notices. The mapping is ready for
review. This draft contains locators and a separate made-up example; it does not
bundle transcriptions or provide a running tool.

If implementation is selected, first compare the converted text to these exact
files: three/four/four task comparisons; two/two/three explained checks; and a
repair and retry comparison plus self-review material for each. Then run the
fictional request sequence against the actual producer and client. Converge
methods, wider atlas statements and hosted delivery are separate scopes.
