## Endpoints and tools

Repo Mentor does its analysis in the browser and in a local scanner, so the server side is small: a Cloudflare Worker that serves the app and analyses a public GitHub repository on request (rate-limited, with an optional GitHub token for higher limits), and an MCP server that lets an AI assistant query a repository's "brain". Generated from the code:

<!-- include: routes.generated.md -->

## Data

Nothing about a visitor's repository is stored on the server. The Worker fetches the public repository, builds the brain (files, call graph, hubs, flows, quizzes) and returns it; the browser keeps it. The MCP server reads a brain file on the user's own machine. There is no LLM at runtime: lessons and answers come from the analysed code itself, each citing real files.
