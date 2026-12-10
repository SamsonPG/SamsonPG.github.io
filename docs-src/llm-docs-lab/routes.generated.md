| Path | Method | Guard | Notes |
|---|---|---|---|
| `/` | GET | public |  |
| `/index.html` | GET | public |  |
| `/robots.txt` | GET | public |  |
| `/sitemap.xml` | GET | public |  |
| `/llms.txt` | GET | public |  |
| `/quota` | GET | public | Remaining daily model budget. |
| `/health` | GET | public | Liveness. |
| `/probe` | GET | public | Checks the embedding model answers. |
| `/ingest` | POST | bearer token | Upserts chunk vectors (owner token). |
| `/ingest/delete` | POST | public | Deletes vectors by id (owner token). |
| `/search` | GET | rate limit | Top-k chunks for a question (used by the eval runner). |
| `/ask` | GET | rate limit | Streams a cited answer: embed the question, query Vectorize, generate from the retrieved chunks only. |
| `/agent` | GET | rate limit | Tool-calling agent: retrieves chunks as a tool, neutralises retrieved text, answers with citations. |
