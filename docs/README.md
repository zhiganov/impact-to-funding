# Docs

Guides, design notes and check records for Impact to Funding (ItF). Most of these notes are designs. The [Limits](#limits) section says what that means.

## Reports and check records

- **Research and strategy:** dated research notes, the OpenHaven theory-of-change report, the audience and positioning note and the profile access and demand note moved to ItFtI's private repository on 2026-12-11. Links to them from these docs need access to it.
- [Check records](checks/README.md): source reviews, local tests and host observations, with their original dates, revisions and limits.

Guides, contracts and design notes stay in this folder. Fictional cases stay in
`examples/`, and release notes stay in `docs/releases/`.

## Install and update

- [Install guide](install.md): install in a project or personal folder, invoke the skill in each host, update, remove and troubleshoot. The [installation check record](checks/installation-check-2026-11-04.md) lists limited command-line checks in Codex, Claude Code and OpenCode.
- [Releases](releases.md): how to follow releases and pick a version. [v0.10.0](releases/v0.10.0.md) is the current experimental prerelease. [v0.9.0](releases/v0.9.0.md), [v0.8.0](releases/v0.8.0.md), [v0.7.0](releases/v0.7.0.md), [v0.6.0](releases/v0.6.0.md), [v0.5.0](releases/v0.5.0.md), [v0.4.0](releases/v0.4.0.md), [v0.3.0](releases/v0.3.0.md) and [v0.2.0](releases/v0.2.0.md) are kept for history.
- [Version and provenance](skill-version-provenance.md): how released versions, channels and pins are recorded. The [local inspector](../tools/skill-package/README.md) reads them.
- [Managed updates](managed-skill-updates.md): a command-line tool to install, check, update, adopt, roll back and recover copies of the skill.
- [Update notices](update-notices.md): optional notices inside the skill. Each copy needs its own consent.
- [Lessons from REA](https://github.com/ItFtI-org/itfti-brain/blob/main/docs/research/2026-11-15-lessons-from-rea.md): what ItF could learn from another skill-and-MCP project about setup, plugins, evidence reporting, maintenance and releases. The Claude Code plugin and `itf setup` came from it.
- [Lessons from impeccable](https://github.com/ItFtI-org/itfti-brain/blob/main/docs/research/2026-11-26-lessons-from-impeccable.md): how a design skill that ships to about 20 agents releases, and what ItF could adopt.

## Who ItF is for and how it behaves

- [Audience and positioning](https://github.com/ItFtI-org/itfti-brain/blob/main/docs/strategy/2026-11-06-audience-and-positioning.md): six value propositions, led by honest claims. Builders who work with AI agents are the first audience. Others are welcome. Losing a job or struggling to get hired is one reason people come, not a requirement.
- [Responsible assistance](../references/responsible-assistance.md): the skill's conduct rules. It doesn't blacklist sectors, screen people or rank causes. See the [nine fictional cases](../examples/responsible-assistance.md).
- [Task playbooks](task-playbooks-design.md): maps common jobs to guidance. The first playbook is [ask for support](../playbooks/ask-for-support.md), originally called the support brief.
- [Theory reconstruction playbook](../playbooks/reconstruct-theory-of-change.md): infer pathways from existing work and compare intention with practice. The [fictional walkthrough](../examples/theory-reconstruction.md) shows expected treatment; host/model behaviour remains unverified.
- [Supplied-material routing assessment](supplied-material-routing-assessment.md): #111 checks task-first use of existing material against eight fictional cases. Current guidance is retained; host/model routing remains unverified.
- [Task-focus repair](checks/task-focus-checks.md): #101 adds a continuation rule and fictional cases for relationship context, an explicit change of task and a material missing fact. Checks cover the source, not observed model behaviour.
- [Individual theories and shared projects](individual-project-contributions.md): how a person's own theory of change connects to shared projects through bounded contributions. The [contribution reference](../references/contributions.md) is the working guidance. Tracked in [#22](https://github.com/zhiganov/impact-to-funding/issues/22) and [#16](https://github.com/zhiganov/impact-to-funding/issues/16).
- [Organisation contribution playbook](../playbooks/organisation-contributions.md): source guidance for builders without projects, supplied organisation needs and compatible read-only discovery, with [fictional cases](../examples/organisation-contributions.md). The [design](organisation-contributions-design.md) records the broader path. No live catalogue or placement is supplied.
- [Mentor pool scoping](mentor-pool-scoping.md): whether ItF should keep a pool of willing mentors. It recommends no pool yet: help people find mentors and communities themselves, including people they don't know.
- [Profile access and demand](https://github.com/ItFtI-org/itfti-brain/blob/main/docs/strategy/2026-11-26-profile-access-and-demand.md): current public-profile evidence, a guided account-creation slice and the existing self-hosting route. Directory/search and an ItFtI-hosted static fallback stay deferred.
- [Publish an impact page on your own site](self-hosted-impact-page.md): get one useful public link from an existing page, report or short update. Includes an optional HTML card.
- [Profile update guide](../references/profile-draft-handoff.md): prepare an approved change through the hosted MCP or a local JSON file. Covers browser confirmation, opt-in chat approval and public read-back.
- [ItF records for community dashboards](https://github.com/zhiganov/itfti-website/blob/main/docs/design/itf-records-sketch.md) (in itfti-website): a validated sketch of profile, contribution and need records for #102. The profile is live as `org.itfti.profile`; contribution and need records remain sketches.
- [Projects and guilds on ATProto](https://github.com/zhiganov/itfti-website/blob/main/docs/design/projects-and-guilds-records.md) (in itfti-website): one set of record types for projects and guilds with several contributors, working in public repos, a member space on an ordinary PDS, or an Atmosphere group. Design only.
- [Project pages](https://github.com/zhiganov/itfti-website/blob/main/docs/design/project-pages-design.md) (in itfti-website): a public page per project at app.itfti.org, held in a person's account first, with its theory of change stored as data and drawn with Mermaid. Design only.
- [Funder pages and funding records](https://github.com/zhiganov/itfti-website/blob/main/docs/design/funder-pages-design.md) (in itfti-website): a project says who funded it in its own record; a funder page lists the projects that name it. Design only.
- [Handing a project page to another account](https://github.com/zhiganov/itfti-website/blob/main/docs/design/project-handover-design.md) (in itfti-website): the holder offers the page, the new owner starts its own page from it, and the holder marks the old one moved. Design only.
- [Platform handoff](platform-handoff.md): how ItF and a community platform hand off reports, records and funding links, collected from [#29](https://github.com/zhiganov/impact-to-funding/issues/29)'s answers. Design only.
- [Builder check-ins](builder-check-in-assessment.md): a short, private six-question check-in with an optional request for one peer's feedback. Recommended as documentation only.
- [User feedback guide](user-feedback.md) and [initial-user learning plan](user-learning-plan.md): earlier plans for manual-use feedback. No feedback is being collected through them now.

## Reference library

- [Pattern language design](pattern-language-design.md): linked cases, contextual patterns and optional framework lenses, across any domain.
- [Seed collection](../references/library/README.md): the first original, source-linked notes. Its pattern links are provisional, and it covers few domains. The [skill reads relevant notes](../SKILL.md#choose-only-the-resources-needed) when they help.
- [Library MCP decision](reference-library-mcp-decision.md): why the library gets its own optional MCP interface, separate from funding discovery. Plain Markdown use stays independent of it.
- [Library MCP contract](reference-library-mcp-contract.md) and [fictional walkthrough](../examples/reference-library-mcp-walkthrough.md): the read-only `itf.library/0.1-draft` interface from [#44](https://github.com/zhiganov/impact-to-funding/issues/44).
- [Connector guidance decision](connector-guidance-decision.md): the hosted connector (#96) will serve the skill's guidance as a second tool family on the library server.
- [Local library MCP](../mcp/README.md): a local stdio server for that interface, using prepared public snapshots. Its [check record](checks/reference-library-mcp-checks.md) lists what was tested and the limits of each client.
- [Hosted profile MCP](hosted-profile-mcp.md): client setup, eight tools, browser and opt-in chat approval, server-side data handling and current verification limits. Separate from the local library MCP.
- [Historical profile-editing MCP assessment](profile-mcp-assessment.md): the 26 November route comparison and candidate local design, superseded by the hosted-server decision in #168. The browser JSON handoff remains available.

## Evidence, reporting and support

- [Evidence and reporting design](../references/evidence-reporting-design.md): link private evidence to claims, plan collection in proportion and adapt one body of evidence to different funders' reports. See the [fictional walkthrough](../examples/evidence-reporting.md), the [evidence worksheet](../assets/evidence-crosswalk.md) and the [check record](checks/evidence-reporting-checks.md).
- [Finding-ledger assessment](finding-ledger-assessment.md): #110 compares the existing worksheet, report and portable records with REA's evidence workflow. A fictional multi-session continuation supports keeping the existing records; no new ledger or skill behaviour is added.
- [Support profiles and funding.json](funding-interchange-design.md): why ItF uses its own support profile, which works beyond open-source projects and can project financial facts into funding.json. See the [direction decision](funding-interchange-direction-decision.md), the [field decision](support-profile-baseline-decision.md) and the [fictional examples](../examples/funding-interchange.md).
- [Support-profile contract](../references/support-profile-contract.md): the accepted fields, types, money rules and how the financial view handles losses.
- [Support-profile tools](../references/support-profile-tools.md): local tools to write, inspect and bind profiles and produce financial views. They make no network calls. See the [check record](checks/support-profile-checks.md).
- [GitHub sponsorship playbook](../playbooks/github-sponsorship.md): source guidance for drafting profiles, tiers, funding links and updates, with [fictional cases](../examples/github-sponsorship.md). The optional [funding-readiness review](github-funding-readiness.md) inspects configuration and prepares private diffs. The [account overview](github-sponsors-account-overview.md) reviews profile and tier context. The [design](github-sponsorship-design.md) retains import, account-write and webhook scopes. Both tools leave sources and accounts unchanged.
- [Readability check](../tools/readability/README.md): a local check for drafts and manifest descriptions. It flags long sentences, passive voice and adverbs.
- [Sponsorship export reporting](github-sponsors-export-reporting.md): private offline period review of supplied CSV transactions, with overlap, source and missing-fact notes. See the [check record](checks/github-sponsors-export-checks.md).
- [Impact badge contract](impact-badge-contract.md) and [tool](../tools/impact-badge/README.md): a repo badge and card that link to an approved public report and state its evidence basis.
- [Optional writing tools](optional-writing-tools.md): the readability check and Pangram, an online AI-text detector you can use from your agent through MCP.
- [Hey Nabu assessment](https://github.com/ItFtI-org/itfti-brain/blob/main/docs/research/2026-11-21-hey-nabu-assessment.md): whether to use Hey Nabu, an invitation-only research connector, for funder research. Recommended as an optional secondary source.
- [Standard.site publishing](standard-site-publishing.md): how approved public reports could use existing Standard.site metadata and tools.
- [AI Registry and Skills CLI](ai-registry-distribution.md): compares registry listings with direct Git distribution.

## Guilds

- [Guilds concept note](https://github.com/zhiganov/itfti-website/blob/main/docs/design/guilds-itfti-atproto.md) (in itfti-website) and [fictional Atmospheric Group walkthrough](https://github.com/zhiganov/itfti-website/blob/main/docs/design/examples/guilds-itfti-atproto.md): ItF users working together as guilds, sharing practice, recognition and learning before any funding.
- [Guild workflow assessment](https://github.com/zhiganov/itfti-website/blob/main/docs/design/guild-workflow-assessment.md) (in itfti-website): how a guild could cooperate, mapped onto Atmospheric Groups ([#53](https://github.com/zhiganov/impact-to-funding/issues/53)). It recommends documentation only.
- [Guild curation assessment](https://github.com/zhiganov/itfti-website/blob/main/docs/design/guild-curation-assessment.md) (in itfti-website) and [fictional policy-change case](https://github.com/zhiganov/itfti-website/blob/main/docs/design/examples/guild-curation.md): how a guild's attributed selection of work can travel between tools ([#52](https://github.com/zhiganov/impact-to-funding/issues/52)). It adds no schema, registry or ranking.
- [Local portable records](../tools/portable-records/README.md): a JSON/Markdown round trip from #14's record design. It preserves version-bound reviews, dissent and source restrictions. Live ATProto transport remains separate.

## History

- [Scope snapshot, 2026-11-04](design-scope-2026-11-04.md): the original product and method boundary, kept verbatim. Its notes on implementation and licensing are out of date. The [project README](../README.md) has current status, and the [licence](../LICENSE) explains which licence covers what.

## Limits

- A design note describes a proposal. Working code includes the support-profile tools, local library MCP, version inspector, managed-update tool, readability check, impact badge and local portable-record converter. Each tool's guide states its checks and limits.
- Skill guidance tells the agent what to do. Whether a given host and model follow it hasn't been checked.
- Fictional cases and walkthroughs show what we expect. They aren't observed model behaviour.
- Check records list what was run. They don't show that any host, consumer, directory, funder or Atmospheric Groups deployment works with ItF beyond those checks.
- Demand and usefulness haven't been tested with real users.
- ItF doesn't supply matching, introductions or funding. Nothing here approves publication, integrations or moving money.
