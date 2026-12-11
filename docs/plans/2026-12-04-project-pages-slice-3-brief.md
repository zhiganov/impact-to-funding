# Brief: project pages, slice 3 (ItF writes a project draft)

**For:** an agent working in this repository. **Design:**
[Project pages](https://github.com/zhiganov/itfti-website/blob/main/docs/design/project-pages-design.md). Slice 1 merged as #193
(`c8cee8f`): the record lexicons and `tools/itfti-records/toc-mermaid.mjs`.

## Goal

The ItF skill can turn a project and its theory of change into a local draft
file the app will import in slice 4, and show the theory of change as Mermaid
in Markdown. This is the only way to author a theory of change at first: the
app has no diagram editor.

## Work

1. **Draft format.** Model it on the profile draft in
   [`references/profile-draft-handoff.md`](../../references/profile-draft-handoff.md):

   ```json
   {
     "format": "itf.project-draft/0.1-local",
     "project": { "name": "…", "summary": "…", "areas": [], "links": [], "status": "active" },
     "theoryOfChange": { "view": "stated", "title": "…", "nodes": [], "links": [] }
   }
   ```

   - `project` holds `org.itfti.project` fields except `createdAt`,
     `updatedAt` and `movedTo`. `contributors` and `readings` are left out at
     first: the app adds them in slice 4 and 5.
   - `theoryOfChange` holds `org.itfti.theoryOfChange` fields except
     `project`, `createdAt` and `updatedAt`. The app fills `project` with the
     published project's URI and CID when it publishes.
   - Either part may be absent, but not both. To update an existing project,
     add `"projectUri": "at://…"`.
2. **Checker.** Add `tools/itfti-records/draft.mjs` with a CLI
   (`node tools/itfti-records/draft.mjs check <file>`) that:
   - checks the wrapper, then validates each part against its lexicon by
     filling the missing required fields with placeholders;
   - runs the generator's graph checks;
   - on success, prints the Mermaid (`tocToMermaid`) in a fenced `mermaid`
     block, then the `tocToText` list;
   - on failure, prints each problem plainly and exits 1.
   Tests with fictional drafts: valid, missing both parts, a bad node
   reference, an oversized label, a wrong `format`.
3. **Guide.** Add `references/project-draft-handoff.md`, in the style of the
   profile guide:
   - when to use it: the person wants a project page on app.itfti.org;
   - establish approved public content first, as for profiles; nothing private,
     and a theory of change is public once published;
   - build the theory of change with the
     [reconstruction playbook](../../playbooks/reconstruct-theory-of-change.md)
     or the learning reference. Each link's `support` comes from the claim
     guidance, with its reason in `mechanism` or evidence, never guessed. Keep
     unknown links `not-assessed`;
   - write the draft outside the skill folder, run the checker if the tools are
     available, and show the person the Mermaid and the text list to approve;
   - say that importing it into the app comes with slice 4, and until then the
     file and its Mermaid are the result.
4. **Hooks.**
   - `SKILL.md`: one routing line for "a project page on app.itfti.org",
     pointing at the new guide, next to the profile line.
   - The reconstruction playbook's "Leave a useful result": one sentence that a
     reconstruction can become a project draft, with a link.
5. **Shipping.** Check whether `tools/itfti-records` ships in the skill bundle
   and the Claude Code plugin. If it doesn't, the guide must work without the
   checker: describe the format fully, and say the checker is for repository
   checkouts. Don't change what ships without saying so in the PR.
6. **Example.** A fictional Maple Desk draft under
   `tools/itfti-records/examples/`, which the checker accepts.

## Check

- `cd tools/itfti-records && npm ci && npm test && npm run validate` passes.
- The root `npm test` passes, including the link and package checks.
- Run the checker on the Maple Desk draft and paste its output in the PR.

## Rules

- New branch from the latest `main`, open a PR, don't merge.
- Fictional data only. Write nothing to any ATProto account.
- Plain, short sentences. No em dashes.
- Don't touch `org.itfti.profile` or the profile guide's behaviour.

## Out of scope

The app's import and publish (slice 4), contributor confirmation (slice 5), the
index and MCP tools (slice 6).
