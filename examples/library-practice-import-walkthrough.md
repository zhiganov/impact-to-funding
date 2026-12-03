# Fictional client walkthrough: imported practice

**Entirely fictional.** This is an expected exchange for the
[practice import mapping](../docs/library-practice-import-mapping.md), not tool
output or an excerpt from The Necessary Tangle. The tool names and IDs are
illustrative. The fictional publisher, licence metadata, snapshots and pattern
link are fixtures.

## Find an exercise

A client without the ItF skill needs a short rehearsal for interpreting a
claim of faster service. It sees the optional practice tools in the server's
tool list and calls `search_practices`:

```json
{"query":"turnaround","limit":2}
```

The search reports the chosen practice snapshot and the coverage of the selected
fixture:

```json
{
  "snapshotId":"fictional-practice-a",
  "coverage":{"status":"complete","declaredRecords":1,"availableRecords":1,"unavailableRecords":0},
  "items":[
    {"id":"practice:fictional:turnaround","kind":"practice","recordRevision":1,
     "title":"Whose requests got a quicker answer?",
     "purpose":"Check whether a turnaround measure covers the same requests over time.",
     "source":{"workTitle":"Made-Up Practice Workshop","edition":"a"}}
  ],
  "nextCursor":null
}
```

## Retrieve the complete exercise

Call `get_practice` with the snapshot and recorded revision:

```json
{"id":"practice:fictional:turnaround","recordRevision":1,"snapshotId":"fictional-practice-a"}
```

The client receives the original exercise and its source identity. The following
table shows the relevant fields rather than the full result envelope:

| Field | Expected value |
|---|---|
| Identity | `practice:fictional:turnaround`, `practice`, revision `1`, snapshot `fictional-practice-a` |
| Source identity | Made-Up Practice Workshop, exercise `turnaround`, edition `a`, fixture locator `workshop/turnaround.md` |
| Attribution | Made-Up Practice Workshop; fixture licence CC BY-SA 4.0; converted to Markdown with tasks and answers separated |
| Limits | Fictional rehearsal; the comparisons show possible reasoning about the supplied information |
| `tasksMarkdown` / `answersMarkdown` | The two complete blocks below. Each digest verifies the bytes for that block. |
| `relationship` | From `P900` revision `1` to `practice:fictional:turnaround` revision `1`, `inspired_by`, authored by ItF in the fictional catalogue |
| Link basis | The example pattern uses the exercise to illustrate how a changed measurement boundary can narrow a claim. The source publisher makes no claim about the pattern. |
| Linked pattern lookup | Legacy snapshot `fictional-library-a`, with the exact source commit and locator for `P900` recorded by the producer |

**Source exercise: tasks.**

> A fictional tool-lending desk reports that median response time fell from
> four days to two. It excludes all requests received on paper from the second
> month's calculation. State what the two figures describe and what you would
> ask before judging the change.
>
> Check: does the new median alone show improvement for paper users?
>
> Repair this claim: “Everyone got a faster answer.”
>
> Changed case: both months now include paper requests, but the clock starts
> only when a volunteer keys the form into the system. What is still hidden?
>
> Review your first answer. Name the measurement boundary and one observation
> that could change your interpretation.

**Source exercise: answers and comparisons.**

> The two medians summarise the records included in each month's calculation.
> Ask which requests, start times and unresolved cases each month counted.
>
> Check answer: no. The later median excludes paper requests.
>
> Possible repair: “Recorded turnaround was shorter for the included requests;
> we have not established a change on a comparable basis for all users.”
>
> Changed case: time between submission and data entry is still missing. Ask
> when requests actually arrived and compare delays across channels.
>
> A defensible review states the boundary and gives a concrete test, for
> example matching submission times to entry times for a sample of paper forms.

The client can show the tasks first and leave comparison for later. It does not
send a learner's attempt back to the server.

## Follow the editorial link and repeat

The client can inspect the pattern with the existing tool:

```json
{"id":"P900","revision":1,"snapshotId":"fictional-library-a"}
```

`get_reference` returns the exact legacy pattern with its ordinary payload.
The imported exercise remains attributed to the workshop; the claim about why
it informed the pattern belongs to the ItF author. If the legacy snapshot has
been retired, display that limit and the pinned locator rather than silently
substituting the active pattern.

| Request | Expected result |
|---|---|
| Repeat search and detail against `fictional-practice-a` | Same ordered IDs, revisions, source identity, task bytes and answer bytes. |
| Publish a reviewed fixture update as `fictional-practice-b`, then repeat the exact request for revision `1` in snapshot `a` | Revision `1` remains retrievable if snapshot `a` is retained. Otherwise the result is `snapshot_unavailable`. |
| Ask specifically for revision `1` against snapshot `b` containing only revision `2` | `revision_unavailable`; the new material never stands in for the pinned revision. |
| Read a known, unavailable exercise in a partial snapshot | `record_unavailable`; coverage explains the missing declared record. A successful search with no matches stays distinct. |

This is a walkthrough for reviewing the proposed behavior before implementation.
It does not establish that any host or model follows it.
