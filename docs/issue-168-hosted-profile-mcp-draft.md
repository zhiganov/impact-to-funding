# Launch hosted profile editing from coding agents

## Goal

Make it easier for someone using OpenCode, Codex CLI or Claude Code to read,
draft and approve updates to their public `org.itfti.profile` record without
copying each field into app.itfti.org.

## Chosen route

The [28 November decision](https://github.com/zhiganov/impact-to-funding/issues/168#issuecomment-7237987326)
selected a separate hosted profile MCP and public profile index on Railway,
at `https://mcp.itfti.org/mcp`. Its implementation is in
[itfti-server](https://github.com/zhiganov/itfti-server), under AGPL-3.0.
This supersedes the local-only recommendation in
`docs/profile-mcp-assessment.md`.

The local `itf_library` server and its three read-only tools stay unchanged.
The [browser JSON handoff](https://github.com/zhiganov/itfti-website/issues/59)
is built and remains an alternative. The profile app stays a separate static
site; the hosted service keeps an index rather than replacing source records
in people's own PDS accounts.

## Delivered and verified

- Public index, list/search API and six MCP tools: `profile_get`,
  `profile_search`, `profile_prepare_update`, `profile_publish`,
  `profile_unpublish` and `profile_sign_out`.
- Collection-scoped OAuth (`atproto repo:org.itfti.profile`), encrypted
  server-side sessions and short-lived human browser confirmation of each
  publish or unpublish. An agent's tool call alone never approves a write.
- Shared app record rules, CID conflict checks and public read-back after a
  confirmed write. Source `createdAt` and compatible unknown fields are preserved.
- Domain, TLS and production storage at `mcp.itfti.org`.
- On earlier `9b24501`, OpenCode 2.4.3 public reads, authenticated preparation,
  timestamp-only human-confirmed updates, restart persistence, wrong-account
  refusal and anonymous rate limiting.
- MCP 2025-11-25 migration in
  [itfti-server #10](https://github.com/zhiganov/itfti-server/pull/10), deployed
  as `822469a66ce3365ae0553550d04f42e625935347`.
  All 184 local tests, PR/main CI and 15 direct live HTTP checks passed.
  The existing OpenCode OAuth binding worked for public reading and
  authenticated preparation after transport reconnection. No publication or
  removal was requested in that migrated-revision check.
  [Server #7](https://github.com/zhiganov/itfti-server/issues/7) is resolved.

The [server verification record](https://github.com/zhiganov/itfti-server/blob/main/docs/verification-2026-12-02.md)
separates the deployments and their coverage. Railway auto-deploy was
verified disabled; the rollout explicitly selected the merged commit.

## Remaining launch work

- Review and publish the app README/privacy/operations updates, hosted-client
  setup guide and assessment supersession. These drafts are prepared; they
  are not yet published.
- Decide which remaining live lifecycle checks are required for launch and
  record any accepted gaps. Hosted new-profile creation, unpublishing,
  authenticated-limit exhaustion, token expiry/refresh and sign-out/revocation
  remain unverified. The browser app's completed cycle is separate evidence.
- Keep existing public profiles intact. A full create/remove cycle needs a
  separately approved suitable test profile and human confirmation of each write.
- Codex and Claude Code setup is documented, but their hosted connections
  remain untested in this cycle.
- Add the hosted service to the existing contact and takedown process:
  hello@citizeninfra.org. Hiding needs the shared rules delivered to both
  repositories; it does not delete the owner's source record.
- Record actual Railway usage and cost after the first week.

## Original assessment acceptance

The original checklist is retained with its existing tick states. The hosted
decision and delivery record above supersede the old implementation route.

- [ ] Compare a local MCP adapter, a small CLI plus browser handoff, and a hosted Streamable HTTP MCP service. Establish whether local MCP removes enough copy/paste friction to justify its OAuth and session-management cost.
- [ ] Define the smallest read, draft, publish and unpublish tool surface. Keep public reads separate from account writes.
- [ ] Define a host-independent human confirmation step for the exact publish or unpublish action. An agent's tool call alone is not publication approval.
- [ ] Specify private OAuth session storage, restoration and sign-out, collection-only permissions, safe URL handling and concurrent-edit behaviour.
- [ ] Reuse the existing setup/undo patterns where useful, and include Codex registration rather than leaving it as an undocumented manual step.
- [ ] Prepare a bounded prototype and verification plan using fictional records or a separately approved test account. Include stopping conditions and cleanup.

## Dependencies and limits

Relates to ItF #7 and the live profile app. The profile MCP and public index do
not supply matchmaking, contact notifications or a private matching database.
Profile adoption is early; usefulness and remaining editing friction still
need evidence.

The original issue was assessment-only. The later hosted-server decision
selected implementation and deployment; it did not select automatic
publication or private-evidence storage. Profiles remain deliberately public.
Account writes and removals always need the person's confirmation of the
exact action.
