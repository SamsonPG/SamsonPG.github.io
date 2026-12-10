### Commands (7)

| Command | Title |
|---|---|
| `scout.connect` | Scout: Connect TryTokka Account |
| `scout.pasteToken` | Scout: Paste Widget Token |
| `scout.tryDemo` | Scout: Try Demo (Sample Spend) |
| `scout.disconnect` | Scout: Disconnect Account |
| `scout.refresh` | Scout: Refresh Now |
| `scout.openPanel` | Scout: Open Spend Panel |
| `scout.openSignup` | Scout: Start Free — trytokka.com |

### Settings (4)

| Setting | Type | Default | What it does |
|---|---|---|---|
| `scout.refreshIntervalMinutes` | number | 30 | How often to refresh spend data (minutes). |
| `scout.showInStatusBar` | boolean | true | Show AI spend in the VS Code status bar. |
| `scout.localAlertThresholdUsd` | number | 0 | Flash the status bar red when monthly spend exceeds this (0 = off). Set email alerts in TryTokka. |
| `scout.showNotifications` | boolean | true | Show a VS Code notification when a new TryTokka alert, sync failure or plan change arrives. Turn this off to keep notifications in the Scout sidebar only. |

### TryTokka URLs it uses (`src/constants.ts`)

| Name | Path on trytokka.com |
|---|---|
| signup | `/signup` |
| dashboard | `/dashboard` |
| pricing | `/pricing` |
| appsSettings | `/dashboard/settings?tab=apps` |
| widgetSummary | `/api/widget-summary` |
