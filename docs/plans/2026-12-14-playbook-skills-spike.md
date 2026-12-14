---
shaping: true
---

# Playbook skills spike: Claude Code plugins

Part of the [shaping doc](2026-12-14-playbook-skills-shaping.md). Answers taken from the Claude Code docs (code.claude.com/docs) on 2026-12-14, against Claude Code 2.1.346.

## Context

Shape B failed R4: with the core and a self-contained playbook skill both installed, nothing stopped both from answering the same request. Shape A failed R0, R1 and R6 because an entry skill can't work without the core, and we didn't know how to make one plugin require another.

## Goal

Learn how a playbook skill ships as a Claude Code plugin, and what happens when the core and a playbook skill are both installed.

## Questions

| # | Question |
|---|----------|
| X1-Q3 | How does Claude Code choose between two installed skills whose descriptions cover the same request? Can one hand a request to the other? |
| X1-Q4 | How can a playbook plugin point at its files? |

## Answers

### X1-Q3: overlapping skills

- Plugin skills are namespaced as `/plugin-name:skill-name`, so the core skill and a playbook skill always both load. No precedence rule picks one.
- Claude reads every skill's name and description on each request and picks by match. The docs warn that vague or overlapping descriptions can make it load the wrong skill.
- A skill can use the Skill tool to invoke any available skill, including another plugin's.

So shape B can't stop competition by configuration. The only levers are the descriptions, which the model may still read either way.

### New finding: plugin dependencies

A plugin can list other plugins it needs in `dependencies` in `.claude-plugin/plugin.json`:

- **Install:** Claude Code also installs and enables each dependency at the same scope.
- **Disable:** Claude Code refuses to disable a plugin that another enabled plugin needs.
- **Uninstall:** dependencies installed this way stay until `claude plugin prune`.
- **Version ranges** resolve against git tags named `<name>--v<version>`. ItF tags releases as `v<version>`, so a bare-name dependency (`"itf"`) is the one that works today.
- **Same marketplace:** resolution across marketplaces is off by default, so the playbook plugins belong in this repo's marketplace.
- **Local testing:** `claude --plugin-dir ./itf --plugin-dir ./plugins/<name>` loads both, and the local core satisfies the dependency.

This is the mechanism shape A was missing (A2).

### X1-Q4: where a playbook plugin's files live

- A marketplace entry can use a relative path (`./plugins/<name>`), like `itf-profile` does.
- A `git-subdir` source fetches one folder of a git repo, pinned with `ref` or `sha`.
- An `archive` source takes only `url` and `sha256`. It can't select a subfolder.

A playbook plugin that holds only a short entry skill fits the relative-path pattern `itf-profile` already uses.

## Routing test, 2026-12-14

A minimal entry plugin `itf-ask-for-support` (one `SKILL.md`, `"dependencies": ["itf"]`) and a copy of the itf 0.10.0 plugin, loaded with `--plugin-dir` in one `claude -p` session each. Model: Sonnet. Claude Code 2.1.346. The dependency resolved with no error, and only one `itf` loaded.

| Prompt | Skills invoked, in order | Playbook read |
|---|---|---|
| Draft a foundation request for an open-source project | `itf-ask-for-support:ask-for-support`, then `itf:impact-to-funding` | Once, then `funding-and-review.md` |
| Work out what difference a repair café makes | `itf:impact-to-funding` only | None needed; read `learning.md` |
| "Using the Impact to Funding skill", write a council support request | `itf-ask-for-support:ask-for-support`, then `itf:impact-to-funding` | Once, after two file searches |

What this shows:

- Every route ended in the core skill and one read of the playbook.
- The entry skill caught support requests, even when the person named the core. The hand-off still worked.
- A non-support request went straight to the core. The entry skill didn't over-trigger.
- In the third run Claude searched for the playbook before reading it. Give the entry skill the playbook's path relative to the core plugin, or let the core's own routing pick the playbook.

Three runs, about $0.72 in total. Small sample, one model.

## Not checked

- Other models, and multi-turn conversations where the core is already loaded.
- `npx skills` behaviour (X1-Q1, X1-Q2) waits for R6.

## claude.ai findings, 2026-12-14

- **Plugins work in claude.ai.** Per the Help Center ("Use plugins in Claude"), plugin skills run in chat on the web and Desktop, Cowork and Claude Code. After `itf` moved to a `git-subdir` source (#244), adding the ItF marketplace in claude.ai listed `itf`, `itf-profile` and the four entry plugins.
- **claude.ai doesn't enforce dependencies.** The entry plugins could be added without `itf`, and one then drafted a funding request without the playbook while saying it followed it. Each entry skill now stops when `itf:impact-to-funding` is missing (#245, `itfti-plugins` `c9e59d7`). In Claude Code, without the core it stopped in both runs; with the core the hand-over was unchanged.
- **Auto-triggering was unreliable.** In a fresh chat with `itf` and the entry plugins added, no ItF skill loaded. The next test picks the skill from the `/` menu (#175).
- **`itf-profile`'s bundled connector signed in and worked in chat.**
