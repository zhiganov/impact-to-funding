# Groups pilot plan: shared work on a local PDS, then in a local group

**Date:** 2026-12-03. **For:** [#21](https://github.com/zhiganov/impact-to-funding/issues/21)'s
first acceptance item. **Status:** stage A ran on 2026-12-03 and all nine steps
passed ([results](https://github.com/zhiganov/impact-to-funding/issues/21#issuecomment-7372257812)). Stages B and C haven't run and need their own approval. Stage B (with B2) was approved on 2026-12-13 and ran that day: B passed, B2 stopped at step 2 ([results](https://github.com/zhiganov/impact-to-funding/issues/21#issuecomment-7669435166)). Stage B3 ran the same day: identity and public records moved, the member space did not ([results](https://github.com/zhiganov/impact-to-funding/issues/21#issuecomment-7680510963)).

The pilot checks whether ItF's project and guild records
([`tools/itfti-records`](../../tools/itfti-records/README.md), from #177) work
on real ATProto software that works together. It runs entirely on one machine,
with invented accounts and synthetic records. Nothing touches a real account,
a public host or the public network's relays.

It tests technical behaviour only: whether the records can be written, read,
refused and exported as designed. It says nothing about whether people find
this useful, or about impact.

## What it can show

| Stage | Question |
|---|---|
| A. Member space on a PDS | Can a project account hold an `org.itfti.work` space with a member list, and can two contributors write ItF records into it from their own accounts? |
| B. Space in a group | Can the same records live in a group's space on group-host, with roles deciding who reads and writes? |
| B2. Group account through certified-group-service | Can several members write ItF records to one group account on a PDS, with roles deciding who may write? (Public records only: no spaces.) |
| C. Independent reader (optional) | Can software other than the one that wrote the records read them? |

Stage A doesn't depend on B. If B fails, A's results still stand.

## Pins

Record the exact versions at the start of a run; if any have moved, note it
and pin what was used.

| Component | Pin | Notes |
|---|---|---|
| Spaces spec | proposals [`9624615`](https://github.com/bluesky-social/proposals/blob/9624615ac48b9c77ee1a37967e3dc8c13865dfc9/0016-permissioned-data/README.md) (beta, 2026-12-01) | |
| Atmosphere Groups spec | [`6bb0f3a`](https://tangled.org/atmospheregroups.org/spec/blob/6bb0f3a81381722e627432a0d3473cc12e31f0a1/spec.md) (beta, 2026-12-01) | |
| Local PDS and PLC (stage A) | `@atproto/dev-env` 0.7.29, which runs `@atproto/pds` ^0.6.1 | Starts a PDS and a PLC directory locally, so no domain is needed. |
| Group host (stage B) | [group-host](https://knotless.dev/chadtmiller.com/group-host) at `d14e439` (after 0.10.0) | Its `just dev` starts its own reference PDS, PLC, host and console. |
| certified-group-service (stage B2) | [hypercerts-org/certified-group-service](https://github.com/hypercerts-org/certified-group-service) at `9e0e974` (0.7.0) | Runs in front of a local PDS from `@atproto/dev-env`. |
| ItF records | `tools/itfti-records` at `64488a7` (#178 merged) | |
| Node | 22 or later (group-host asks for its `.node-version`) | |

**Unverified before running:** group-host's harness pins `@atproto/dev-env`
0.6.26, whose PDS (`^0.5.43`) predates the stable PDS's Spaces support. How
its members write into a group's spaces in that setup isn't checked. This is
the first thing stage B finds out.

## Stage A: a member space on a local PDS

Accounts: `project.test` (the project; `project` is a reserved handle, so the
run used `opendoor.test`), `mira.test` and `ren.test`
(contributors), `outsider.test` (never a member). All invented.

| Step | What it shows | Evidence kept |
|---|---|---|
| 1. Start dev-env and create the four accounts. | The local network runs. | Versions and the accounts' DIDs. |
| 2. As `project.test`, create an `org.itfti.work` space (key `self`) with the member policy, members Mira and Ren. | A project owns a space with a member list. | The `createSpace` response and the space's `at:space/` address. |
| 3. Mira and Ren each write one `org.itfti.contribution` and one `org.itfti.need` into the space, from their own accounts. | Contributors write their own records into a shared space. | The records' addresses and CIDs, and that each sits in its author's repo. |
| 4. As `project.test`, write an `org.itfti.decision` on Ren's contribution, pointing at its exact CID. Ren writes an `org.itfti.concern`, then withdraws it by setting `status` to `withdrawn`. | Decisions bind exact versions; withdrawn concerns stay on record. | Both records before and after the withdrawal. |
| 5. Mira reads Ren's records through a space credential. | Members can read each other's work. | The read, and the HMAC check on it. |
| 6. `outsider.test` tries to read the space. | Non-members are refused. | The exact error. Note whether it says "not found" or "not authorised": #21's "access denied, not deleted" case. |
| 7. Remove Ren from the member list, then Ren tries to read and to write. | Removal stops access; Ren's past records stay in Ren's repo. | Errors, and Ren's repo still holding the old records. |
| 8. Ren edits the contribution from step 3. | A later edit doesn't inherit the decision. | The new CID differing from the one the decision points at. |
| 9. Export the space with `getRepo` and convert it to readable Markdown. | A copy outside ATProto exists. | The STAR archive and the Markdown. |

## Stage B: the same records in a local group

Uses group-host's own local network. Accounts `alice.test` and `bob.test` come
with it; add `outsider.test` if it allows.

| Step | What it shows | Evidence kept |
|---|---|---|
| 1. Start group-host with `just dev`. | The host runs locally. | Its commit and the versions it reports. |
| 2. As Alice, start a group in the console. Add Bob as a member. | A group with two members and the default roles exists. | The group's DID and its `org.atgrp.membership` records. |
| 3. Create an `org.itfti.work` space in the group, granting `read` and `write` to the member role. | A group accepts ItF's own space type. | The space's policy record. If custom space types aren't possible through the console or `atgrp`, record that and stop stage B here. |
| 4. Alice and Bob each write an `org.itfti.contribution` into the space. | Members write ItF records into a group space. | Addresses and CIDs. |
| 5. Write `org.itfti.group` (kind `guild`) as the group. | An app can write as the group through the host's sign-in. | The record, and which member authorised it. |
| 6. An outsider, then Bob after removal, try to read the space. | Roles, not the roster, decide access; removal stops it. | The exact errors. |

## Stage B2: a group account through certified-group-service

Added on 2026-12-13. Runs after stage B, on a local PDS and PLC from
`@atproto/dev-env`, with certified-group-service in front of it. Accounts:
`alice.test` (owner), `bob.test` (member), `outsider.test`. All invented.
certified-group-service writes to the group's public repo; it has no spaces,
so this stage tests shared writing and roles, not private records.

| Step | What it shows | Evidence kept |
|---|---|---|
| 1. Start the PDS and PLC, then certified-group-service pointed at them. | The service runs locally. | Its commit and the versions. |
| 2. As Alice, register a group. Add Bob as a member. | A group account with an owner and a member exists. | The group's DID and the member list. |
| 3. Alice and Bob each write an `org.itfti.contribution` to the group's repo through the service. | Members write ItF records as the group. | Addresses, CIDs, and the service's record of who wrote each. |
| 4. As the group, write `org.itfti.group` (kind `guild`). | The group can describe itself in ItF's terms. | The record and who wrote it. |
| 5. Bob tries to edit Alice's contribution; the outsider tries to write. | Roles decide who may write and edit. | The exact errors. |
| 6. Remove Bob; Bob tries to write. Read the audit log. | Removal stops writes; the log records what happened. | The error and the log entries. |

## Stage B3: a project account becomes a group

Added and approved on 2026-12-13 (itfti-website#117: "the project account becomes the group"). Local only, on group-host 0.15.0 and `@atproto/dev-env` 0.7.29, with invented accounts: `opendoor.test` (the project), `mira.test` and `ren.test` (contributors), `alice.test` (who brings it to the host), `outsider.test`.

| Step | What it shows | Evidence kept |
|---|---|---|
| 1. As `opendoor.test`, publish an `org.itfti.project` and create an `org.itfti.work` member space with Mira and Ren as members. Mira writes a contribution into it; the project writes a decision on it by URI and CID. | The starting point: a project with a member space on an ordinary PDS. | DIDs, addresses, CIDs. |
| 2. Alice brings `opendoor.test` to group-host (`atgrp account import`, with the PDS's emailed code). | An account becomes a group, keeping its DID. | `checkImport`'s plan, and the DID before and after. |
| 3. Read everything back from the host. | Addresses survive: the project record, the space, Mira's contribution, the decision's reference. | The same URIs and CIDs, read from the new place. |
| 4. Read the shared work with the app's own `src/spaces.js`. | app.itfti.org sees the group's shared work after the move. | What it reads. |
| 5. An outsider tries to read. | Access still holds after the move. | The error. |

## Stage C: an independent reader (optional)

Try reading the stage A space with software that didn't write it: PDSls, which
switched to `at:space/` addresses on 25 November, if it can reach a local
network, or the stock `@atproto/api` client in a separate script. Record which
was used. If neither can reach the local setup, record that and skip.

## Limits and approvals

| Item | Limit |
|---|---|
| Who approves | The repository owner, in a comment on #21, before any run. One approval covers stages A to C. |
| Where it runs | One machine: a Claude Code session (needs a permission rule allowing the build, since one was refused on 3 December, see #179) or the owner's own computer. |
| Time | Half a day of work across the stages. Stop at the limit and record where it got to. |
| Attempts | Up to three tries per step. A step that fails three times is recorded as failed, not worked around. |
| Spending | None. Everything is local. No cloud servers, domains or paid services. |
| Accounts and credentials | Invented test accounts only, with the setups' own test passwords. No real account, app password or token. Nothing is written to the public network. |
| Data | Synthetic records only, from `tools/itfti-records/examples` or written for the pilot. No private pilot material, real people or real projects. |
| What's kept | Versions, DIDs and addresses of test accounts, record CIDs, error messages, and a short write-up. Kept in a public comment on #21, since everything is invented. |
| Cleanup | Stop both setups and delete their data folders and the cloned repositories. Confirm nothing is left running. |

## What's ready and what isn't

| Ready | Not ready or unverified |
|---|---|
| The record lexicons, validated (#178). | Whether group-host's local PDS supports members writing into group spaces. |
| Stable PDS 0.6.1 with Spaces, and dev-env 0.7.29 to run it locally. | Whether group-host lets an app create a custom space type such as `org.itfti.work`. |
| group-host 0.10.0, open source, with a local setup. | Whether PDSls can read a local network. |
| Both specs in beta, pinned. | Permission to build and run it in a Claude Code session (#179). |

## After the run

Post the results on #21 and #177, stage by stage, claiming only what was
tested. Then decide one of three things, as #21 asks:

- **Build:** the records work; next is an app surface (app.itfti.org or the
  My Community module).
- **Ask upstream:** something the design needs is missing; raise it with the
  Groups working group or group-host, with the evidence.
- **Stop:** the approach doesn't fit; record why.

Don't respond to a failure by adding another host or runner.
