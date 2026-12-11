# Brief: unclaimed project pages with outside readings

**For:** an agent working across `zhiganov/impact-to-funding`, `zhiganov/itfti-website` and `zhiganov/itfti-server`. **Strategy issue:** [#198](https://github.com/zhiganov/impact-to-funding/issues/198). **Design:** [Project pages](https://github.com/zhiganov/itfti-website/blob/main/docs/design/project-pages-design.md).

## Goal

An account can publish a project page for a project it doesn't run, with an outside reading of that project's theory of change (`view: "inferred"`). The page says plainly that the project hasn't claimed it and didn't write the reading. It works through the app's draft import and through the hosted MCP's `project_publish`.

The first user is the `citizen-infra.org` account (Citizen Infrastructure). The first project is Nagasaki Living Lab.

## Decided by Artem on 2026-12-04

- Seed app.itfti.org publish-first: pages go up before the project is asked. The project can later claim its page or ask for removal.
- `citizen-infra.org` holds these pages.
- Ordinary project pages keep the current rule: only `stated` theories.

## Design

These are proposals. Raise anything that doesn't fit what you find in the code.

### 1. Mark a project as unclaimed (impact-to-funding)

Add an optional boolean `unclaimed` to `org.itfti.project` in `tools/itfti-records/lexicons`. `true` means the account that holds the record doesn't run the project. Leaving it out means the holder runs it.

Add validator tests and a fictional example. The project-draft format then accepts `unclaimed` in `project`, because it follows the lexicon. Check `draft.mjs` and the draft tests.

### 2. Allow an inferred theory only on an unclaimed project (website, then server)

Today these places refuse anything but `stated`:

- website: `app/src/api.js` line 262 and `app/src/project-editor.js` line 168;
- server: `src/projects.js` lines 64 and 93, and `src/rules/api.js` line 240.

New rule: the holder may publish an `inferred` theory for its own project record when that record has `unclaimed: true`. Everything else stays `stated` only.

The server's `src/rules/` files are byte-for-byte copies of the website's rules, pinned in `src/rules/SOURCE.json`. Change the website first, then sync the files into the server and update the pins. Copy the lexicon the same way.

### 3. Show it on the project page (website)

`app/src/project-view.js` shows only `stated` theories (`statedTheories`, line 75). For an unclaimed project, show the holder's theories instead, latest first, with the same "Earlier versions" list.

At the top of an unclaimed page, before the project details, show:

> *{holder display name}* made this page. *{project name}* hasn't claimed it and didn't write the theory of change below.
>
> If you run *{project name}*, you can claim this page or ask for it to be removed: *{link}*

Title the theory section "Outside reading by *{holder display name}*" instead of "Theory of change".

For now the link goes to the holder's Bluesky profile (`https://bsky.app/profile/{handle}`). How removal requests are handled is still an open choice on #198, so keep the link easy to change.

### 4. Edit it (website)

- The project form gets a checkbox labelled "I don't run this project". It sets `unclaimed`.
- Draft import accepts `project.unclaimed` and an inferred theory when `unclaimed` is true. Otherwise keep today's message.
- The editor's version list and delete options follow the same rule as the page.

### 5. Publish it from an agent (server)

- `project_publish` accepts an inferred theory when the draft sets `project.unclaimed: true`, or when it updates an existing unclaimed project.
- `project_list` returns inferred theories for unclaimed projects.
- `theory_unpublish` can remove them.
- The confirmation page shows the same notice as the public page, so the person approving sees exactly what visitors will see.

### 6. Update the ItF guide (impact-to-funding)

`references/project-draft-handoff.md` says project pages take only stated theories. Describe both cases: your own project (stated) and an unclaimed page (inferred, with `unclaimed: true`). This also settles [#197](https://github.com/zhiganov/impact-to-funding/issues/197).

## Order

Separate pull requests, in this order, each merged before the next starts:

1. impact-to-funding: lexicon, validator, examples.
2. itfti-website: rules, page, editor and import.
3. itfti-server: synced rules and lexicon, MCP tools, confirmation page.
4. impact-to-funding: the guide. It changes the skill, so it needs its own PR.

## Out of scope

- Claiming a page or moving it to the project's account (slice 7).
- A removal workflow beyond the link.
- The project index and search.
- Readings listed by an owner (slice 5).

## Done when

- `citizen-infra.org` can publish the Nagasaki Living Lab draft, with `unclaimed: true` and an inferred theory, through app import and through `project_publish`.
- The public page shows the notice, the outside reading and the link.
- An ordinary project still can't get an inferred theory, in the app or through the MCP. Tests cover both cases in each repo.
- Screenshots of an unclaimed page at 390px and 1280px, using fictional records.

## Limits

Any account can mark a project as unclaimed and publish a reading of someone else's work. Accounts could already publish a project record about anything, so this adds no new kind of claim, but it makes outside readings visible. The notice and the link are the safeguards.
