# Brief: playbook entry plugins, slices V1 and V2

**For:** an agent working in this repository and in a new one, `ItFtI-org/itfti-plugins`. **Design:** the [shaping doc](2026-12-14-playbook-skills-shaping.md) (shape A and its "Detail A"), the [slices](2026-12-14-playbook-skills-slices.md) and the [spike](2026-12-14-playbook-skills-spike.md). Read them first; this brief doesn't repeat their reasons. Issue: #240.

**Built 2026-12-14** by OpenCode: plugin at `itfti-plugins` commit `982467a`, ItF PR #241. The repository was then renamed, from `itf-playbooks` to `itf-plugins` and then to `itfti-plugins`; this brief uses the current name.

## Goal

Ship the `ask-for-support` playbook as its own Claude Code plugin, `itf-ask-for-support`. Installing it installs the core `itf` plugin, and its skill hands over to the core. Add a test in each repository. The core skill, playbooks, references and release archive don't change.

## Before you start

1. **The new repository exists.** `ItFtI-org/itfti-plugins` was created on 2026-12-14: public, empty, default branch `main`. Don't create other repositories.
2. **Drift check.** Baseline: ItF commit `7e79f2a`, the one that added this brief. Run:

   ```bash
   git fetch origin main
   git log --oneline 7e79f2a..origin/main -- .claude-plugin/marketplace.json tests/package.test.mjs playbooks/ask-for-support.md SKILL.md
   ```

   Read every commit it lists, and check open pull requests that touch the same files. If any change conflicts with this brief, stop and ask. Repeat the check before opening the ItF pull request, comparing with the last commit you checked.

## Approvals

- Approved: pushing the first commits straight to `main` in `ItFtI-org/itfti-plugins`, and opening the ItF pull request.
- Needs Artem: merging the ItF pull request. Open it and stop there.

## Work in `ItFtI-org/itfti-plugins`

1. **Licences,** matching ItF: `LICENSE` (scope: code under MIT, written content under CC BY-SA 4.0), `LICENSE-CODE` (MIT) and `LICENSE-CONTENT.md` (CC BY-SA 4.0). Copy ItF's wording and adjust the project name. Add `.gitattributes` with `* text=auto eol=lf`.

2. **`plugins/itf-ask-for-support/.claude-plugin/plugin.json`:**

   ```json
   {
     "name": "itf-ask-for-support",
     "version": "0.1.0",
     "description": "Draft or revise a request for support or funding for your work. Installs and uses the Impact to Funding skill.",
     "author": { "name": "Artem Zhiganov" },
     "homepage": "https://github.com/zhiganov/impact-to-funding",
     "dependencies": ["itf"]
   }
   ```

   Keep the dependency a bare name. A version range needs release tags named `itf--v<version>`, and ItF tags `v<version>`.

3. **`plugins/itf-ask-for-support/skills/ask-for-support/SKILL.md`,** exactly:

   ```markdown
   ---
   name: ask-for-support
   description: Draft or revise a request for support or funding for your work, such as a grant request, sponsorship ask or request for time or resources. Entry point to Impact to Funding's ask-for-support playbook.
   ---

   This skill is an entry point. It holds no playbook text.

   Invoke the `itf:impact-to-funding` skill with the Skill tool now. When it loads, it reports its base directory. Read `playbooks/ask-for-support.md` in that directory and follow it, with the core skill's boundaries and privacy guidance. If that skill is already loaded in this conversation, go straight to the playbook.
   ```

   The routing test used this text, except for the sentence about the base directory. That sentence is new: it stops Claude searching for the file.

4. **`README.md`:** what the repository holds; install with `claude plugin marketplace add zhiganov/impact-to-funding` then `claude plugin install itf-ask-for-support@impact-to-funding`; the plugin installs `itf` and doesn't work without it; Claude Code only for now. Follow ItF's `AGENTS.md` writing rules.

5. **Test** (N8): `package.json` with `"test": "node --test tests/*.test.mjs"` and no dependencies, plus `tests/plugins.test.mjs`. For every folder in `plugins/`, check that:
   - `plugin.json`'s `name` equals the folder name and starts with `itf-`;
   - `dependencies` is exactly `["itf"]`;
   - the folder holds only `.claude-plugin/`, `skills/` and an optional `README.md`;
   - there is exactly one skill, at `skills/<task>/SKILL.md`, where `<task>` is the folder name without `itf-`;
   - the skill's frontmatter `name` is `<task>`, and its body names `playbooks/<task>.md` and `itf:impact-to-funding`;
   - the skill file stays under 1,500 bytes, so no playbook text creeps in.

6. **CI:** a GitHub Actions workflow that runs `npm test` on pushes and pull requests to `main`.

Push to `main` (the repository is new, so a pull request isn't needed). Note the full commit SHA for the next step.

## Work in `zhiganov/impact-to-funding`

Open one pull request (`AGENTS.md`: package files and tests need one).

7. **Marketplace entry** in `.claude-plugin/marketplace.json`, after `itf-profile`:

   ```json
   {
     "name": "itf-ask-for-support",
     "description": "Optional add-on: draft or revise a request for support or funding. Installs itf and hands over to its ask-for-support playbook.",
     "version": "0.1.0",
     "source": {
       "source": "git-subdir",
       "url": "https://github.com/ItFtI-org/itfti-plugins.git",
       "path": "plugins/itf-ask-for-support",
       "sha": "<full SHA from step 6>"
     }
   }
   ```

   The release workflow rewrites only the `itf` entry, so this one survives releases.

8. **Test** (N7) in `tests/package.test.mjs`, beside the `itf-profile` test. For every marketplace entry other than `itf` and `itf-profile`, check that:
   - its name is `itf-<task>`, and `playbooks/<task>.md` exists in this repository;
   - its source is `git-subdir` with `url` `https://github.com/ItFtI-org/itfti-plugins.git`, `path` `plugins/<name>`, and a 40-character hex `sha`;
   - it has a `version`.

   Keep the existing "exactly one `SKILL.md`" test unchanged. It must still pass.

## Check

- **Playbooks repo:** `npm test` passes. Each of these, made temporarily, fails it with a message that names the problem: a wrong `name`, a second dependency, an extra file in the plugin folder, a missing `playbooks/<task>.md` reference.
- **ItF:** `npm test` passes. Temporarily renaming `playbooks/ask-for-support.md` makes the new test fail and name the missing file.
- **Routing, before merging:** with Claude Code 2.1.346 or later, load the core and the new plugin from local folders: `claude --plugin-dir <unzipped itf release> --plugin-dir <itfti-plugins>/plugins/itf-ask-for-support`. Run the three prompts from the spike with `-p` and `--output-format stream-json`. Each run should end in `itf:impact-to-funding` and one read of `playbooks/ask-for-support.md`, with no file search first.
- **Install, after merging:** `claude plugin marketplace update impact-to-funding`, then `claude plugin install itf-ask-for-support@impact-to-funding`. The success message should name `itf` as installed with it.

## Stop and report

- The routing check shows the entry skill not handing over to the core, or Claude still searching for the playbook.
- Claude Code rejects the `git-subdir` entry, for example because it wants `ref` alongside `sha`. Report the exact error rather than changing the source type.
- Any existing ItF test fails for a reason this brief doesn't explain.

## Limits

- Out of scope: the other three playbooks and the install docs (slice V3), and any Codex or OpenCode support.
- Don't edit `SKILL.md`, `playbooks/`, `references/` or `assets/` in ItF.
- When an entry plugin changes later, bump its `version` in both `plugin.json` and the marketplace entry, and move the marketplace `sha` to the new commit.
