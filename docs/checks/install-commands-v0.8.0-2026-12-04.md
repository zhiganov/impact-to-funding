# Short install commands: v0.8.0 discovery check

Checked on 2026-12-04, to move the itfti.org install commands from v0.7.0 to v0.8.0. It repeats the [earlier check](install-commands-2026-11-23.md) against the new tag.

These are **discovery checks only**. No model ran. They show each agent finds the skill and reads its `SKILL.md`, not how well it follows it.

## Setup

- A fresh Linux container, each check in its own throwaway Git project.
- Codex CLI 0.174.0, OpenCode 1.19.6 and skills CLI 1.10.1, installed from npm into a scratch folder. Codex used an empty, separate `CODEX_HOME`. The skills CLI ran with `DO_NOT_TRACK=1` and `DISABLE_TELEMETRY=1`.
- Claude Code 2.1.336, with an empty home folder.
- The `v0.8.0` tag points to commit `f0e9500`.

## Results

| Route | Command | Result |
|---|---|---|
| Claude Code plugin | `claude plugin marketplace add https://github.com/zhiganov/impact-to-funding.git`, then `claude plugin install itf@impact-to-funding` | Installed `itf` 0.8.0. `claude mcp list` showed `plugin:itf:itf_library` connected. |
| Skills CLI | `npx skills add zhiganov/impact-to-funding#v0.8.0 -a codex -a opencode -y` | Installed one skill into `.agents/skills/impact-to-funding`. `skills-lock.json` records ref `v0.8.0` and commit `f0e9500`. OpenCode (`opencode debug skill`) and Codex (`codex debug prompt-input`) each listed `impact-to-funding` exactly once. |
| Clone for OpenCode | `git clone --depth 1 --branch v0.8.0 https://github.com/zhiganov/impact-to-funding .opencode/skills/impact-to-funding` | Copy at `f0e9500`. OpenCode listed `impact-to-funding` once. |
| Clone for Codex | the same, into `.agents/skills/impact-to-funding` | Codex listed `impact-to-funding` once. |

No package-internal skill showed up as a second skill, unlike the problem found on 2026-11-23.

## Limits

- One container and one run per route. Not checked on macOS or Windows.
- OpenCode also listed skills installed in the container's own home folder. Those were ignored; only entries from the test project count.
- Discovery only: no conversation, no library MCP call through Codex or OpenCode.
