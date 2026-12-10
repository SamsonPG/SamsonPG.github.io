## In one paragraph

Repo Mentor is an **offline codebase onboarding engine**. Point it at a repository and it builds a "knowledge brain" (stack, routes, imports, call graph, hubs, blast radius, test coverage, API contracts, dependency risk), then teaches it back with levels, walkthrough playlists, quizzes and an evidence-backed day-1 report. It is **not an LLM wrapper**: analysis and teaching run on your machine with no model and no cloud API at runtime, so results are deterministic and it works air-gapped. Live at [repomentor.acsaven.com](https://repomentor.acsaven.com).

## Three layers

```mermaid
flowchart TB
  R[Repository: GitHub URL, .zip, or local folder] --> S
  subgraph S[Scanner]
    direction LR
    S1[Stack + languages] --- S2[Imports + symbols + call graph]
    S2 --- S3[Framework routes] --- S4[Dependencies + offline CVEs]
  end
  S --> B
  subgraph B[Brain: brain.json]
    direction LR
    B1[Knowledge map, PageRank hubs] --- B2[Blast radius + coverage]
    B2 --- B3[Onboarding report, playlists, doc staleness, drift]
  end
  B --> C
  subgraph C[Classroom: React app]
    direction LR
    C1[Levels + Learn tab] --- C2[Brain / Scan / Plan] --- C3[Ctrl-K search, quizzes]
  end
  B --> M[MCP server: 13 tools for coding agents]
  B --> I[impact CLI: PR blast radius, CI gate]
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
