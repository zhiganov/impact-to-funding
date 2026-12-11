# Process notes

Session-by-session notes on decisions and state. Newest last.

## 2026-12-04 — unclaimed project pages
- **Done:** Shipped unclaimed project pages with outside readings: #200 (records), itfti-website#82 (app), itfti-server#34 (MCP), #202 (guide; closed #197). First seeded page live: Nagasaki Living Lab, held by `citizen-infra.org`.
- **Decisions:** Seed app.itfti.org publish-first (#198). An inferred theory is allowed only on a project marked `unclaimed`; a project's own page stays `stated` only.
- **State:** Claiming a page and multi-person editing are open (#203). Reader-facing labels still say "Not assessed" and "How:" (#196).
- **Next:** More projects for the seeding list; shareable image or page output (#196).

## 2026-12-11 — v0.9.0 and the itf-profile offer
- **Done:** v0.9.0 released through the release PR (#220), plugin listed (#221), installed and loaded here. README names the optional `itf-profile` plugin; the skill now offers it when the hosted MCP isn't connected (#222). v0.9.1 notes draft started.
- **Decisions:** keep `itf-profile` separate so `itf` stays offline. The guild designs and record lexicons belong to the platform, not this repo: plan to move them to itfti-website (`docs/plans/2026-12-11-platform-home.md` there), not started.
- **State:** `main` clean. The app's lexicon copies have drifted from itfti-server's `org.itfti.project.json`.
- **Next:** the platform move, starting with the lexicon drift; #177 and #102 transfer with it.
