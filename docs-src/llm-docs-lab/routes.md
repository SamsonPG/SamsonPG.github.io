## Endpoints

One Cloudflare Worker (`src/worker.mjs`) serves the page and the API. Reading is public and rate-limited; writing to the index (`/ingest`, `/ingest/delete`) needs the owner's bearer token, because an open ingest endpoint would let anyone poison the answers. Generated from the Worker's code:

<!-- include: routes.generated.md -->

## Data

- **Corpus:** a fixed snapshot of 7 provider documentation pages (pricing and rate limits), each kept as clean Markdown plus typed blocks (`corpus/clean/`, 14 files). Answers come only from this snapshot, and every claim is cited and dated.
- **Index:** the snapshot is split by content-aware chunking (`src/retrieval/chunk.mjs`), embedded with Workers AI and stored in a **Cloudflare Vectorize** index; each vector carries its source page, section and date as metadata, which is what the citations show.
- **Evaluation:** a golden set of 20 questions (`eval/golden-set.json`) is run against the deployed endpoints (`eval/run.mjs`), and a prompt-injection harness (`security/injection.mjs`) plants poisoned documents to check the answer boundary holds. Results are published on the site.
