# Brief: project pages, slice 1 (records and Mermaid generator)

**For:** an agent working in this repository. **Design:**
[Project pages](https://github.com/zhiganov/itfti-website/blob/main/docs/design/project-pages-design.md). Read it first; this brief
doesn't repeat its reasons.

## Goal

Add the two new record types and a Mermaid generator to `tools/itfti-records`,
with tests. Nothing is published and no app code changes.

## Work

1. **`org.itfti.project`** lexicon, key `tid`, fields as in the design's table.
   Reuse `org.itfti.defs#reportLink` for `reports`. `links` items are
   `{label (≤ 60 graphemes), url (uri)}`. `status` uses `knownValues`.
   `contributors` is an array of `did` strings, max 50.
   `readings` is an array of `com.atproto.repo.strongRef`, max 10.
2. **`org.itfti.theoryOfChange`** lexicon, key `tid`, fields as in the design.
   `project` is a strong ref (`com.atproto.repo.strongRef`). `view`, `kind`,
   `support` and `relation` use `knownValues`. Node `id`: 1 to 32 characters,
   `[a-z0-9-]`. Limits: 40 nodes, 80 links, 5 assumptions and 5 evidence items
   per link, `mechanism` ≤ 300 graphemes, `note` ≤ 300 graphemes.
3. **Drop projects from `org.itfti.group`:** remove `project` from `kind`'s
   values, and update its description, the README table and any examples.
4. **Examples:** add fictional valid and invalid records to
   `examples/valid.json` and `examples/invalid.json`. Use the Maple Desk
   theory of change from the design. Invalid cases: missing `view`, an unknown
   field type, 41 nodes, an oversized label.
5. **Generator:** `tools/itfti-records/toc-mermaid.mjs`, exporting
   `tocToMermaid(record, { direction = 'LR' } = {})`, a pure function with no
   dependencies that returns a string. It must:
   - check what the lexicon can't: unique node ids, every link's `from` and `to`
     naming a node, no link to itself. Throw an `Error` naming the problem;
   - map node ids to generated ids (`n0`, `n1`, ...), never using the author's
     id in the output;
   - escape every label for Mermaid: `&`, `"`, `<`, `>`, `#` as entity codes,
     and newlines as spaces. Do the same for `accTitle`, also stripping
     anything that would end the line;
   - draw links as in the design: `==>` supported, `-->` partly-supported,
     `-.->` for the rest, each labelled in words, with `condition, ` before the
     word for a `condition` link. An unknown support value is drawn dotted and
     labelled "not assessed";
   - add `accTitle` (the record's title) and `accDescr`, and the `classDef`
     lines from the design's example.
6. **Text version:** export `tocToText(record)` from the same file. It returns
   one plain line per link: "from label → to label. Support word. How:
   mechanism. Assumes: …. Evidence: titles." Leave out parts that are empty.
7. **Tests** in `tests/`: the Maple Desk output matches a stored snapshot;
   the escaping cases (quotes, brackets, `#`, `<img src=x onerror=alert(1)>`,
   newlines, a title with a newline); missing nodes, duplicate ids and
   self-links throw; an unknown support value is dotted; `direction: 'TD'`
   works; `tocToText` skips empty parts.
8. **Docs:** update the tool's README (table, how to run the generator) and
   tick slice 1 in the design doc.

## Check

- `cd tools/itfti-records && npm ci && npm test && npm run validate` passes.
- The repository's own `npm test` passes from the root.
- Render the Maple Desk output once with Mermaid 12.4.1 in strict mode
  (Playwright, or GitHub's Markdown preview). Report what you saw. Don't add
  Mermaid as a dependency.

## Rules

- Work on a new branch from the latest `main` and open a pull request. Don't
  merge it.
- Fictional data only. Write nothing to any real ATProto account.
- Plain, short sentences in docs. No em dashes.
- Don't touch `org.itfti.profile`; it's live and lives in itfti-server.

## Out of scope

App pages, editing, the index, MCP tools and the ItF skill. Those are later
slices.
