# ItF project and guild record lexicons

Draft lexicons for projects and guilds with several contributors, from the
[record design](../../docs/projects-and-guilds-records.md) and strategy issue
[#177](https://github.com/zhiganov/impact-to-funding/issues/177). Nothing here
is published, and the `org.itfti` names may still change (#10).

| Lexicon | Kind | What it is |
|---|---|---|
| `org.itfti.work` | space | Shared work: the space holding a project's or guild's contributions, needs, decisions and concerns. |
| `org.itfti.group` | record | ItF facts about a project or guild, written as it. |
| `org.itfti.contribution` | record | One bounded contribution, written by the person who did it. |
| `org.itfti.need` | record | A request for bounded help. |
| `org.itfti.decision` | record | A decision on an exact version, under the group's own rule. |
| `org.itfti.concern` | record | An objection to a decision, kept when withdrawn. |
| `org.itfti.supports` | record | A guild's statement that it supports a project. |
| `org.itfti.defs` | definitions | Shared shapes: exact-version references, project references, scopes and report links. |

The person's own profile stays `org.itfti.profile`, which is live and defined
in [itfti-server](https://github.com/zhiganov/itfti-server/blob/main/src/lexicons/org.itfti.profile.json).
It isn't copied here, so the two can't drift.

## Check them

The repository's `npm test` runs structural checks that need no packages: file
names, references, the space's record list and the closed report lists.

Full validation uses `@atproto/lexicon`:

```sh
cd tools/itfti-records
npm ci
npm run validate
```

It loads every lexicon, then checks the fictional records in
[`examples/valid.json`](examples/valid.json) pass and those in
[`examples/invalid.json`](examples/invalid.json) are rejected. On 2026-12-03,
with `@atproto/lexicon` 0.7.23, all 8 valid and all 12 invalid examples behaved
as expected. Rejected cases include a missing `kind`, `role`, `text` or
`validUntil`; nine areas; the provenance "verified"; the state "stale"; a
handle where a DID is required; "next week" as a date; a decision reference
without a CID; and text over its limit in accented characters. The
`at:space/` record addresses in the examples pass the standard `at-uri` format.

## Limits

Validation checks the records' shape only. Nothing has been written to a real
PDS, a member space or a group, and no app reads these records yet. The
examples are fictional.
