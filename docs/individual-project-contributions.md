# Individual theories, shared projects and contribution portfolios

**Date:** 2026-11-05. **Status:** agreed direction. The core instructions for
using it by hand are in the skill.

This document records why the design looks the way it does and what it covers.
The [contribution reference](../references/contributions.md) holds the
instructions the skill follows.

What exists is instructions, templates and fictional examples. There is no
tracking app or published schema. Nothing here publishes records, creates
accounts, monitors activity or moves money. Whether hosts load the guidance, and
whether models follow it well, hasn't been tested.

## Decision

A person's theory of change and a project's theory of change are **separate but
connected**. Specific contributions connect them. Neither owns the other: a
project can appear in someone's portfolio without serving their purpose or
belonging to them.

| Concept | Question it answers | Boundary |
|---|---|---|
| Individual theory of change | What changes do I want to contribute to, and why is this a good use of my skills? | It can hold several pathways and some uncertainty. It needn't be one life mission. |
| Project theory of change | What change are we trying to make together, and how? | It has its own subject, scope and responsibility. It isn't the sum of members' ambitions. |
| Contribution | What does this person do, or propose to do, and how might it support a project pathway? | A role or intention doesn't show delivery, causation or sole credit. |
| Personal portfolio view | How do my contributions fit together, compete for my time or change my direction? | A view over related work. It isn't another required document or a total of impact scores. |

One person can contribute to many projects, and one project can have many
contributors. A project can serve several personal goals, and several projects
can serve one. Projects can depend on each other too. None of this has to form a
tree.

## Alignment without forced agreement

A personal theory explains why taking part makes sense for that person. A project
theory explains the shared purpose and how the change is meant to happen. People
can join for different reasons and still agree on a bounded contribution. Nobody
needs a written personal theory to join, and nobody has to share a private one.

It works both ways. Project experience may change someone's direction, and a
contributor may propose changes to the project theory. Neither change means the
others agreed. Keep track of who wrote what, who objected and who can approve a
shared version. An AI can't supply a group's consent.

Projects stay independent, including those used as private pilots for this skill.
Building the reusable product doesn't wait on their mission, funding or delivery
decisions.

## Five projects don't need five personal theories

Use one personal theory, or several personal pathways if that is more honest, and
link it to the relevant contributions. Keep each project's theory in one place, at
its own source, and link to it. Projects may reinforce each other, overlap,
compete for time or explore a direction that doesn't fit yet. Show those tensions
as they are. Don't invent a tidy story or rank the projects morally.

A contribution link needs only what the current decision needs. Any of these can
help:

- The person (in whatever identity they choose) and the project. The relevant
  theory version or pathway, if there is one. If it isn't available, say so.
- The role, scope and period, saying which is planned and which is done.
- Why the contribution fits, explores or challenges the person's direction, if
  they want to explain.
- How it is expected to help, what it depends on, and what the person is and
  isn't responsible for.
- Time or effort, where known and relevant. Unknown amounts stay unknown.
- Evidence, claims, other contributors, uncertainty and lessons.
- What may be shared, and when to look again. Don't invent a schedule or consent.

These are optional prompts, not required fields. A short Markdown section can be
enough.

## Separate records, connected views

- The project view shows shared intentions, progress, evidence and contributions.
- The personal view shows the person's direction and their contributions across
  the projects they choose.
- A contribution can point to shared evidence. It doesn't inherit the project's
  outcome claims, credit, reviews or authority over funding.
- Link claims, reports and reviews by stable reference and exact version. A
  changed theory can prompt a fresh look at fit. It doesn't rewrite earlier
  intentions or re-confirm old findings.
- If a project's theory or evidence is restricted or unavailable, show that gap to
  the people allowed to see it. Don't fetch it, reveal where it lives or guess its
  contents to complete the portfolio.
- Anything made public needs its own approval of content and audience. Listing
  private projects together can reveal sensitive connections, so don't merge
  identities or publish portfolio membership automatically.

A shared outcome can appear in both views with attribution. Count it once, not as
two outcomes. Don't invent percentage shares of credit, and don't turn time spent
into a share of impact. Count each piece of work and each cost once across
contributions, personal asks and project asks. Separate costs can be funded
separately when their scope and existing support are clear.

## Fictional illustration

