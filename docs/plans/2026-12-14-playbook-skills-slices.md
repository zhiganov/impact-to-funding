---
shaping: true
---

# Playbooks as installable skills — Slices

Slices of shape A in the [shaping doc](2026-12-14-playbook-skills-shaping.md). Affordance IDs refer to its "Detail A" section. Build briefs: [V1 and V2](2026-12-14-playbook-skills-v1-v2-brief.md) (shipped in #241), [V3](2026-12-14-playbook-skills-v3-brief.md).

The entry plugins live in a separate public repo, `ItFtI-org/itfti-plugins`, so a clone of ItF keeps exactly one `SKILL.md` (R9). ItF's marketplace lists them.

## Slice summary

| # | Slice | Mechanism | Affordances | Demo |
|---|-------|-----------|-------------|------|
| V1 | One task, end to end | A1, A2, A3, A4 | U1–U5, N1–N6, S1, S2 (for `ask-for-support`) | "Install `itf-ask-for-support`; `itf` installs with it; ask for a foundation request and get the core playbook" |
| V2 | Tests guard both repos | A5 | U6, U8, N7, N8 | "Rename a playbook in ItF, or break a plugin file in the playbooks repo; that repo's `npm test` fails and names it" |
| V3 | All four tasks, documented | A1–A4 for the other three | U1–U5 for `github-sponsorship`, `organisation-contributions`, `reconstruct-theory-of-change`; U7 | "Each task installs by name; a GitHub Sponsors request reaches its playbook; `docs/install.md` lists all four" |

## V1: One task, end to end

| # | Component | Affordance | Control | Wires Out | Returns To |
|---|-----------|------------|---------|-----------|------------|
| N1 | entry plugin | `itfti-plugins/plugins/itf-ask-for-support/.claude-plugin/plugin.json` with `"dependencies": ["itf"]` | config | — | → N3 |
| N2 | entry plugin | `itfti-plugins/plugins/itf-ask-for-support/skills/ask-for-support/SKILL.md` | invoke | → N5, → N6 | — |
| S1 | ItF marketplace | Entry `itf-ask-for-support`, `git-subdir` source pinned by `sha` | store | — | → U1 |
| U1 | marketplace | Listing: name and description | render | — | — |
| U2 | marketplace | Install action | click | → N3 | — |
| N3 | Claude Code | Installer resolves `itf` | call | → S2, → U3 | — |
| U3 | marketplace | Install message naming `itf` | render | — | — |
| U4 | session | Support request | type | → N4 | — |
| N4 | Claude Code | Skill selection | call | → N2 or → N5 | — |
| N5 | core skill | `itf:impact-to-funding` (existing) | invoke | → N6 | — |
| N6 | core skill | `playbooks/ask-for-support.md` (existing) | read | — | → U5 |
| U5 | session | Guided draft | render | — | — |

## V2: Tests guard both repos

| # | Component | Affordance | Control | Wires Out | Returns To |
|---|-----------|------------|---------|-----------|------------|
| N7 | ItF package test | Entry-plugin marketplace test beside the `itf-profile` test | call | → U6 | — |
| U6 | terminal | ItF `npm test` output | render | — | — |
| N8 | playbooks test | Plugin-file test in `ItFtI-org/itfti-plugins` | call | → U8 | — |
| U8 | terminal | Playbooks repo `npm test` output | render | — | — |

## V3: All four tasks, documented

Repeat V1's files for `github-sponsorship`, `organisation-contributions` and `reconstruct-theory-of-change`. V2's tests cover them with no change.

| # | Component | Affordance | Control | Wires Out | Returns To |
|---|-----------|------------|---------|-----------|------------|
| U7 | docs | "Install one task" in `docs/install.md`, plus a README line | render | → U2 | — |

`github-sponsorship` keeps the core's narrow trigger: GitHub Sponsors material and `FUNDING.yml` only.
