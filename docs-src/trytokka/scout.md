## What it is

**Scout — AI Spend Tracker** (VS Code Marketplace, v1.1.0) puts a developer's real AI API spend in the VS Code status bar: `$47.20 leaving this month`. Click it for this month, today, the projected month total, the top provider, days left, spike alerts and notifications. It reads from TryTokka; there is no proxy, no SDK and no code change in the user's project. A **Try Demo** command shows realistic sample numbers with no account at all, so a developer can feel the habit before connecting anything.

## How it works

```mermaid
flowchart TD
  DEV((Developer))
  subgraph CORE["Runtime core"]
    EXT["Extension controller<br/><code>extension.ts</code>"]
    API["Widget API client<br/><code>api.ts</code>"]
    DEMO["Demo spend data<br/><code>demo.ts</code>"]
    PSY["Spend state<br/><code>psychology.ts</code>"]
    STO["Secure storage<br/><code>storage.ts</code>"]
  end
  subgraph UI["Presentation"]
    SB["Status bar<br/><code>statusBar.ts</code>"]
    SP["Sidebar spend panel<br/><code>sidebarProvider.ts</code>"]
  end
  subgraph SERVER["TryTokka"]
    T["Widget summary<br/><code>GET /api/widget-summary</code>"]
    C[("Upstash Redis<br/><code>60 s cache per user</code>")]
    D[("Supabase Postgres")]
  end
  KEY[("VS Code SecretStorage<br/><code>OS keychain</code>")]
  DEV -->|runs commands| EXT
  EXT -->|fetches spend| API
  EXT -->|Try Demo| DEMO
  EXT -->|computes state| PSY
  EXT -->|owns| STO
  STO -->|widget token| KEY
  API -->|read-only token| T
  T -->|cached| C
  T -->|reads| D
  EXT -->|updates| SB
  EXT -->|updates| SP
  SB -->|opens| SP
  class EXT,API,DEMO,PSY,STO blue
  class SB,SP amber
  class T,C,D mint
  class KEY sand
```

- **One read-only endpoint.** Scout makes GET requests to `/api/widget-summary` with a widget token. The token can only read the summary; it can't change settings, see keys or start a sync. Tokens are hashed at rest on the server (migration 055).
- **Refresh on a timer** (every 30 minutes by default, clamped to a safe range), with a guard so two refreshes never overlap, plus a manual **Refresh Now** command. The server caches each user's summary for 60 seconds and clears it when a sync, an alert change or a payment changes the numbers.
- **Status bar colour** tells the state at a glance: normal, yellow when nearing the alert threshold or on a high month-end pace, red when the threshold is crossed or a spike is detected.
- **Notifications** mirror the dashboard bell (alert fired, sync failed or recovered, plan changed). Each is shown **once**, so opening VS Code after a quiet week doesn't flood you; a setting keeps them in the sidebar only.
- **Shared workspaces:** with a viewer or member seat, Scout says so up front and changes its advice ("ask your workspace owner to set an alert").

## Privacy

The token lives in VS Code's encrypted `SecretStorage`; no API keys are ever stored in the extension; demo mode never leaves the machine.

## Commands and settings

7 commands (Try Demo, Paste Widget Token, Connect, Disconnect, Refresh Now, Open Spend Panel, Start Free) and 4 settings (`refreshIntervalMinutes`, `showInStatusBar`, `localAlertThresholdUsd`, `showNotifications`).

## Build and release

TypeScript compiled to `out/extension.js`, VS Code engine `^1.85.0`. Published to the VS Code Marketplace and Open VSX with `vsce` and `ovsx` (both need Node 22 or later). The manifest is edited as plain text with ASCII `\u` escapes so the Marketplace renders the icon text correctly.

## Reference: commands, settings and URLs

Generated from the extension's `package.json` and `src/constants.ts`.

<!-- include: scout.generated.md -->