Person A wants to strengthen practical cooperation. Their portfolio links to five
invented projects: Lantern (repair sessions), Bridge (accessible meeting
materials), Seed (a garden-tool library), Compass (volunteer orientation) and
Harbour (a community noticeboard). Each has its own pathway.

For Lantern, A arranges the venue. A doesn't do every repair or cause every
benefit to participants. For Bridge, A drafts materials with another author. If
Compass reuses those materials, the drafting is referenced there, not counted
again. Harbour is exploratory, and its fit is uncertain. One portfolio can hold
all these differences without five personal missions or a combined impact score.

This example is invented. It isn't based on a pilot, a model's output or an
observed result.

## Implementation

Existing coverage was checked on 2026-11-05:

- [#11 identity and membership](https://github.com/zhiganov/impact-to-funding/issues/11)
  already separates people, projects, groups and contributions, with
  many-to-many links. Its design is complete.
- [#14 portable records](https://github.com/zhiganov/impact-to-funding/issues/14)
  already covers protocol-neutral content, roles, versions and shared credit.
  Its proposed transport isn't built.
- [#16 collaborative theories and reports](https://github.com/zhiganov/impact-to-funding/issues/16)
  covers shared authorship, dissent and cross-project contributions. Its
  requirements now include the personal and project theory link and portfolio
  views.

The chosen approach improves the skill for use by hand. It isn't a hosted app. It
adds the contribution reference, routing in the skill, optional sections in the
assessment and report, usage guidance, and a fictional five-project input with a
separately written assessment. The package checks cover the new files and their
fictional labels. They check the source, not how a model behaves.

### Core skill: issue #22

[Implement individual/project contribution portfolios in the core skill](https://github.com/zhiganov/impact-to-funding/issues/22)
was filed on 2026-11-05.

**Outcome:** help someone connect their direction to one or more shared projects
without copying theories, claiming all the shared impact, or needing an account,
group, database or app.

**Acceptance (all done in the source):**

- [x] Use this design as the reference. Update SKILL.md and the smallest relevant
  reference and template sections to tell apart personal theory, project theory
  and contribution. Explain it once.
- [x] Support a project assessment without contributors' personal theories, and a
  personal portfolio without one unified mission.
- [x] Offer optional contribution and portfolio output that keeps role, period,
  fit, capacity limits, dependencies, evidence and uncertainty, and handles
  unknown or restricted project material honestly.
- [x] Add a fictional five-project example with shared work, competing demands on
  time or uncertain fit, and no inherited credit for a whole project.
- [x] Keep reviews tied to versions, keep personal motives and project links
  private, and keep the safeguards on shared outcomes and duplicate costs in
  reports and asks.
- [x] Review the changes and run the package and text checks. Keep written
  expectations apart from evidence of behaviour.

All four package checks pass, including local links, text integrity and the
example labels. A separate AI read-through found no material issues. That
read-through wasn't an impact evaluation or a test of model behaviour. The
experimental v0.1.0 release is unchanged.

Work with #16 on collaborative workflows and #14 on any future structured format.
This Markdown guidance doesn't depend on Groups.

### Collaborative workflows: issue #16

The [collaborative-workflow design](https://github.com/zhiganov/impact-to-funding/issues/16)
extends the shared journey. It shows how a personal theory, written
independently, connects through a bounded contribution to a project theory the
group has approved. It includes several contributors with different motives, one
person working across five projects, private or unavailable personal theories,
changed project versions, dissent, and past contributions from people who have
left.

To be accepted, it must show project and personal reports pointing to the same
shared work. The reports must count each outcome once, keep reviews with their
versions and let people keep their personal purpose private. It builds on #11 and #14
rather than reopening them or adding a required graph service. Live Groups
integration is separate work.

The source instructions, the collaborative design and runtime integration are
separate pieces of work. None of this provides hosting or Groups integration, and
it contains no private pilot details. The
[installation record](checks/installation-check-2026-11-04.md) covers host checks
separately.

## Basis

This is ItF's own design, consistent with the [skill](../SKILL.md), the
[claim guidance](../references/claims.md) and the
[historical scope](design-scope-2026-11-04.md). It isn't an official method of,
or endorsed by, the School for Moral Ambition or Rutger Bregman. No private pilot
evidence or new outside research was used.
