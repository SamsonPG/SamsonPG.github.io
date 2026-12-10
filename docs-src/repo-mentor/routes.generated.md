### Cloud Worker (`worker/index.mjs`)

| Path | Method | Guard | Notes |
|---|---|---|---|
| `/api/health` | GET | rate limit |  |
| `/api/analyze` | POST | bearer token |  |

### MCP server (`mcp/repo-mentor-mcp.mjs`): 16 tools an AI assistant can call

| Tool | What it answers |
|---|---|
| `search_brain` | Search the Repo Mentor brain (files, hubs, quizzes) without embeddings. |
| `list_hubs` | List architecture hub files and risk. |
| `blast_radius` | Dependents and callers for a file path. |
| `file_explain` | Plain + technical explanation for a file in the brain. |
| `explain_diff` | Blast radius for a changeset: what a branch or list of files puts at risk, including hubs and weakly-tested files. |
| `list_flows` | End-to-end flows detected in the repo, with their file steps. |
| `next_lesson` | The next teaching unit for a learner, optionally after a given lesson id. |
| `doc_staleness` | Where committed docs no longer match the code, with a score. |
| `coverage_risk` | Files combining many dependents with weak test coverage — read-before-you-touch list. |
| `dependency_risk` | Known CVEs matched offline against installed versions, plus licence obligations, unpinned ranges, and snapshot freshness. Reports explicitly when matching is off or stale rather than implying clean. |
| `list_routes` | Every HTTP route found, including mounted sub-routers and convention expansions, with an honest note on what static reading could not enumerate. |
| `drift_since_last` | What changed since the previous analysis: added/removed files and routes, files that gained dependents, and doc staleness movement. |
| `learning_path` | Which engineering concepts THIS repository actually requires, each with the evidence for it, and what each one rests on. Answers "what should I learn first" from the code rather than from a fixed syllabus — a repo with no database is never told to learn migrations. |
| `complexity_hotspots` | Files ranked by cognitive complexity — how hard the control flow is to follow. Lexical approximation, so a ranking rather than an exact figure. |
| `code_age_and_ownership` | Time since last change per file, foundations that are still moving, and package-level ownership with bus factor. States when the history is too short, when the repository has one contributor, and when the history belongs to an enclosing repository rather than reporting a misleading number. |
| `repo_overview` | Orientation payload: product summary, languages, analysis coverage, hubs, and stats. |
