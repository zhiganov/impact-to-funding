# Hosted profile MCP

The main way for an agent to update your ItFtI profile. Connect an MCP-capable
agent to `https://mcp.itfti.org/mcp` to read public profiles, search their
public index and prepare changes to your own profile. You approve each exact
change through the browser or an opted-in connection's chat flow.

This is a separate [AGPL-3.0 service](https://github.com/zhiganov/itfti-server),
hosted on Railway. It keeps an encrypted copy of your sign-in session. If you'd
rather not use this server, the [local file handoff](../references/profile-draft-handoff.md)
uses the app's browser review without the hosted profile MCP. Your agent
provider's normal processing and retention still apply.
The skill and the local reference-library MCP work without
either. The plugin and `itf setup` do not register this hosted server.

## Status

The server has 33 tools for profiles, projects, theories of change, funding,
parts in projects and guilds (itfti-server#84 added the guild tools on 14
December 2026; `project_contributors` and `project_readings` followed for
itfti-server#88). A guild's own theory of change comes through the same
tools: `project_publish` with a draft that has `guildUri`, `theory_unpublish`
and `guild_get` (itfti-server#99). Each has a title and read-only and destructive hints. A public
preflight on 3 December 2026
verified HTTPS health, OAuth discovery, MCP initialization and tool discovery.
It registered no client and made no account write.

On 2 December 2026, MCP `2025-11-25` was deployed as `822469a` and verified
with **OpenCode 2.4.3**. All 15 direct HTTPS checks passed. OpenCode read a
public profile and prepared an authenticated update using its existing OAuth
binding, without a fresh sign-in. Nothing was published or removed in those
migration checks.

The earlier `9b24501` deployment has live evidence for timestamp-only
human-confirmed updates, restart persistence, wrong-account refusal and the
anonymous rate limit. These are separate observations, not repeated checks
on the migrated revision.

Codex and Claude Code setup below follows their current documentation; those
client connections were not live-tested in this cycle. The hosted route's
new-profile creation, unpublishing, authenticated-limit exhaustion,
token-expiry/refresh and sign-out/revocation checks remain incomplete.
Chat-approved publication and connection-only permission revocation also lack
live coverage in this record. See the
[dated server verification record](https://github.com/zhiganov/itfti-server/blob/main/docs/verification-2026-12-02.md).
The browser app's separate create/edit/delete checks do not cover the MCP.

## In a chat app: Claude.ai

You don't need to know what MCP is. In Claude.ai this server is a
**connector**: you add it once, by its address, and Claude can then read and
update your profile in any chat where you switch it on. You need a Bluesky (or
other ATProto) account: the server asks you to sign in when you add the
connector, for reads as well as updates (itfti-server#85).

1. In Claude.ai, open **Customize**, then **Connectors**. Reuse an existing
   connector for this exact endpoint if there is one.
2. Click **Add → Custom → Web**.
3. Name it `ItFtI` and enter the address `https://mcp.itfti.org/mcp`. Click
   **Continue**, then review the detected authentication settings.
4. For **OAuth client**, choose **Register automatically**: this server
   advertises dynamic registration, not Client ID Metadata Documents. Leave
   fixed request headers empty, then click **Add**. Claude opens a browser
   window to sign in. Sign in yourself; never paste a password into the chat.
   If the connector shows as added but not connected, open it under
   **Connectors** and click **Connect** to finish signing in.
5. In a chat, click **+** at the lower left, open **Connectors** and switch on
   **ItFtI**.
6. Ask, for example: "Read my ItFtI profile for `<your handle>`."
7. Start with a read and a draft. For publication, use the approval mode below.
   Browser confirmation is the default; chat publishing needs an explicit opt-in.

Claude.ai's free plan allows one custom connector. On Team and Enterprise
plans, an owner adds the connector for the organisation and members click
**Connect**. These steps follow Claude's help centre as of 3 December 2026;
no Claude.ai connection has been live-tested yet
([itfti-server#15](https://github.com/zhiganov/itfti-server/issues/15)).

ChatGPT documents custom servers for Business and Enterprise workspaces,
where an admin adds them, and allows Pro users read-only access. On those
terms you can read profiles from ChatGPT but not update your own. Use the
[app](https://app.itfti.org/edit) or the local file handoff instead.
A plugin for ChatGPT and Codex that pairs the skill with this server can be
built from [`tools/openai-plugin`](../tools/openai-plugin/README.md). It isn't
published yet, and the same limits apply to it until rechecked.

## In a coding agent: choose one client

First check whether your client already has this endpoint configured. Reuse
that connection rather than adding an alias or duplicate. `itfti` below is a
suggested local name, not a required rename of an existing connection.
Use your existing connection's name in every command below if it differs.

Every call needs sign-in, reads included (itfti-server#85). You need an
ATProto account and collection-scoped OAuth: `atproto repo:org.itfti.profile
repo:org.itfti.project repo:org.itfti.theoryOfChange repo:org.itfti.funding
repo:org.itfti.contribution repo:org.itfti.group repo:org.itfti.supports`.
A connection that signed in before the guild tools must sign in again before
its first guild change. Publishing a guild's theory of change needs both the
guild approval (`repo:org.itfti.group` and `repo:org.itfti.supports`) and
`repo:org.itfti.theoryOfChange`. Public profiles stay readable without signing in
in the [app](https://app.itfti.org) and through `/api/profiles`. Sign in yourself in
the browser. Never give the agent an app password, token or callback URL.
Sign in as the account whose profile you intend to change; a public handle
lookup does not select the authenticated account.
An already-bound client refuses sign-in as another account. To switch
deliberately, use `profile_sign_out` for the old account first, then sign in
through the same connection. This also invalidates the old account's tokens
across the server's other clients.

### OpenCode V2

From the project that should use the connection:

```sh
opencode mcp add itfti --url https://mcp.itfti.org/mcp
opencode mcp list
```

This writes project configuration. Add `--global` only if you deliberately
want the connection available in every project.

Then run this yourself in a terminal and complete browser sign-in:

```sh
opencode mcp auth itfti
```

Use `/mcps` to inspect the existing connection. If a deployed protocol change
needs fresh negotiation, disconnect and reconnect that server there. Keep its
OAuth credentials; logging out is not part of an ordinary transport reconnect.

### Codex CLI

For a project-scoped connection, merge this table into the trusted project's
`.codex/config.toml`, preserving its other settings:

```toml
[mcp_servers.itfti]
url = "https://mcp.itfti.org/mcp"
```

Then, from that project, run:

```sh
codex mcp get itfti
codex mcp login itfti
```

Project configuration is loaded only for trusted projects. Do not approve an
unfamiliar project merely to enable a connector.

For a deliberate user-wide install, this writes the user-level configuration:

```sh
codex mcp add itfti --url https://mcp.itfti.org/mcp
```

It is not a project-scope equivalent. No Codex registration was performed for
the checks described above.

### Claude Code

Either install the `itf-profile` plugin, which adds the connection for you:

```sh
claude plugin marketplace add https://github.com/zhiganov/impact-to-funding.git
claude plugin install itf-profile@impact-to-funding
```

It is separate from the `itf` plugin, so installing `itf` alone never connects
to this server. A plugin install applies to your user account, in every
project. Its connection is named `plugin:itf-profile:itfti`. On 2026-12-04 an
install from this repository's checkout listed that connection as connected;
signing in and the tools were not exercised through the plugin.

Or add the connection by hand, from the project that should use it:

```sh
claude mcp add --transport http --scope local itfti https://mcp.itfti.org/mcp
claude mcp get itfti
```

Local scope is private to you in that project. Either way, open `/mcp` in
Claude Code, select the connection and follow its authentication flow before using any tool.
No Claude Code connection was exercised for this verification record.

## Read, prepare, then approve

Every tool needs sign-in. The profile tools are below; the project, theory,
funding, contribution, guild and support tools are listed in the
[itfti-server README](https://github.com/zhiganov/itfti-server#readme).

Two project tools change one field of a page each, which a `project_publish`
draft can't carry. `project_contributors` adds or removes the people a page
names, by handle or DID, up to 50, and shows them by name and handle.
`project_readings` chooses up to 10 reconstructions by other accounts to show
under "Reconstructed by others", each at its current version. Both take the
page's `key` and current `expectedCid` from `project_list`, never write, and
return the account and exact preview. Show it, then wait: with an
`approvalId`, get the person's explicit approval in chat before calling
`project_confirm`; with a `confirmUrl`, they approve in their browser. Nobody
is notified.

A guild's own theory of change or flywheel is a `project_publish` draft with
`guildUri` and a stated `theoryOfChange`. It always returns a `confirmUrl`, so
the person approves it in their browser. `guild_get` lists the current theory,
flywheel and earlier versions for any account. See the
[project draft guide](../references/project-draft-handoff.md#a-guilds-theory-of-change).

| Tool | Sign-in | Effect |
|---|---|---|
| `profile_get` | Yes | Read a published profile directly from its PDS by handle or DID. |
| `profile_search` | Yes | Search the server's public index. |
| `profile_prepare_update` | Yes | Return the signed-in profile, validated candidate, exact diff and current `expectedCid`. An eligible chat-publishing draft also gets a one-use `updateId`. |
| `profile_publish_update` | Yes, plus a publishing grant | Publish the exact reviewed `updateId` for an existing profile, then read it back. |
| `profile_publish` | Yes | Store a pending publication and return a confirmation link. |
| `profile_unpublish` | Yes | Store a pending removal and return a confirmation link. |
| `profile_revoke_publishing` | Yes | Remove this connection's chat-publishing permission and invalidate its drafts while keeping it signed in. |
| `profile_sign_out` | Yes | End the account's access across this server's clients and remove its stored sessions and pending confirmations. |

Start with a read. For example, ask your agent:

> Read the published ItFtI profile for `<handle>`. Show me its current content.
> Do not prepare a change or request publication.

When you have chosen the content, ask it to prepare only those changes.
Preparation preserves omitted fields and returns the candidate without
writing it to your account. Keep private evidence and other people's personal
details out of the proposed record.

An empty diff means there is nothing to publish. For a changed draft, choose
the mode you agreed at sign-in.

### Browser confirmation — the default

Leave **Allow this app to publish or remove text-only ItFtI records**
unchecked at sign-in. Existing connections keep this mode unless you
explicitly opt in to chat publishing.

To publish through the browser:

1. Review the prepared candidate and diff.
2. If you want to proceed, ask the agent to call `profile_publish` with that
   exact candidate and returned `expectedCid`. For a first profile, the
   expected CID is `null`.
3. Open the returned confirmation link yourself. It is single-use and expires
   after 10 minutes; keep it out of public issues and shared logs.
4. Check the account, destination PDS, full public record and exact changes.
   Confirm only if they are right.
5. Check the browser's result and ask the agent to read the public record back.
   A returned link alone is not a successful publication.

Removal uses `profile_unpublish` with the current CID and, in this mode, the
same browser confirmation. Once the server verifies absence at the source, it
removes the index entry too. Deletions made through the browser app or another
client reach the index through network updates and may take longer.
Independent copies can remain.
A source conflict needs a fresh read and review. Do not blindly retry an
uncertain write.

The agent must never click the browser's confirmation on your behalf.

### Chat approval — opt-in

At sign-in, **Allow this app to publish or remove text-only ItFtI records**
gives that client authority to publish, edit and remove your text-only records
after you approve each exact change in chat: your profile, including its first
publication, your projects and the text of their theories of change. New
theory-of-change diagrams still need the browser. Choose it only if you trust
the client to show the account and exact change and wait for your approval.
Some clients run tools without asking unless you change their settings; keep
this connection's write tools on "ask every time". The server checks the
grant, prepared draft and record revision; it relies on the client for chat
approval.

1. Prepare the changes with `profile_prepare_update`.
2. Review the returned handle, candidate and exact field-level diff.
3. Explicitly approve that draft in chat. The client then calls
   `profile_publish_update` with its one-use `updateId`.
4. Check the returned public profile link and read the saved record back.

The ID belongs to the connection that prepared it and expires after ten
minutes. If it expires or the source changes, prepare again and approve the
fresh diff. A grant alone is not approval to publish a draft.

Removal works the same way: `profile_unpublish` returns an `approvalId`, and
after you approve the exact removal in chat the client calls
`profile_confirm_removal`. Connections that opted in before 4 December 2026,
with the earlier "updates only" grant, can only edit an existing profile; first
publication and removal still go through the browser for them. To stop chat
publishing without signing out, call `profile_revoke_publishing`. Reads, drafts
and browser-confirmed updates remain available.

## Data and sign-out

Your source profile stays in your PDS. The hosted service discovers eligible
published profiles even if their authors never connect an agent. Anyone can
list and search the index through `/api/profiles` or the app without signing
in; the MCP needs sign-in.
The public index is stored without encryption on its Railway volume.

Connecting an agent can register a client before account sign-in. Signing in
stores your account's OAuth session and the hosted browser's session; that
browser uses its own session cookie. These records are separate from the
static app's sign-in.

Preparation sends proposed content to the service. Browser publication requests
store pending candidates in the encrypted store. Eligible chat-publishing drafts
are held in server memory and are lost on restart. Draft IDs and confirmation
links expire after ten minutes; expired content can remain until cleanup.
Sessions, registrations and pending browser confirmations are encrypted at rest;
the running service can use them.

Tool requests, profile text and results can enter your agent's model context
and history. Server logs include method/tool names, account DIDs, client IDs
and errors. Hosting providers have their own logging and retention policies.
See the [app privacy page](https://app.itfti.org/privacy) and the
[server storage and logging notes](https://github.com/zhiganov/itfti-server#what-is-stored-and-where).

We use Axiom to see how often each tool is used, which requests fail and how
long they take. For each request, it receives the tool name, the outcome, the
time and the type of app you connected, such as Claude Code. It also receives a
random code for you that changes every day, so we can count people. It doesn't
receive your name, handle, DID, IP address, or anything you send or get back.
The data is stored in the European Union for 30 days. See
[Axiom's privacy notice](https://axiom.co/privacy).

To end hosted access, call `profile_sign_out` before removing the connection.
It affects all of that account's clients on this server, not just the current
agent. It also revokes their chat-publishing permission. It removes the stored
account and browser sessions and pending confirmations, invalidates MCP access
and attempts revocation at the account
provider. If `remoteRevoked` is false, also remove the grant in the provider's
settings. Public profiles and the public index are not deleted by sign-out.
Unbound client registrations and a sign-out timestamp are retained for access
control. Sign-out does not erase logs or every record about the account.

Disconnecting, removing the client entry, clearing browser data or ending only
the hosted confirmation browser session does not revoke agent access.
Do not reset credentials merely to recover a connection; check the client's
reported error first.

Host-level hiding stops the app and hosted public reads from displaying a
profile. It leaves the owner's source record and may leave a saved server copy.

For privacy, abuse or takedown requests, contact
`hello@citizeninfra.org` with a profile URL or DID.
Leave credentials, private evidence and confirmation links out of the report.

## Client documentation

These commands were checked against current documentation on 2 December 2026:

- [OpenCode V2 MCP servers](https://opencode.ai/docs/mcp-servers)
- [Codex MCP configuration](https://developers.openai.com/codex/mcp)
- [Claude Code MCP servers](https://code.claude.com/docs/en/mcp)

Claude.ai's connector and OAuth-client options were checked on 3 December 2026:

- [Use connectors to extend Claude's capabilities](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities).
- [Custom connectors using remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

Documentation and CLI-help checks establish syntax, not a successful native
connection. The live-client evidence above is limited to OpenCode 2.4.3.
