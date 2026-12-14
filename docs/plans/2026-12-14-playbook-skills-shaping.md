---
shaping: true
---

# Playbooks as installable skills — Shaping

Issue: #240.

## Source

#240: "ItF ships as one skill today. Keep it as the core, and also publish each playbook in `playbooks/` as its own small skill that people can find and install by name."

Model: Firecrawl's `firecrawl/skills` is a catalogue of about ten core skills plus a few hundred generated ones, each listed separately in skills directories.

## Current system

- One skill, `SKILL.md` at the repo root, routes to four playbooks by situation: `ask-for-support`, `github-sponsorship`, `organisation-contributions`, `reconstruct-theory-of-change`.
- Each playbook links back to the core: `../SKILL.md#boundaries-that-always-apply`, `../PRIVACY.md` and files in `references/`. A playbook read on its own loses those rules.
- Channels: the Claude Code plugin `itf` (release archive) in this repo's marketplace, `npx skills add zhiganov/impact-to-funding#<tag>` for Codex and OpenCode, and a manual clone.
- Precedent: the marketplace already lists a second plugin, `itf-profile`, installed separately.

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | A person who wants help with one task can find help for that task and install it by the task's name | Core goal |
| R1 | The core boundaries and privacy rules apply in every playbook skill | Must-have |
| R2 | Each playbook is written once; a change is made in one place | Must-have |
| R3 | Installing the repo or the core skill does not install every playbook skill | Nice-to-have |
| R4 | With the core and a playbook skill both installed, the playbook does not load twice or compete for the same request | Must-have |
| R5 | A playbook skill sends the person to the core skill when they need more than its one task | Must-have |
| R6 | Playbook skills install through every channel the core uses: Claude Code plugin, `npx skills`, manual clone | Nice-to-have |
| R7 | The release check covers the playbook skills | Nice-to-have |
| R8 | Each playbook skill has its own name and description in skills directories | Must-have |
| R9 | The ItF package that Codex and OpenCode users clone keeps exactly one `SKILL.md` | Must-have |

R9 added 2026-12-14 while preparing the build brief. It is an existing invariant: `tests/package.test.mjs` asserts one `SKILL.md`, because OpenCode loads every `SKILL.md` inside an installed package.

Statuses set 2026-12-14. R0 reworded the same day: installing by task name may bring the core along; a smaller install is not the goal. R6 is nice-to-have because Claude Code plugins come first; `npx skills` and clone can follow. Until then, R8's "skills directories" means plugin marketplace listings.

## A: Entry plugins that depend on the core

Revised after the [spike](2026-12-14-playbook-skills-spike.md).

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | One plugin per playbook at `plugins/itf-<task>/` in a separate public repo, `ItFtI-org/itfti-plugins`, holding one short `SKILL.md` with a task-specific description and no playbook text | |
| A2 | Its `plugin.json` lists `"dependencies": ["itf"]`, so installing it installs and enables the core, and the core can't be disabled while it is enabled | |
| A3 | The entry skill tells Claude to invoke `itf:impact-to-funding`, then read `playbooks/<task>.md` in the base directory that skill reports, so either route ends in the core's one copy | |
| A4 | Marketplace entry per playbook in ItF's marketplace, with a `git-subdir` source pointing at `plugins/itf-<task>` in `ItFtI-org/itfti-plugins`, pinned by `sha` | |
| A5 | ItF's package test maps each entry `itf-<task>` to `playbooks/<task>.md` and fails if it is missing; the playbooks repo's own test checks its plugin files | |

## B: Generated, self-contained playbook skills

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | A build script writes `skills/<name>/SKILL.md` per playbook: generated frontmatter, the core's boundaries section, then the playbook body | |
| B2 | The script copies only the `references/` files that playbook links to, and rewrites the links | |
| B3 | A generated footer names the core skill for anything beyond this task | |
| B4 | Marketplace entry per playbook, beside `itf-profile` | |
| B5 | `npx skills add zhiganov/impact-to-funding --skill <name>` installs one playbook skill | ⚠️ |
| B6 | Keep the core and a playbook skill from both answering the same request | ⚠️ |
| B7 | The package check reruns the build and fails if the generated skills differ | |

