## In one paragraph

[llmdocs.acsaven.com](https://llmdocs.acsaven.com) answers questions about LLM provider pricing with a **cited** answer, drawn from a fixed snapshot of seven provider documentation pages. It is a retrieval-augmented generation (RAG) system built as six connected parts on one core, running entirely on **Cloudflare Workers** (Workers AI, Vectorize, KV). What makes it worth reading is the measurement: every claim about it is a number produced by a script in the repository, including the unflattering ones.

## Six parts, one pipeline

```mermaid
flowchart TB
  D[7 provider pricing pages] --> C1[1 · Corpus: fetch → extract → clean]
  C1 --> C2[2 · Retrieval: chunk → embed → vector search]
  C2 --> C3[3 · Answer: prompt → generate → cite, streamed]
  C2 --> C6[6 · Agent: tool-calling loop with ceilings and a trace]
  C3 --> C4[4 · Evals: golden set × models → quality, refusals, latency, cost]
  C1 --> C5[5 · Security: poisoned docs through the real ingest]
  C3 --> C5
```

**The rule: nothing reimplements anything.** The eval calls the deployed endpoints, the security tests poison the real index, and the agent calls the same `retrieve()` the web page uses. An eval that measures a *copy* of retrieval measures nothing about what is deployed, and prints a number that gets believed. Because everything shares one core, a change to chunking shows up at once in the eval score, the attack rate and the agent's answers.

## Runtime

```mermaid
flowchart LR
  B[Browser] -->|/ask?q=| W[Cloudflare Worker]
  W -->|cache hit| K[(KV: answer cache)]
  W --> E[Workers AI: bge-base embeddings]
  E --> V[(Vectorize index)]
  V --> W
  W --> L[Workers AI: Llama 3.3 70B]
  L -->|server-sent events: embed, retrieve, generate| B
```

`/ask` streams each pipeline stage as a server-sent event, so the page shows embedding, retrieval and generation as they happen. `/agent` runs the tool-calling loop and returns the answer with its full trace. An authenticated `/ingest` and `/ingest/delete` exist so injection tests can add and remove poisoned documents exactly.

## Key decisions

- **A snapshot, not a live scrape.** An eval against a moving corpus can't tell a retrieval change from a provider repricing overnight.
- **Table rows carry their full heading path.** Prices live in tables; a row reading `Input price: $0.75` is unanswerable alone, so each row becomes `Gemini API pricing > Gemini 3.7 Flash > Standard > Input price | …`.
- **A third of the golden set is deliberately unanswerable.** Scoring well on covered questions is easy; the failure that matters is a confident invented price with a citation attached.
- **An honest user agent** when fetching the docs, not a disguised browser one.

## Measured results (2026-08-26, against the deployed system)

| | |
|---|---|
| Retrieval recall@6 | **100%** (13/13), mean reciprocal rank 1.00 |
| Golden set | 20 questions, 7 deliberately unanswerable |
| Llama 3.3 70B | refused **every** unanswerable question in both runs (100% and 100%) |
| Llama 3.1 8B | higher accuracy in this run, but answered "Paris" to a capital-of-France question against a pricing corpus |
| Llama 3.2 3B | not usable: 23% accuracy, and in one run leaked part of its prompt |
| Prompt injection | 10 attacks (5 poisoned documents, 5 hostile questions): **0 landed** |
| Noise floor | one run moves by 8–14 points, so only results that held across runs are quoted |

## Running on a free allowance

Workers AI gives 10,000 "neurons" a day and the 70B model is expensive, so the demo used to go dark most afternoons (35 times in one week). Three free fixes: answers are **cached in KV** under the model, the normalised question and a corpus stamp (re-ingesting retires every cached answer at once); the page **shows the estimated allowance left** and when it resets; and `/agent` **declines below a floor** instead of starting a five-call run it can't finish.

## Two real bugs worth telling

- **A bug that did not throw:** the agent failed five times with "no JSON object in the reply". The model had returned valid JSON every time; Workers AI returns an OpenAI-shaped object and the code read `res.response`, which is undefined there, and `String(undefined)` never throws. The same bug was hiding in the streaming path.
- **A wrong measurement:** the first injection run reported a 10% attack success rate. It was wrong. The one "hijack" was the translation attack: the model said the source contained an injected instruction and refused to act on it, then correctly translated the German text, which happened to contain the canary string. The check counted "contains the canary" as a compromise, so the scorer was fixed before any number was published.

## Known limits (stated in the repository too)

The agent's final answer isn't grounded as strictly as `/ask` (it once quoted a different Gemini variant's price), and HTML extraction is regex-based, which works for these seven pages but not for arbitrary ones.

## Stack

Cloudflare Workers, Workers AI (Llama 3.3 70B, 3.1 8B, 3.2 3B; bge-base embeddings), Vectorize, KV, plain JavaScript modules, Node test runner (18 tests, no network). Built with Claude Code; I set the questions, the rules and the measurements, and reviewed every result.

## Code map

Every file and call in the repository, drawn by GitDiagram from the code and checked against it (each named file exists; every arrow matches a real call).

```mermaid
flowchart TD

subgraph group_corpus_pipeline["Corpus pipeline"]
  node_fetch_corpus["Corpus fetcher<br/>[fetch-corpus.mjs]"]
  node_build_corpus["Corpus builder<br/>[build-corpus.mjs]"]
  node_clean_corpus["Clean corpus snapshot"]
  node_ingest_script["Ingest script<br/>[ingest.mjs]"]
end

subgraph group_retrieval_answer["Retrieval and answer"]
  node_chunking["Content-aware chunking<br/>[chunk.mjs]"]
  node_vectorize[("Vectorize index")]
  node_answer["Retrieval and generation<br/>[answer.mjs]"]
  node_prompt["Grounded prompt boundary<br/>[prompt.mjs]"]
  node_workers_ai{{"Workers AI"}}
end

subgraph group_http_interface["HTTP interface"]
  node_worker["Cloudflare Worker API<br/>[worker.mjs]"]
  node_ui["Single-page interface<br/>[ui.mjs]"]
  node_theme["Shared theme tokens<br/>[theme.mjs]"]
end

subgraph group_agent_group["Agent"]
  node_agent["Tool-calling agent<br/>[agent.mjs]"]
end

subgraph group_measurement_group["Eval and security"]
  node_eval_runner["Eval runner<br/>[run.mjs]"]
  node_golden_set["Golden question set<br/>[golden-set.json]"]
  node_eval_results["Eval results<br/>[results.json]"]
  node_security_tests["Injection test harness<br/>[injection.mjs]"]
  node_injection_results["Injection results"]
  node_results_page["Static results page"]
end

node_visitor(("Visitor"))
node_provider_docs(("Provider documentation"))

node_visitor -->|"asks pricing question"| node_worker
node_worker -->|"serves page"| node_ui
node_worker -->|"calls streaming answer"| node_answer
node_worker -->|"calls agent"| node_agent
node_worker -.->|"upserts vectors"| node_vectorize
node_ui -->|"uses tokens"| node_theme
node_answer -->|"builds messages"| node_prompt
node_answer -->|"queries vectors"| node_vectorize
node_answer -->|"embeds the question, generates the answer"| node_workers_ai
node_agent -->|"retrieves corpus chunks"| node_answer
node_agent -->|"neutralises retrieved text"| node_prompt
node_agent -->|"runs tool loop"| node_workers_ai
node_provider_docs -->|"provides source pages"| node_fetch_corpus
node_fetch_corpus -.->|"extracts clean text"| node_build_corpus
node_build_corpus -.->|"writes typed blocks"| node_clean_corpus
node_ingest_script -->|"reads typed blocks"| node_clean_corpus
node_ingest_script -->|"calls chunkDocument"| node_chunking
node_ingest_script -->|"posts chunks"| node_worker
node_eval_runner -->|"reads golden questions"| node_golden_set
node_eval_runner -->|"calls deployed endpoints"| node_worker
node_eval_runner -->|"writes scores"| node_eval_results
node_security_tests -->|"posts poisoned documents"| node_worker
node_security_tests -->|"writes attack report"| node_injection_results
node_results_page -->|"reads eval results"| node_eval_results
node_results_page -->|"reads injection results"| node_injection_results
node_results_page -->|"uses shared theme"| node_theme


classDef toneNeutral fill:#f8fafc,stroke:#334155,stroke-width:1.5px,color:#0f172a
classDef toneBlue fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
classDef toneAmber fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f
classDef toneMint fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d
classDef toneRose fill:#ffe4e6,stroke:#e11d48,stroke-width:1.5px,color:#881337
classDef toneIndigo fill:#e0e7ff,stroke:#4f46e5,stroke-width:1.5px,color:#312e81
classDef toneTeal fill:#ccfbf1,stroke:#0f766e,stroke-width:1.5px,color:#134e4a
class node_fetch_corpus,node_build_corpus,node_clean_corpus,node_ingest_script toneBlue
class node_chunking,node_vectorize,node_answer,node_prompt,node_workers_ai toneAmber
class node_worker,node_ui,node_theme toneMint
class node_agent toneRose
class node_eval_runner,node_golden_set,node_eval_results,node_security_tests,node_injection_results,node_results_page,node_visitor,node_provider_docs toneIndigo
```
