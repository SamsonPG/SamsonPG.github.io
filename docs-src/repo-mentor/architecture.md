## In one paragraph

Repo Mentor is an **offline codebase onboarding engine**. Point it at a repository and it builds a "knowledge brain" (stack, routes, imports, call graph, hubs, blast radius, test coverage, API contracts, dependency risk), then teaches it back with levels, walkthrough playlists, quizzes and an evidence-backed day-1 report. It is **not an LLM wrapper**: analysis and teaching run on your machine with no model and no cloud API at runtime, so results are deterministic and it works air-gapped. Live at [repomentor.acsaven.com](https://repomentor.acsaven.com).

## Three layers

```mermaid
flowchart TD
  R(("Repository<br/>GitHub URL · .zip · folder"))
  subgraph SCAN["Scanner"]
    SR["Scan entry<br/><code>scanner/scan-repo.mjs</code>"]
    PL["Pipeline<br/><code>scanner/pipeline.mjs</code>"]
    KM["Knowledge map + hubs<br/><code>scanner/knowledge-map.mjs</code>"]
    LE["Lesson engine<br/><code>scanner/lesson-engine.mjs</code>"]
  end
  BR[("Brain<br/><code>brain.json</code>")]
  subgraph USE["Where the brain is used"]
    UI["Classroom app<br/><code>src/App.tsx</code>"]
    MCP["MCP server · 16 tools<br/><code>mcp/repo-mentor-mcp.mjs</code>"]
    IMP["PR blast radius · CI gate<br/><code>scanner/impact-cli.mjs</code>"]
  end
  W["Cloud Worker<br/><code>worker/index.mjs</code>"]
  GH["GitHub API"]
  R -->|scanned| SR
  SR --> PL
  PL -->|imports, call graph, routes, deps| KM
  PL -->|levels, quizzes| LE
  KM -->|writes| BR
  LE -->|writes| BR
  BR --> UI
  BR --> MCP
  BR --> IMP
  UI -->|public repo URL| W
  W -->|fetches files| GH
  W -->|builds a quick cloud brain| BR
  class SR,PL,KM,LE blue
  class UI,MCP,IMP amber
  class BR mint
  class W,GH indigo
```

## Two ways in

| Lane | Input | Needs |
|---|---|---|
| Online | public or private GitHub URL, or a .zip upload | a token only for private repos |
| Offline | a local folder path | `npm run install:agent` on that machine |

After analysis the learner picks **Zero knowledge** or **I know this repo**, and the lessons adapt.

## What the scanner understands

- **Full analysis** for TypeScript/JavaScript (including Astro, Vue and Svelte single-file components), Python, Go, Rust, Java/Kotlin, Ruby, PHP and C#: import graph, symbols, hubs, blast radius, PageRank, framework routes, call signatures and lessons. SQL, CSS, Markdown and YAML are counted only.
- **Routes from the frameworks each language really uses:** Flask, FastAPI, Django; gin, echo, chi, net/http; Spring; Rails; Laravel, Symfony; ASP.NET; axum, actix; Express and Hono. File-based routing (`src/pages/`, `src/routes/`) is expanded into real routes, including dynamic `[slug]` segments.
- **Indirection is followed where it can be:** `include('app.api.urls')`, `app.use('/api', router)`, `include_router(prefix=)`, route groups and resource routes are resolved and prefixed. What only exists at runtime is flagged, and the route list is presented as **a floor, not a total**.

## Honest about missing data

The tool never lets absent data look like safety. Dependency CVEs are matched offline from an OSV snapshot (npm, PyPI, Go, crates.io, Maven, RubyGems, Packagist, NuGet), version-aware, and the report says when there is *no snapshot*, a *stale snapshot* (over 30 days) or *partial coverage*. A committed lock file lets an air-gapped machine match CVEs; a weekly workflow rebuilds it and opens a PR so freshness doesn't depend on anyone remembering. The UI states which language tier applied and how much of the repo was analysed; it will not show an empty graph and call it an answer.

## Beyond onboarding

- `impact`: PR blast radius as Markdown, or JSON with `--fail-on high` as a CI gate.
- `analyze --share`: writes `.repo-mentor/brain.json` so a team shares one brain.
- `mcp`: 13 MCP tools so a coding agent can ask the brain instead of re-reading the repo.

## Stack and quality

React + Vite front end, a Cloudflare Worker for the hosted lane, a Node scanner, jsPDF for the day-1 report, fflate for zip uploads. 98 source files, 59 test files (Vitest unit tests and Playwright end-to-end), 34 npm scripts. Built with Claude Code; I set the scope, the rules above ("never let absent data read as safety") and reviewed and tested the results.
