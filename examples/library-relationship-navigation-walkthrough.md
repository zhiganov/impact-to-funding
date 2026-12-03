# Fictional client walkthrough: relationships and sources

**Design draft for [ItF #152](https://github.com/zhiganov/impact-to-funding/issues/152).**
The catalogue, source and responses below are fictional. The three proposed tools
illustrate the [relationship assessment](../docs/library-relationship-navigation-assessment.md).
They have no adopted application contract. The examples show selected application
fields; no server returned these results.

## The question

A client without the ItF skill is considering a library pattern about getting
people to respond to alerts. It asks: **Which case challenges this pattern, who
made that connection, and what did they actually inspect?**

In the fixture, three notes are readable from `fictional-rel-library-a`:

| Record | What the note says |
|---|---|
| P900 revision 1, pattern | A timely alert and a staffed rota may be enough to get a repair request acted on over the weekend. ItF presents this as a candidate. |
| C900 revision 1, case | The fictional Alder Repair Desk says its weekend requests arrived and someone was on duty. Several requests waited until Monday. The desk says the duty worker needed a weekday approver. |
| L900 revision 1, lens | Ask who can act after hours, and who carries the cost of waiting. The lens offers questions for inquiry. |

The client first reads the full P900 note using the existing `get_reference`
contract:

```json
{"id":"P900","revision":1,"snapshotId":"fictional-rel-library-a"}
```

The proposed family uses `fictional-rel-a`. That snapshot binds the authored
relationship and source mapping (`fictional-map-1`) to `fictional-rel-library-a`.
The client discovers the three optional tools through the server's tool list.
It needs no graph UI or skill instructions to use them.

## Find incoming relationships

The client calls `search_relationships`. Incoming means the anchor is `to`.

```json
{"anchorId":"P900","anchorRevision":1,"direction":"incoming","limit":1,"snapshotId":"fictional-rel-a"}
```

The response shows an authored challenge with its direction and exact endpoints:

```json
{
  "status": "ok",
  "snapshotId": "fictional-rel-a",
  "librarySnapshotId": "fictional-rel-library-a",
  "mappingRevision": "fictional-map-1",
  "coverage": {
    "relationships": {"status":"complete","declared":2,"available":2},
    "sources": {"status":"complete","declared":2,"available":2}
  },
  "data": {
    "items": [
      {
        "id": "R900",
        "relationshipRevision": 1,
        "from": {"id":"C900","recordRevision":1},
        "to": {"id":"P900","recordRevision":1},
        "relation": "challenges",
        "scope": "Whether a timely alert and staffed rota suffice for weekend repairs"
      }
    ],
    "nextCursor": "opaque-fixture-cursor"
  }
}
```

Coverage counts the declarations in the prepared mapping. It says nothing about
all possible links or sources. Pagination orders matches by relationship ID.
The client repeats the query with the cursor:

```json
{"anchorId":"P900","anchorRevision":1,"direction":"incoming","limit":1,"snapshotId":"fictional-rel-a","cursor":"opaque-fixture-cursor"}
```

The second page returns R901, **L900 revision 1 `complements` P900 revision 1**,
with `nextCursor: null`. A different direction, filter or limit rejects the
cursor. An outbound search on P900 returns no matches in this mapping. A lens
that complements a pattern doesn't corroborate the case that challenges it.

## Inspect the challenge

The client calls `get_relationship` using the returned relationship revision:

```json
{"id":"R900","revision":1,"snapshotId":"fictional-rel-a"}
```

Its `data.relationship` is:

```json
{
  "id": "R900",
  "relationshipRevision": 1,
  "from": {"id":"C900","recordRevision":1},
  "to": {"id":"P900","recordRevision":1},
  "relation": "challenges",
  "scope": "Whether a timely alert and staffed rota suffice for weekend repairs",
  "author": {"name":"ItF fixture editor","role":"library_editor"},
  "status": "candidate_interpretation",
  "rationale": "The desk reports that requests reached a staffed rota yet went unanswered until an approver returned. This challenges the assumption that staffing and notice suffice in this setting. The account does not isolate the effect of approval or compare rotas.",
  "basis": [
    {
      "record": {"id":"C900","recordRevision":1},
      "anchor": "weekend-observations",
      "sourceRefId": "SR900"
    }
  ]
}
```

The challenge is the editor's interpretation of the case. The source publisher
made the underlying report. A client can read the exact case note using
`get_reference` with `fictional-rel-library-a` and C900 revision 1.

## Inspect the source for this statement

The client calls `get_source`:

```json
{"id":"SR900","snapshotId":"fictional-rel-a"}
```

Its `data.source` is:

```json
{
  "id": "SR900",
  "record": {"id":"C900","recordRevision":1},
  "anchor": "weekend-observations",
  "role": "publisher_reported_learning",
  "work": {
    "title": "Alder Repair Desk season note",
    "author": "Alder Repair Desk",
    "publisher": "Alder Repair Desk",
    "revision": "edition-2",
    "publishedOn": "2026-08-12",
    "locator": "https://example.org/alder/season-note/edition-2#weekend-observations"
  },
  "inspectedOn": "2026-11-20",
  "inspectedMaterial": "The weekend observations and the note's limitations section. No underlying logs or external evaluation were inspected.",
  "accessAtInspection": "public",
  "rights": "Public reading was observed at inspection. Permission to redistribute the report was not established.",
  "limits": "The desk's own account of one period. Current operation and independence were not checked."
}
```

The same work and edition also have `SR901` at C900 revision 1
`#stated-plan`, with role `programme_theory`. That reference records what the
desk intended. Only `SR900` is cited as reported experience in R900. Reusing one
work for two statements does not create two independent sources.

A useful client answer is: “The desk reports that requests reached a staffed
rota and still waited for weekday approval. The ItF editor treats this as a
challenge to the pattern's sufficiency in that setting. Check who can approve
after hours before borrowing the pattern.” The client cannot conclude that
changing approval alone would improve repairs.

## Read a relationship with missing source metadata

In `fictional-rel-b`, the library notes and both relationships are still
available. The producer declares both source references, but could not prepare
the metadata for SR900. A search still returns R900 and reports partial source
coverage. The client calls `get_source` in the new view:

```json
{"id":"SR900","snapshotId":"fictional-rel-b"}
```

```json
{
  "status": "error",
  "snapshotId": "fictional-rel-b",
  "librarySnapshotId": "fictional-rel-library-a",
  "mappingRevision": "fictional-map-2",
  "coverage": {
    "relationships": {"status":"complete","declared":2,"available":2},
    "sources": {"status":"partial","declared":2,"available":1}
  },
  "error": {"code":"record_unavailable","message":"The declared source reference could not be prepared."}
}
```

The client can still describe the editor's challenge and read the original case
note. It should say that the structured source basis is unavailable in B.
The failure says nothing about whether the source publisher's page is online.

## Repeat safely when the mapping changes

| Situation | Expected behaviour in the proposed family |
|---|---|
| Repeat the same bounded search in `fictional-rel-a`. | Return the same ordering and endpoint revisions. Opaque cursor bytes and call times need not match. |
| Use an old cursor against a new snapshot. | Return `invalid_cursor`. If the explicitly requested old snapshot is no longer retained, return `snapshot_unavailable`. |
| A later library snapshot publishes C900 revision 2 while the relationship was authored against revision 1. | Serve the old relationship only in its exact retained view. A relationship search anchored to C900 revision 2 against the old view returns `revision_unavailable`. A new view cannot reattach R900 to revision 2 without an explicit mapping decision. |
| A valid anchor has no relationship mapping. | Return an empty page marked `unmapped` for that anchor. An empty result for a mapped anchor with a nonmatching filter is different. Neither result asserts that no relationship exists in the prose. |

The full Markdown note is the fallback for an unmapped link or claim. A query
cannot recheck an external locator, infer a licence from public access or
refresh a mapping. If only the upstream page's current availability is
unknown, the prepared source reference still describes what was inspected.
The walkthrough does not assume a server keeps old snapshots online.

## What an editor must supply

An editor records the relationship's direction, rationale and scope against exact
note revisions. They point to the relevant statement and record each source's
role there. A change to the relationship, a source role or a record binding is
reviewed and yields a new prepared view. The notes remain canonical; the
structured view can expose only the reviewed mapping.

The [shipped practice tools](../mcp/README.md#practise-with-an-imported-exercise)
already return an inline ItF-authored inspiration link from P003. This example
tests a different job: querying authored relationships and reading their
statement-specific basis. The old practice and reference contracts remain
unchanged. The draft selects no tool implementation, public ingestion, hosted
deployment or funding-service work.
