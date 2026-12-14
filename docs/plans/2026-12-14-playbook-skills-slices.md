---
shaping: true
---

# Playbooks as installable skills — Slices

Slices of shape A in the [shaping doc](2026-12-14-playbook-skills-shaping.md). Affordance IDs refer to its "Detail A" section.

## Slice summary

| # | Slice | Mechanism | Affordances | Demo |
|---|-------|-----------|-------------|------|
| V1 | One task, end to end | A1, A2, A3, A4 | U1–U5, N1–N6, S1, S2 (for `ask-for-support`) | "Install `itf-ask-for-support`; `itf` installs with it; ask for a foundation request and get the core playbook" |
| V2 | The package test guards entry plugins | A5 | U6, N7 | "Point the entry skill at a playbook that doesn't exist; `npm test` fails and names it" |
| V3 | All four tasks, documented | A1–A4 for the other three | U1–U5 for `github-sponsorship`, `organisation-contributions`, `reconstruct-theory-of-change`; U7 | "Each task installs by name; a GitHub Sponsors request reaches its playbook; `docs/install.md` lists all four" |

## V1: One task, end to end

| # | Component | Affordance | Control | Wires Out | Returns To |
|---|-----------|------------|---------|-----------|------------|
| N1 | entry plugin | `plugins/itf-ask-for-support/.claude-plugin/plugin.json` with `"dependencies": ["itf"]` | config | — | → N3 |
| N2 | entry plugin | `plugins/itf-ask-for-support/skills/ask-for-support/SKILL.md` | invoke | → N5, → N6 | — |
| S1 | marketplace | Entry `itf-ask-for-support`, source `./plugins/itf-ask-for-support` | store | — | → U1 |
| U1 | marketplace | Listing: name and description | render | — | — |
| U2 | marketplace | Install action | click | → N3 | — |
| N3 | Claude Code | Installer resolves `itf` | call | → S2, → U3 | — |
| U3 | marketplace | Install message naming `itf` | render | — | — |
| U4 | session | Support request | type | → N4 | — |
| N4 | Claude Code | Skill selection | call | → N2 or → N5 | — |
| N5 | core skill | `itf:impact-to-funding` (existing) | invoke | → N6 | — |
| N6 | core skill | `playbooks/ask-for-support.md` (existing) | read | — | → U5 |
| U5 | session | Guided draft | render | — | — |

Check: a fresh `claude plugin install itf-ask-for-support@impact-to-funding` at user scope, then the three routing prompts from the spike. The playbook should be read without a file search.

## V2: The package test guards entry plugins

| # | Component | Affordance | Control | Wires Out | Returns To |
|---|-----------|------------|---------|-----------|------------|
| N7 | package test | Entry-plugin test beside the `itf-profile` test | call | → U6 | — |
| U6 | terminal | `npm test` output | render | — | — |

N7 finds every marketplace entry whose plugin depends on `itf`, then checks: plugin and marketplace versions match; the only dependency is `itf`; the plugin folder holds only `.claude-plugin/`, `skills/` and an optional README; the named playbook exists in `playbooks/`; the skill body stays short and holds no playbook text.

## V3: All four tasks, documented

Repeat V1's files for `github-sponsorship`, `organisation-contributions` and `reconstruct-theory-of-change`. V2's test covers them with no change.

| # | Component | Affordance | Control | Wires Out | Returns To |
|---|-----------|------------|---------|-----------|------------|
| U7 | docs | "Install one task" in `docs/install.md`, plus a README line | render | → U2 | — |

`github-sponsorship` keeps the core's narrow trigger: GitHub Sponsors material and `FUNDING.yml` only.

## Pull requests

Per `AGENTS.md`, V1–V3 touch package files and tests, so each goes through a pull request. V1 and V2 can ship as one pull request if the test lands with the first plugin.
