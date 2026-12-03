# Publishing reports through Standard.site (optional)

**Date:** 2026-11-06. **Status:** a design note. No exporter or publisher
connection is built, and nothing has been round-trip tested.

**Later decision, 2026-11-09:** the
[funding-interchange decision](funding-interchange-direction-decision.md) chose
a broader support document, with optional compatibility with open-source
funding formats. Where this note says financial fields stay unchanged, that
describes this note's scope. It doesn't rule out an optional ItF extension. The
later [support profile contract](../references/support-profile-contract.md) is
the accepted baseline.

## What it's for

[Standard.site](https://standard.site/docs/) is a set of ATProto record formats
for publishing documents. It could help people find and read a public ItF
report through existing ATProto publishing tools. It's optional. It doesn't
assess impact, certify anything or describe funding, and the skill works
without it.

Each piece does its own job:

| Piece | Job |
|---|---|
| ItF | Theory of change, the contribution and claim, evidence and uncertainty, what review covered, learning, and an honest case for support. |
| Standard.site | Document details, a canonical web link, and discovery by tools that support it. |
| funding.json | Financial support details, using its v1.1.0 fields unchanged. Richer reports are linked from readable pages. |

The simplest route is an existing publisher plus ordinary readable pages. Don't
build an ItF publishing service, a new record type or an automatic export just
to use the standard. Publishing Markdown by hand is still enough.

## How it relates to earlier design

This note follows the
[public discovery and export baseline in #17](https://github.com/zhiganov/impact-to-funding/issues/17#issuecomment-6665579580):
publish a separate public version, control access, refer to exact versions, and
handle corrections and stale copies. It doesn't implement discovery, indexing,
widgets or the #21 pilot.

[#29](https://github.com/zhiganov/impact-to-funding/issues/29) covers how the
skill relates to community platforms. This note describes one way to publish
and needs no particular platform, group account or Spaces setup.

## Field mapping

This follows the
[document reference](https://standard.site/docs/lexicons/document/) as read on
2026-11-06. It isn't pinned to a schema version or tested with any tool. Before
building anything, check the current schema and which fields your chosen tool
supports. Not every reader shows every field.

| Field | What to put in it |
|---|---|
| `site` (required) | An existing publication's `at://` reference, or the site's `https://` URL for a standalone document. ItF needs no new group or publication. Use the real, approved location; don't imply you control a domain you don't. |
| `title` (required) | The approved report title. Keep it neutral, or qualify any claim in it: a headline mustn't suggest verified impact, independent review or current endorsement. |
| `publishedAt` (required) | When it was actually published. The reporting period and evidence dates go in the report itself. |
| `path` | The public path that, with the site URL, finds the canonical page. No private IDs, signed parameters or restricted links. |
| `description`, `tags` | An approved summary and discovery terms. Important limits must travel with claims; if a preview can't carry them, use a neutral description. Tags aren't ratings or proof of eligibility. |
| `textContent` | Plain text of the approved public version, without Markdown formatting, as the documentation requires. Keep the headings, claim qualifications and limits understandable. Never copy the private assessment. |
| `content` | Use a content type your publisher supports, if it fits. Don't invent an ItF content type, and don't assume a reader understands another platform's blocks. |
| `updatedAt` | When it was last edited. It isn't a version history, and it doesn't mean the evidence was rechecked or the review renewed. Keep the report's own version, period, status and review scope in the readable text. |
| `contributors` | Other contributors who agreed to be listed, using the documented DID, role and display-name fields. Editorial credit isn't a review or an endorsement. Nobody needs an ATProto account to use ItF. |
| `links` | Only link types your publisher and readers support. Ordinary links in the report are enough for sources, corrections and funding pages. |
| Other fields | Images, labels or `bskyPostRef` only when relevant, cleared and supported. An image can leak private material. A post reference doesn't permit posting to Bluesky or asking for reviews. None is needed. |

The readable report is where claims, limits, evidence access and review are
explained. Use the [report template](../assets/report.md),
[claim guidance](../references/claims.md),
[contribution guidance](../references/contributions.md) and
[funding and review guidance](../references/funding-and-review.md). Someone who
only reads the metadata hasn't read the report or its evidence.

## Use existing tools

The [implementations list](https://standard.site/docs/implementations/) names
tools such as Leaflet for reading and publishing, Sequoia for publishing
existing content, and readers and indexes such as Read on Pckt and Docs.surf.
We haven't checked their current availability, terms, field support or privacy.

For an approved public report, check whether an existing publisher can write the
needed fields and keep a readable canonical page. If it can, use it. If it can't
keep the report's important qualifications, stick with an ordinary page, or say
what's missing. Don't make up for it with misleading metadata or promises that
it opens in any app.

Whether people find the report depends on what readers and indexes support. A
listing doesn't guarantee an audience, full content or a clean move between
hosts, and a copy of the metadata doesn't keep linked pages online.

## Approval, privacy and meaning

- Publish only a separate public version, approved for its exact version,
  destination and audience. Private use, membership, access to sources or
  permission to use a model don't grant publishing rights. Follow
  [PRIVACY.md](../PRIVACY.md).
- Keep private material out of every field: private evidence, personal theories,
  rosters, private project links, source IDs, signed URLs, identifying dissent
  and reviewer details. That includes titles, descriptions, tags, images,
  attachment names and link metadata. An unlisted URL isn't private.
- Domain and page verification links a web page and an ATProto record through
  backlinks. It doesn't verify claims, impact, a reviewer's independence,
  payment authority or who owns a funding account. A record's signature only
  shows who published it.
- Recommendations and subscriptions are social signals. They aren't
  evaluations, community approval or funding eligibility. This note doesn't
  choose either feature, a ranking or a badge.
- Keep personal and project theories separate. When one report appears in
  several readers or portfolios, don't count its outcomes, costs or review
  twice. Nobody has to publish a personal theory.
- Keep funding.json v1.1.0's financial fields unchanged. A report page can link
  to approved funding pages. This adds no report or review field, and doesn't
  assume funding readers follow those links. The published manifest stays
  inactive.

## Corrections, withdrawal and copies

Follow #17's correction rules; `updatedAt` alone doesn't handle a report's life
cycle.

1. The author or publisher updates the readable report and any summaries,
   previews, downloads and links they control. Keep a way to report problems and
   show the public version. Don't carry an earlier review over to changed text.
2. Treat a reviewer's correction or withdrawal, changed evidence access, a
   challenge and the claim's remaining support as separate things. Reword what's
   affected; don't automatically declare the claim false.
3. Publish only the history that's safe for the audience. A correction notice
   mustn't reveal a private allegation, who reported or reviewed it, a private
   connection, or that a challenge exists if that would identify someone.
4. Say what was updated or checked, and where you don't know whether the change
   reached. Indexes, mirrors, downloads and search previews can keep old
   versions. Deleting a record doesn't remove other copies, and a failed fetch
   doesn't prove deletion.

Edit timestamps and canonical links help, but they aren't a version history or
proof that a correction reached every copy. This note sets no refresh interval
or monitoring.

## Before building a connection

Identify the public report and version, the publisher and a correction contact,
how people reach it, the supported fields and the readers' limits. Test the
round trip with a safe test report. None of that has been done, and publishing
stays optional.

## Limits

This is a design note. No exporter or publisher-reader pair works yet, and no
public report or ATProto record was created. Checks on this text don't show
whether discovery, privacy or funding would work, or whether people find it
useful.

## Sources

Read on 2026-11-06: the [overview](https://standard.site/),
[introduction](https://standard.site/docs/introduction/),
[document reference](https://standard.site/docs/lexicons/document/) and
[implementations](https://standard.site/docs/implementations/). The overview
describes domain and page backlinks. Its linked
[verification guide](https://standard.site/docs/verification/) wasn't read and
should be before any implementation.

No platform assets or schemas were copied. This is ItF's own guidance, not an
official Standard.site method or endorsement.
