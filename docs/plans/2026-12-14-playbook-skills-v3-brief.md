# Brief: playbook entry plugins, slice V3

**For:** an agent working in this repository and in `ItFtI-org/itfti-plugins`. **Design:** the [shaping doc](2026-12-14-playbook-skills-shaping.md), the [slices](2026-12-14-playbook-skills-slices.md) and the [V1–V2 brief](2026-12-14-playbook-skills-v1-v2-brief.md). V1 and V2 shipped: `itf-ask-for-support` at `itfti-plugins` commit `982467a`, listed by #241 (merged as `224d034`). Follow the same pattern. Issue: #240.

**Built 2026-12-14** by OpenCode: plugins at `itfti-plugins` commit `e41dc82`, ItF PR #242. Afterwards the repository was renamed to `itfti-plugins` and its README and licences retitled "ItFtI plugins" (`fd53839`–`1ea10bd`), under the ItFtI umbrella decided for funding-to-impact#79.

## Goal

Add entry plugins for the other three playbooks, `github-sponsorship`, `organisation-contributions` and `reconstruct-theory-of-change`, list them in this marketplace, and document installing one task. The core skill, playbooks, references and release archive don't change.

## Before you start

**Drift check.** Baseline: ItF `224d034` and `itfti-plugins` `5bc1805`. In each repository run:

```bash
git fetch origin main
# ItF
git log --oneline 224d034..origin/main -- .claude-plugin/marketplace.json tests/package.test.mjs playbooks/ SKILL.md docs/install.md
# itfti-plugins
git log --oneline 5bc1805..origin/main
```

Read every commit listed and check open pull requests that touch the same files. If anything conflicts with this brief, stop and ask. Repeat before opening the ItF pull request.

## Approvals

- Approved: pushing straight to `main` in `ItFtI-org/itfti-plugins`, and opening the ItF pull request.
- Needs Artem: merging the ItF pull request. Open it and stop there.

## Work in `ItFtI-org/itfti-plugins`

1. **Three plugin folders,** each like `plugins/itf-ask-for-support`: `.claude-plugin/plugin.json` (version `0.1.0`, the same `author`, `homepage` and `"dependencies": ["itf"]`) and one `skills/<task>/SKILL.md`. Use these descriptions for both `plugin.json` and the skill frontmatter, adjusting only "Installs and uses the Impact to Funding skill." at the end of `plugin.json`'s:

   | Plugin | Skill `description` |
   |---|---|
   | `itf-github-sponsorship` | Only for GitHub Sponsors material or a repository's `FUNDING.yml`: draft a Sponsors profile, tiers, funding links or an update. Entry point to Impact to Funding's GitHub sponsorship playbook. |
   | `itf-organisation-contributions` | Offer your skills to an existing organisation: inspect a need it has published, or find compatible needs, and shape a bounded contribution. Entry point to Impact to Funding's organisation contribution playbook. |
   | `itf-reconstruct-theory-of-change` | Reconstruct a theory of change from work that already exists: work out a pathway nobody wrote down, or compare what a project says with what it does. Entry point to Impact to Funding's reconstruction playbook. |

   **Superseded for `itf-organisation-contributions`:** the routing check showed this description loaded no skill for a plain request ("I want to help a local food bank with my skills"). `itfti-plugins` `115ddc3` (0.1.1) rewrote it around the person's skills and the kinds of organisation; see #242. Write entry descriptions in the words a person would use, not the playbook's.

   `github-sponsorship` stays narrow on purpose. The core skill reads that playbook only when someone asks for GitHub Sponsors material or `FUNDING.yml`.

2. **Skill bodies:** copy `ask-for-support`'s body exactly, changing only the playbook path to `playbooks/<task>.md`. Each file must stay under 1,500 bytes. The existing test checks all of this; don't change the test.

3. **README:** rename the heading "ItF Playbooks" to "ItF plugins". Add one section per new plugin in the "Ask for support" pattern: one sentence on what it's for, then the two install commands. Keep "Limits" and "Licences".

Run `npm test`, push to `main`, and note the full commit SHA.

## Work in `zhiganov/impact-to-funding`

Open one pull request.

4. **Marketplace:** add three entries after `itf-ask-for-support`, each like it: `version` `0.1.0`, a description starting "Optional add-on:", and a `git-subdir` source with `url` `https://github.com/ItFtI-org/itfti-plugins.git`, `path` `plugins/<name>` and `sha` set to the commit from step 3. Leave `itf-ask-for-support` pinned to `982467a`.

5. **Install docs:** in `docs/install.md`, under "Optional: install as a Claude Code plugin", add "Install one task". Say that each task plugin installs `itf` with it, list the four with one line each, give one example install command, and say they are for Claude Code only for now. Follow `AGENTS.md`'s writing rules.

6. **Tests:** no change needed. The existing marketplace test covers the new entries; run it to confirm.

## Check

- **itfti-plugins:** `npm test` passes.
- **ItF:** `npm test` passes.
- **Routing, before merging:** load the `itf` release plugin and all four entry plugins with `--plugin-dir`, and run with `-p --model sonnet --output-format stream-json`:
  - "Help me set up GitHub Sponsors tiers for my open-source library." → `itf-github-sponsorship`, then the core, then `playbooks/github-sponsorship.md` once.
  - "I'm a designer and want to help a local food bank with my skills." → `itf-organisation-contributions`, then the core, then `playbooks/organisation-contributions.md` once.
  - "Our project never wrote down how it creates change. Can you work out its theory of change from what we've done?" → `itf-reconstruct-theory-of-change`, then the core, then `playbooks/reconstruct-theory-of-change.md` once.
  - Control: "Help me ask a foundation to fund six months of my time." → `itf-ask-for-support`, not `itf-github-sponsorship`.

  No file search before a playbook read. Put the results in the pull request.

## Stop and report

- A routing prompt reaches the wrong entry plugin, or the control reaches `itf-github-sponsorship`.
- Any existing test fails for a reason this brief doesn't explain.

## Limits

- Out of scope: moving the built `itf` core into `itfti-plugins` (#216), claude.ai support (#175), Codex and OpenCode.
- Don't edit `SKILL.md`, `playbooks/`, `references/` or `assets/` in ItF.
