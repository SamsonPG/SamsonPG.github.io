## How the data is kept

TryTokka's data lives in **Supabase Postgres**. The schema is built only by numbered SQL migrations, applied in order and never edited afterwards, so any copy of the database can be rebuilt exactly. Every table in the public schema has **Row-Level Security** switched on: the database itself refuses a row that belongs to another user or workspace, even if application code has a bug. Provider API keys are stored **encrypted with AES-256-GCM**; only the sync job decrypts one, and a CI check fails the build if any other module tries.

The map and the table below are generated from the migrations themselves (each one replayed in order), not written by hand.

## Relationship map

Each box is one area of the product with its tables. A solid arrow means that area's rows belong to a workspace (a team); a dashed arrow means they belong to a signed-in user (`auth.users`). The table further down lists every column, each reference and the RLS policies on every table.

<!-- include: database-map.generated.md -->

## Every table

<!-- include: database.generated.md -->
