# itf-profile plugin

A Claude Code plugin that adds one thing: a connection named `itfti` to the
hosted ItFtI profile MCP at `https://mcp.itfti.org/mcp`. It holds no skill and
no local code.

It is separate from the `itf` plugin on purpose:

- `itf` works offline. Its library server runs on your machine and sends
  nothing anywhere. Adding a hosted server to it would change that for everyone
  who installs it.
- Publishing a profile is opt-in. Only people who install this plugin get a
  connection that can publish.

Install:

```sh
claude plugin marketplace add https://github.com/zhiganov/impact-to-funding.git
claude plugin install itf-profile@impact-to-funding
```

Then run `/mcp` in Claude Code and sign in to `itfti` with Bluesky. Every tool
needs sign-in, reads included. In Claude.ai, after installing, open the
connector under **Connectors** and click **Connect** if it isn't connected yet.
Sign-in,
tools and limits are in the
[hosted profile MCP guide](../../docs/hosted-profile-mcp.md) and
[install guide](../../docs/install.md#hosted-profile-mcp-for-profile-updates).

Unlike `itf`, which installs from a fixed release zip, this plugin installs
from this folder on `main`. Claude Code offers an update when `version` in
`.claude-plugin/plugin.json` changes, so bump it with any change here.