## C: Separate listings only, no new skills

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | Sharpen the core skill's description so each playbook task is named in it | |
| C2 | Per-task sections in the README and on itfti.org, each pointing to the one core install | |

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | A person who wants help with one task can find help for that task and install it by the task's name | Core goal | ✅ | ✅ | ❌ |
| R1 | The core boundaries and privacy rules apply in every playbook skill | Must-have | ✅ | ✅ | ✅ |
| R2 | Each playbook is written once; a change is made in one place | Must-have | ✅ | ✅ | ✅ |
| R3 | Installing the repo or the core skill does not install every playbook skill | Nice-to-have | ✅ | ❌ | ✅ |
| R4 | With the core and a playbook skill both installed, the playbook does not load twice or compete for the same request | Must-have | ✅ | ❌ | ✅ |
| R5 | A playbook skill sends the person to the core skill when they need more than its one task | Must-have | ✅ | ✅ | ✅ |
| R6 | Playbook skills install through every channel the core uses: Claude Code plugin, `npx skills`, manual clone | Nice-to-have | ❌ | ❌ | ✅ |
| R7 | The release check covers the playbook skills | Nice-to-have | ✅ | ✅ | ✅ |
| R8 | Each playbook skill has its own name and description in skills directories | Must-have | ✅ | ✅ | ❌ |
| R9 | The ItF package that Codex and OpenCode users clone keeps exactly one `SKILL.md` | Must-have | ✅ | ❌ | ✅ |

**Notes:**

- A passes R0 and R1 through plugin dependencies (A2): installing an entry plugin by its task name brings the core with it. A fails R6 only: `npx skills` has no dependency mechanism.
- A passes R9 because the entry plugins live in a separate repo (A1, A4); a clone of ItF contains none of them. Before this, with plugins under `./plugins/` in ItF, A failed R9.
- B fails R9: its generated skills sit under `skills/` in the ItF repo.
- A passes R4 because the entry skill holds no playbook text (A1, A3). Whichever skill Claude picks, the core's single copy of the playbook is what loads.
- B fails R3 and R6 on B5: it is unknown what `npx skills add zhiganov/impact-to-funding` does once the repo holds more than one skill. It may prompt, or install everything with `-y`. The current install docs use that exact command.
- B fails R4 on B6: the core and a playbook skill would carry the same playbook text. The spike found no configuration that stops both from triggering; plugin skills are namespaced, so both always load.
- C fails R0 and R8: nothing new can be installed or listed on its own.

## Decision

**Selected: shape A** (2026-12-14). It passes every must-have. Its one failure is R6, a nice-to-have: `npx skills` and manual clone get no playbook skills until that channel is taken up.

