# Hey Nabu as a funder-research source

An assessment from 2026-11-21. It asks whether ItF's funder research should use [Hey Nabu](https://heynabu.ai/), and how.

**Recommendation:** treat it as an optional secondary source, like an aggregator listing. Don't change the skill yet. Hey Nabu is invitation-only, so most builders can't use it.

## What it is

Hey Nabu is an MCP connector that serves researched "experts" on making change. Each expert reads chosen sources every day and keeps the stories that fit its focus. Research behind each expert records organisations, funders, funding and initiatives, with sources and the date each was read. AI agents tried to disprove its claims, and it keeps what they found.

It's an early alpha from a small team, "by invitation", with a waitlist. Sign-in is by emailed link. On the date of this assessment it served ten experts, all built for Mycelial and open to every invited reader.

Three experts touch ItF's work:

- **Systemic Philanthropy:** how funders decide and move money, including paying for coordination and for the upkeep of shared tools.
- **System Change:** how systemic change gets made and funded, told from inside the work.
- **Reaching People:** how ideas and tools get taken up and passed on.

## The test

One question, asked through the connector on 2026-11-21 (server version 0.17.0): which funders pay for open-source maintenance and community coordination, rather than new projects?

**What it held:**

- **Funders and programmes with terms:** the [Sovereign Tech Fund](https://www.sovereign.tech/programs/fund), with its €50,000 minimum, licence rules and four criteria; GitHub's Secure Open Source Fund, at $10,000 per project; the [Marguerite Casey Foundation](https://caseygrants.org/)'s multi-year general operating support, by invitation; and the [Participatory Grantmaking Community](https://www.participatorygrantmaking.org/), including its own thin budget.
- **Field figures:**
  - Invest in Open Infrastructure counted $663 million across 94 open infrastructures from 2001 to 2026. Only $64 million paid to keep them running.
  - About 20% of direct grants to open infrastructure pay for operations.
  - Bridgespan found that field catalysts had a median annual funding gap of $2.5 million.
- **Gaps it named itself:** for example, whether funding for a collaboration's backbone lasts after its first three to five years.

**What it lacked:**

- **Smaller open-source grant programmes:** NLnet's funds, NumFOCUS small grants and Alpha-Omega were missing. A web search found them, so a builder would still need one. I filed this gap with Hey Nabu.
- **Some summaries:** many story results had no summary, only a title and link.
- **Reliability:** two of the first five searches failed with a server error. Simpler wording worked. No later search failed.

The full findings are in [Who pays for maintenance and coordination](https://github.com/ItFtI-org/itfti-brain/blob/main/docs/research/2026-11-21-maintenance-and-coordination-funding.md). Two later questions are in the [research notes](https://github.com/ItFtI-org/itfti-brain/blob/main/docs/research/itf-research-index.md).

## Each tool, tried on 2026-11-21

| Tool | What it gave | What it means for ItF |
|---|---|---|
| Search (`search_items`) | Stories and structured records: organisations, funders and initiatives with terms, first steps and costs. | The most useful tool for funder leads. Two of the first five searches failed with a server error; simpler wording worked, and no later search failed. |
| How a field works (`how_it_works`) | A map of the field, plus objections that AI agents found against each claim, who gains from a claim, and known traps. One answer ran to 86,000 characters. | Read it in full. Its objections changed one of our findings: coordination funding is scarce to keep going, not to start. Our first summary missed that. |
| Expert definitions (`read_definition`) | The Systemic Philanthropy expert is written for wealth holders and their advisers, with members of Forward Global as its archetype. It won't recommend which organisation should receive money. | Its framing is the funder's side. That suits FtI, and helps builders understand funders. It won't pick funders for a builder. |
| Ladder (`read_ladder`) | Not built for the Systemic Philanthropy expert yet. | Not usable for ItF's questions today. |
| What's new (`top_scoring`) | The strongest recent stories, scored for fit. The week to 2026-11-21 included IVAR on recruiting residents to make grants. | A quick way to see what changed this week in funder practice. |

## How it works

From the connector's answers on 2026-11-21, and from its [privacy page](https://heynabu.ai/privacy), read the same day. We haven't seen its code.

**Confirmed by its privacy page.** It names six services it runs on:
- **Supabase:** the database and sign-in, with servers in London.
- **Vercel:** runs the site, a Next.js app.
- **Trigger.dev:** runs the scheduled jobs that read the feeds.
- **Voyage AI:** turns a question into numbers (embeddings), so search can match by meaning. It sees the question.
- **Anthropic:** reads the articles, scores them and writes the summaries. It also reads notes sent to the editors, and any exchange a person chooses to send. It never receives searches.
- **Resend:** sends sign-in and account emails. It also receives the newsletters experts subscribe to, which are one kind of source.

**Shown clearly by the answers:**

- **Front door:** a hosted MCP server at `https://heynabu.ai/api/mcp`. People sign in with an emailed link; there's no password. A connector's tokens renew themselves and expire within thirty days. Every answer gives the server version (0.17.0 on that date). The usage guide is served live by the same server, with a separate guide for people allowed to change experts.
- **Experts are separate collections.** Each has a written focus paragraph, a relevance threshold (usually 60 out of 100) and, for some, a longer written definition.
- **Two stores behind each expert:**
  - **Stories:** articles from feeds and newsletters, each with a generated summary, a relevance score, a genre and a date. Summaries never include the article text.
  - **A register** of about 16 record types: organisations, funders, grants, initiatives, events, sources, saved searches, and a cause-and-effect map of the field made of nodes, edges, loops, patterns, regimes, transitions, roles and money flows.
- **Every register field records where it came from:** stated by a source, parsed, inferred, copied, absent or unknown. Each record has a review status and says whether checking supported or contradicted it.
- **It's a licensed service.** Organisations and people hold licences. Each month a licence's fee is shared between the experts its look-ups used, and the people who made an expert are paid a part.

**Inferred, fairly confidently:**

- **Search combines keywords and meaning.** Results say whether they matched by keyword, by meaning or by name.
- **AI research passes write the register, and other agents check it.** Records mention passes, retries and three "refuters" per claim. A person approves an expert before it goes live, but doesn't read every record.
- **"How a field works" walks the cause-and-effect map** from the nodes nearest the question, matches known traps, and attaches objections. That's why its answers are large.
- **Design decisions are kept as a numbered log,** cited as "decisions/078" and similar.

**Not known:**
- how often feeds are read and registers refreshed;
- which Anthropic models it uses, and how the research passes run;
- how the ladder's "heat map" is built;
- why two early searches failed, and why many stories have no summary.

## How it compares with ItF's architecture

The two are built in nearly opposite ways.

| | Hey Nabu | ItF |
|---|---|---|
| **What it is** | A hosted service: a web app, a database and a remote MCP server. | A skill: Markdown instructions the person's own agent loads, plus optional local tools. |
| **Hosting plans** | Already hosted. | Optional hosted endpoints are planned but not scheduled: the reference library on Railway ([#96](https://github.com/zhiganov/impact-to-funding/issues/96)), and FtI's funding-discovery server. Local use would stay available, and the library would still be the repo's curated one. |
| **Where it runs** | On its servers: Vercel, Supabase in London, and scheduled jobs on Trigger.dev. | On the person's machine, inside their agent. There's no ItF server. |
| **Knowledge** | A large, growing store: stories from feeds read daily, and a register written by AI research passes. | A curated [reference library](../references/library/README.md) in the repo: five cases, two patterns and three lenses. An optional local, read-only [MCP server](../mcp/README.md) serves the same library through three tools, from a snapshot prepared at a given commit. |
| **Who does the AI work** | Hey Nabu calls Anthropic to score and summarise, and Voyage AI for search. | The person's agent does the reasoning. ItF makes no model calls of its own. |
| **Data about the person** | An account and sign-in, search notes kept per account, and usage counted for licences. | No account. Nothing leaves the machine unless the person chooses, for example a public check-back note. |
| **Freshness** | Continuous: feeds are read on a schedule. | At install or update: a new release, and a new library snapshot for the MCP server. |
| **Business model** | Licences, with fees shared between the people who make each expert. | Free and open: MIT for software, CC BY-SA 4.0 for written content. |

In short, Hey Nabu is a curated, server-side knowledge service an agent queries. ItF is guidance that shapes how the agent works, with the person's material staying local. They fit together: ItF can treat Hey Nabu as one optional source, like an aggregator.

## How it fits ItF's funder-research rules

The [support-brief playbook](../playbooks/ask-for-support.md) asks the agent to:

- prefer each funder's own page to aggregator listings, and label which is which;
- record open, rolling or closed status with the date checked;
- list the checks still needed.

Hey Nabu fits that if the agent treats it as an aggregator:

- **Label leads** from it as "from Hey Nabu", with the date asked.
- **Follow each lead to the funder's own page** before stating terms or round status. Hey Nabu gives its own sources' dates. A round can close after its research was done.
- **Say what it lacked,** then search the web for the rest, as Hey Nabu's own guidance also asks.

Its strength is context a funder page doesn't give. It shows who funds coordination, and how thin upkeep funding is. A builder can use that to frame a request, for example by asking for operations money in its own right.

## Privacy

From its [privacy page](https://heynabu.ai/privacy), read on 2026-11-21:

- **Searches aren't stored.** A question is sent to Voyage AI to be matched, then discarded. It's never sent to Anthropic.
- **A note of each search is kept, linked to your account:** which sources were searched, how many results came back, how close the nearest was, and how long it took. It doesn't contain the question. It stays, without your name, after you delete your account.
- **Usage is counted.** Administrators see how many look-ups each person makes and which experts they read, never what they searched. An organisation's owners see its monthly total once at least five people made look-ups.
- **Notes to the editors are kept until you ask for deletion.** These are coverage requests and suggestions. An agent should file only the missing subject, never the builder's situation.
- **An exchange you choose to send** (question, answer and your correction) is kept for 90 days, with identifying details removed.
- **Rights:** a copy, correction and deletion, through your account page or privacy@ml.heynabu.ai. Complaints go to the UK Information Commissioner's Office.

Don't send private evidence or other people's details in a question.

## Limits

- **Access:** it's invitation-only, so it can't be a default step in the skill.
- **One test:** this assessment rests on a single funding question on one day. It doesn't measure coverage across ItF's other tasks.
- **Editorial judgement:** each expert's focus is set by the organisation it was built for. A lead's absence from Hey Nabu says nothing about whether a funder exists.

## Next steps

The [optional writing tools](optional-writing-tools.md) guide now has a Hey Nabu section, with connection steps and the privacy note above.

Once it's open to more builders, consider one line in the support-brief playbook: treat Hey Nabu leads like aggregator leads.

## Update, 11 December 2026

A map of Hey Nabu's experts on 11 December is in ItFtI's private repository (`docs/research/2026-12-11-hey-nabu-map.md` in itfti-brain). It now serves 13 experts, up from ten, holding about 70,800 scored stories. Every expert is marked open to everyone among its readers; this doesn't say whether sign-up is still by invitation, so the access limit above still stands until checked.

The experts that bear most on ItF's work:

- **The Future of Philanthropy:** how funders give and decide.
- **System Change:** whether work changes a system, and what to fund.
- **Reaching People:** how a new practice or tool gets taken up.
- **Regenerative Wealth:** family offices as funders.

None covers open-source or digital-commons funding, community infrastructure, facilitation or funders' published grant data. That's a gap in Hey Nabu's research, not evidence that nobody funds this work, and it limits how much it can add to ItF's funder research in those fields. The recommendation above is unchanged.
