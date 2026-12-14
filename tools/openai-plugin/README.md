# OpenAI plugin build (ChatGPT and Codex)

A maintainer build step for the ItF repository. It turns one release commit into
a plugin folder for ChatGPT and Codex. The plugin holds the ItF skill and one
connected MCP server: the hosted ItFtI server at `mcp.itfti.org`. It does not
bundle the local library runtime. See issue
[#176](https://github.com/zhiganov/impact-to-funding/issues/176).

The layout is OpenAI's portable "Agent Plugins" format, from
[Build plugins](https://developers.openai.com/plugins/build/plugins) and
[Submission](https://developers.openai.com/plugins/deploy/submission), read
2026-12-14. There is no `.codex-plugin/` manifest, no lifecycle hooks and no
apps.

## Build

Requires Node 22 or later and a clean checkout, with the target commit fetched:

```sh
node tools/openai-plugin/build.mjs --commit FULL_SHA [--output EMPTY_DIR] [--source LOCAL_CHECKOUT] [--verify-deterministic]
```

The default output is `outputs/openai-plugin/`, which Git ignores. The safety
rules match the [Claude Code plugin build](../claude-plugin/README.md). The
build refuses:

- a dirty source checkout;
- a commit that is neither on `main` nor tagged;
- a non-empty output folder;
- a skill that still links into `docs/`;
- a commit without `tools/openai-plugin/assets/itf-seal.svg`;
- a manifest that breaks OpenAI's limits;
- any shipped Markdown link that does not resolve inside the package.

Nothing reaches the output until the whole build has passed.
`--verify-deterministic` builds twice and compares every file.

The plugin folder holds:

```
openai-plugin/
  plugin.json        name "itf", the skill's version, the approved listing
                     wording under extensions."com.openai".interface
  mcp.json           one server, itfti: streamable HTTP at https://mcp.itfti.org/mcp,
                     OAuth with dynamic client registration
  assets/logo.svg    the ItFtI seal, square, used as logo and composerIcon
  skills/impact-to-funding/        SKILL.md, playbooks/, references/, assets/, the linked
                     examples/ and tool READMEs, mcp/README.md,
                     LICENSE, LICENSE-CODE, PRIVACY.md, SOURCES.md
  provenance.json    source commit, tag, skill version, server URL,
                     SHA-256 of every file except itself
```

`provenance.json` uses the format id `itf.openai-plugin/0.1`. The skill keeps
its `name` and `description` frontmatter as they are. Links from copied files to
files the plugin leaves out are pinned to GitHub at the source commit.

The shared steps (source checks, file selection, link handling, hashes,
staging) live in `tools/plugin-build/shared.mjs`, which both plugin builds use.

To zip a built folder with the package root at the zip root:

```sh
node tools/openai-plugin/zip.mjs outputs/openai-plugin itf-openai-plugin-vX.Y.Z.zip --date YYYY-MM-DD
```

The zip is reproducible: sorted entries, one fixed date, mode 0644.

## Tests

```sh
npm test
```

The tests check the manifest fields and limits, the approved wording, the one
MCP server with OAuth and HTTPS endpoints, the absence of hooks and apps, link
resolution (also over the real skill content), the square icon, provenance and
deterministic builds. They use fictional local repositories. No network, no
npm.

## The icon

`assets/itf-seal.svg` is the public ItFtI seal from the itfti-website
repository (`logo/itfti-seal.svg`). The original viewBox is 1824 by 1820. This
copy uses `viewBox="0 -2 1824 1824"`, so it is square and nothing is cropped.

## Local commands in ChatGPT

The skill's update notice and three-month check-back run only when the host
permits local execution. ChatGPT does not, so it skips them. Codex may run them
where its sandbox allows.

## Private testing

These steps are for the maintainer. Nothing here was run as part of the build.

**ChatGPT, server only.** At chatgpt.com/plugins, choose "Add custom MCP
server" and enter `https://mcp.itfti.org/mcp`. This tests sign-in and the tools
without the skill.

**ChatGPT, whole plugin.** Load the built folder as a local plugin in the
ChatGPT desktop app. Record whether the skill loads and whether sign-in to
`mcp.itfti.org` works.

**Codex.**

1. Put the built folder in a local marketplace, listed in
   `.agents/plugins/marketplace.json`.
2. Enable the plugin in `.codex/config.toml`.
3. Restart the desktop app.

Check the field names against the current
[Codex plugin docs](https://developers.openai.com/codex/plugins) first.

## ChatGPT permissions

OpenAI's help centre, checked 2026-12-03, documents custom MCP servers in
ChatGPT for Business, Enterprise and Edu workspaces with full access. Pro users
get read and fetch only. Free, Plus and Team are not mentioned. So on a custom
server most people can read and search profiles, but not use
`profile_prepare_update`, `profile_publish` or `profile_unpublish`. A plugin
listed in the directory may get different terms: recheck before submitting.
Codex's terms are separate. Source:
[Developer mode and full MCP connectors](https://help.openai.com/en/articles/12584461-developer-mode-apps-and-full-mcp-connectors-in-chatgpt-beta).

## What public submission still needs

See the review checklist in
[#174](https://github.com/zhiganov/impact-to-funding/issues/174). Still to do:

- a terms of service URL (`termsOfServiceURL` is left out: the repository has
  no terms yet);
- the domain challenge at
  `https://mcp.itfti.org/.well-known/openai-apps-challenge`;
- a demo video;
- 5 positive and 3 negative test cases;
- reviewer credentials, entered in the dashboard.

## Limits

The build prepares the plugin; it does not publish it. The listing wording in
`build.mjs` (`LISTING`) was approved by the owner on 2026-12-14; change it only
with approval. Original code and tests are MIT; the bundled skill content keeps
its own licence (see `LICENSE` and `SOURCES.md`).