**Repo renamed** (2026-12-14, twice): `ItFtI-org/itf-playbooks` → `itf-plugins` → `itfti-plugins`, so one public repo can hold every ItFtI plugin: the ItF entry plugins now, and later the built `itf` core (#216), `itf-profile` and FtI's publisher skills (funding-to-impact#79). Its tests treat every `plugins/` folder as an entry plugin; the core will need its own rule when it moves in.

Open before building:

- Routing tested on 2026-12-14 (three Sonnet runs, see the spike): every route ended in the core and one read of the playbook. A3 now points at the playbook through the core skill's reported base directory, so Claude doesn't search for it.
- Detailed below; sliced in the [slices doc](2026-12-14-playbook-skills-slices.md).

## Detail A: Concrete affordances

### Places

| # | Place | Description |
|---|-------|-------------|
| P1 | Plugin marketplace (Claude Code) | `/plugin` or `claude plugin install`: where a person finds and installs a plugin |
| P2 | Claude Code session | The conversation where the person asks for help |
| P3 | Core plugin `itf` (installed) | The core skill, its boundaries and its playbook files |
| P4 | ItF repository (maintainer) | `zhiganov/impact-to-funding`: core source, marketplace and package test |
| P5 | Playbooks repository (maintainer) | `ItFtI-org/itfti-plugins`: the entry plugins and their own test |

### UI affordances

| # | Place | Component | Affordance | Control | Wires Out | Returns To |
|---|-------|-----------|------------|---------|-----------|------------|
| U1 | P1 | marketplace | Listing for `itf-<task>`: name and task description | render | — | — |
| U2 | P1 | marketplace | Install `itf-<task>@impact-to-funding` | click | → N3 | — |
| U3 | P1 | marketplace | Install message naming `itf` as installed with it | render | — | — |
| U4 | P2 | session | Person's request, such as "help me ask a foundation for support" | type | → N4 | — |
| U5 | P2 | session | Guided draft, following the core playbook and boundaries | render | — | — |
| U6 | P4 | terminal | ItF `npm test` result for entry-plugin marketplace entries, naming what is wrong | render | — | — |
| U7 | P4 | docs | "Install one task" section in `docs/install.md` and the README | render | → U2 | — |
| U8 | P5 | terminal | Playbooks repo `npm test` result for its plugin files, naming what is wrong | render | — | — |

### Code affordances

| # | Place | Component | Affordance | Control | Wires Out | Returns To |
|---|-------|-----------|------------|---------|-----------|------------|
| N1 | P5 | entry plugin | `plugins/itf-<task>/.claude-plugin/plugin.json`: name, version, description, `"dependencies": ["itf"]` | config | — | → N3, → N8 |
| N2 | P2 | entry plugin | `plugins/itf-<task>/skills/<task>/SKILL.md`: task description; body invokes `itf:impact-to-funding`, then reads `playbooks/<task>.md` in the base directory it reports | invoke | → N5, → N6 | — |
| N3 | P1 | Claude Code | Installer: installs and enables `itf` at the same scope | call | → S2, → U3 | — |
| N4 | P2 | Claude Code | Skill selection: matches the request against the descriptions of N2 and N5 | call | → N2 or → N5 | — |
| N5 | P3 | core skill | `itf:impact-to-funding`: routing, boundaries, privacy | invoke | → N6 | — |
| N6 | P3 | core skill | `playbooks/<task>.md`, the one copy | read | — | → U5 |
| N7 | P4 | package test | Entry-plugin test in ItF's `tests/package.test.mjs`: each S1 entry named `itf-<task>` has a `git-subdir` source at `plugins/itf-<task>` in `ItFtI-org/itfti-plugins`, a `sha` pin and a version; `playbooks/<task>.md` exists; the package still holds one `SKILL.md` | call | → U6 | — |
| N8 | P5 | playbooks test | Test in `ItFtI-org/itfti-plugins`: each plugin's name matches its folder; the only dependency is `itf`; the folder holds only `.claude-plugin/`, `skills/` and an optional README; the skill names `playbooks/<task>.md` and stays short | call | → U8 | — |

### Data stores

| # | Place | Store | Description |
|---|-------|-------|-------------|
| S1 | P4 | `.claude-plugin/marketplace.json` | One entry per entry plugin, `git-subdir` source in `ItFtI-org/itfti-plugins`, pinned by `sha` |
| S2 | P1 | Installed plugins (user settings) | Records `itf-<task>` and `itf` as installed and enabled |

Reads: S1 → U1 (listing) and → N7 (version check). S2 → N4 (which skills are available).

### Notes

- The entry plugins live in their own repo so a clone of ItF keeps one `SKILL.md` (R9). They stay listed in ItF's marketplace, so the `itf` dependency resolves within one marketplace.
- An entry plugin changes only when ItF's marketplace moves its `sha` pin. The core comes from a release archive, and a bare-name dependency accepts any `itf` version. N7 ties each entry name to a playbook file, so renaming a playbook fails ItF's own test until the entry is renamed too.
- `github-sponsorship` keeps the core's narrow trigger: its entry description names only GitHub Sponsors material and `FUNDING.yml`.

## Spike

Done for X1-Q3 and X1-Q4: see the [spike](2026-12-14-playbook-skills-spike.md). It found plugin dependencies, which revised shape A. The `npx skills` questions wait until R6 is taken up.

| # | Question | When |
|---|----------|------|
| X1-Q3 | How does Claude Code choose between two installed skills whose descriptions cover the same request? Can the core skill hand a request to an installed playbook skill, or the reverse? | Now |
| X1-Q4 | Can a marketplace plugin point at a subfolder of the release archive, or does each playbook plugin need its own archive or `./plugins/<name>` folder? | Now |
| X1-Q1 | What does `npx skills add owner/repo` do when a repo has a root `SKILL.md` and more skills under `skills/`: install only the root, prompt, or install all? With `-y`? | With R6 |
| X1-Q2 | How does `--skill <name>` select a nested skill, and does it work with a `#<tag>` pin? | With R6 |

Acceptance (now): we can describe how a playbook skill ships as a Claude Code plugin, and what happens when the core and a playbook skill are both installed in Claude Code.
