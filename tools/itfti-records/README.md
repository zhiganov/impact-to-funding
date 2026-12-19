# ItF project and guild record lexicons

Draft lexicons for projects and guilds with several contributors, from the
[record design](https://github.com/zhiganov/itfti-website/blob/main/docs/design/projects-and-guilds-records.md),
[project-page design](https://github.com/zhiganov/itfti-website/blob/main/docs/design/project-pages-design.md),
[funder-pages design](https://github.com/zhiganov/itfti-website/blob/main/docs/design/funder-pages-design.md) and strategy issue
[#177](https://github.com/zhiganov/impact-to-funding/issues/177). These drafts
use the chosen `org.itfti` namespace. Nothing here is published.

**The source is now itfti-website.** Since 2026-12-11 the platform's
[`app/lexicons/`](https://github.com/zhiganov/itfti-website/tree/main/app/lexicons)
holds the canonical copies (draft-only ones in `draft/`). Change a lexicon there
first, then copy it here. `node check-lexicon-drift.mjs` compares every file in
`lexicons/` with itfti-website's `main`, and the Lexicon drift workflow runs it
in CI and daily.

| Lexicon | Kind | What it is |
|---|---|---|
| `org.itfti.work` | space | Shared work: the space holding a project's or guild's contributions, needs, decisions and concerns. |
| `org.itfti.group` | record | ItF facts about a guild, written as it. Published: the ItFtI app (Your projects) and the hosted MCP's `guild_publish` write it. |
| `org.itfti.project` | record | One project, held in a person's account, a project account or a group. |
| `org.itfti.theoryOfChange` | record | A stated or inferred pathway, with a support judgement for each link. |
| `org.itfti.contribution` | record | One bounded contribution, written by the person who did it. Published: the ItFtI app and the hosted MCP's `contribution_publish` write it when someone confirms their part in a project page, with `project.uri` set to that page's `at://` address. It shows as confirmed when the page names them. |
| `org.itfti.need` | record | A request for bounded help. |
| `org.itfti.decision` | record | A decision on an exact version, under the group's own rule. |
| `org.itfti.concern` | record | An objection to a decision, kept when withdrawn. |
| `org.itfti.supports` | record | A guild's statement that it supports a project. Published: the ItFtI app and the hosted MCP's `support_publish` write it; the project page shows it as "Supported by", which the project hasn't confirmed. |
| `org.itfti.funding` | record | One funding application or award for a project, written by the account that holds the project. |
| `org.itfti.defs` | definitions | Shared shapes: exact-version references, project references, scopes and report links. |

The local copy of
[`com.atproto.repo.strongRef`](https://github.com/bluesky-social/atproto/blob/main/lexicons/com/atproto/repo/strongRef.json)
supplies the standard URI-and-CID shape used by a theory's project reference
and the project's optional readings (other accounts' reconstructions).
`org.itfti.group` accepts only `kind: "guild"`. Projects use their own record.

The person's own profile stays `org.itfti.profile`, which is live and defined
in [itfti-server](https://github.com/zhiganov/itfti-server/blob/main/src/lexicons/org.itfti.profile.json).
It isn't copied here, so the two can't drift.

## Check them

The repository's `npm test` runs structural and generator checks that need no
packages. These cover references, record limits, Mermaid snapshots, escaping
and graph integrity. This folder's `npm test` also runs draft validation tests
after `npm ci`.

Full validation uses `@atproto/lexicon`:

```sh
cd tools/itfti-records
npm ci
npm test
npm run validate
```

It loads every lexicon, then checks the fictional records in
[`examples/valid.json`](examples/valid.json) pass and those in
[`examples/invalid.json`](examples/invalid.json) are rejected. It also checks
theories for unique node IDs, valid endpoints and links to themselves.
Node IDs use 1 to 32 lowercase ASCII letters, digits or hyphens. Lexicon
0.7.23 has no pattern constraint, so the generator checks that character set.

The fictional examples include Maple Desk's project and seven-node theory.
Rejected cases include a missing `view`, a numeric field where a string is
required, 41 nodes, a long node label, an invalid node ID, and a missing
`kind`, `role`, `text` or
`validUntil`; nine areas; the provenance "verified"; the state "stale"; a
handle where a DID is required; "next week" as a date; a decision reference
without a CID; and text over its limit in accented characters.

Funding examples: a fictional grant with every optional field, and a
rejected application with only the required ones. Rejected funding records
include a missing outcome, a funder without a website, a web link where the
project's `at://` URI belongs, an amount or year written as text, and a
currency written as a word. The
`at:space/` record addresses in the examples pass the standard `at-uri` format.

## Generate a diagram

From this folder, print the fictional Maple Desk diagram:

```sh
node --input-type=module -e '
import { readFileSync } from "node:fs";
import { tocToMermaid } from "./toc-mermaid.mjs";
const examples = JSON.parse(readFileSync("./examples/valid.json", "utf8"));
const { record } = examples.find(({ record }) => record.$type === "org.itfti.theoryOfChange");
console.log(tocToMermaid(record));
'
```

Use the result in a Mermaid Markdown block. `tocToMermaid(record)` draws left
to right; `tocToMermaid(record, { direction: 'TD' })` draws top to bottom.
`tocToText(record)` from the same module returns one plain line per link,
with its support, mechanism, assumptions and evidence titles when present.

Both exports are pure functions with no dependencies. Pass a record that has
already passed shape validation. Both check the node ID character set,
duplicates, missing endpoints and links to themselves. The Mermaid export
escapes labels and uses generated node IDs. Unknown support values use a
dotted line labelled "not assessed".

When rendering, use a pinned Mermaid version with `securityLevel: 'strict'`.
The checked Mermaid 12.4.1 configuration keeps the default label mode.
Setting `htmlLabels: false` in that version displays escaped entity codes
literally. Mermaid is not a dependency of this tool.

## Check a local project draft

The checker is for repository checkouts with this folder's dependencies
installed. It checks a local draft without changing the file or publishing it:

```sh
node tools/itfti-records/draft.mjs check tools/itfti-records/examples/maple-desk-draft.json
```

Run that command from the repository root. A successful check prints a fenced
Mermaid diagram followed by the text list. A project-only draft prints a
success message. Problems go to standard error with exit code 1.
It reports wrapper problems and the first record or graph error in each part.
Fix those errors, then check again.

The checker validates the wrapper and each supplied part. Temporary timestamps
and a project reference fill record-managed fields in memory only. The graph
checks reject missing endpoints, duplicate IDs and links to themselves.
Validation does not approve the content for publication.

The fictional [Alder Tool Library draft](examples/alder-tool-library-draft.json)
shows a reconstructed theory of change with `project.unclaimed: true` and
`theoryOfChange.view: "inferred"`. The flag means the account holding the record
doesn't run the project. For a project the account runs, omit the flag or set it
to `false`.

The fictional [Lantern Repair Desk flywheel](examples/lantern-desk-flywheel-draft.json)
sets `theoryOfChange.focus: "flywheel"`. A flywheel shows how a project keeps
itself going. `focus` takes `impact` (the default when it's left out) or
`flywheel`. The checker rejects a flywheel whose links don't loop back. It says
whether the app will draw it as a circle (one simple loop) or as a general
diagram.

A page started from one offered to the account sets `project.movedFrom` to the
offered record's `at://` URI, and can list that page's theory under
`project.readings` as an exact version (URI and CID). Such a draft starts a new
page, so it leaves out `projectUri`. It sets `unclaimed: true` when the new
holder doesn't run the project either. The
checker doesn't check the offer itself: the app and the MCP check that the
offered record names the signed-in account. `offeredTo` and `movedTo` are never
in a draft: the holder writes them with their own approval. See the
[handover design](https://github.com/zhiganov/itfti-website/blob/main/docs/design/project-handover-design.md).

A guild's own theory of change sets `guildUri` to the guild's
`at://<DID>/org.itfti.group/self` URI. Such a draft holds only `format`,
`guildUri` and a stated `theoryOfChange`, which may be a flywheel. The checker
rejects a reconstruction there, with the app's wording. The app and the MCP
check that the guild is the signed-in account's.

The [project draft guide](../../references/project-draft-handoff.md) describes
the full format and a route without the checker. App import comes in slice 4.

## Limits

Validation checks record shape and graph integrity. It does not judge the
claims or their support. Nothing has been written to a real
PDS, a member space or a group, and no app reads these records yet. The
examples are fictional.
