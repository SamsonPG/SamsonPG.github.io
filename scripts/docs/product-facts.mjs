// Reads each product's real code and writes as-built tables as Markdown (docs-src/<product>/*.generated.md),
// so the published Routes/API and Database documents can't drift from the code. Same idea as soundshoppie-facts.mjs.
// node scripts/docs/product-facts.mjs
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';


const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CO = 'G:/MY Company';
const out = (product, name, md) => { writeFileSync(join(ROOT, 'docs-src', product, name), md.trimEnd() + '\n'); console.log(`docs-src/${product}/${name}`); };
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const table = (head, rows) => `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n${rows.map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n')}`;
const walk = (dir, test, acc = []) => { for (const f of readdirSync(dir)) { const p = join(dir, f); statSync(p).isDirectory() ? walk(p, test, acc) : test(p) && acc.push(p); } return acc; };

// ── TryTokka: every API route, its methods, the guards in front of it, and its own WHAT line ──────────
{
  const repo = `${CO}/TryTokka/trytokka`;
  const files = walk(join(repo, 'app/api'), (p) => /[\\/]route\.ts$/.test(p)).sort();
  const GUARDS = [
    [/requireUnlockedAdmin\(/, 'admin + 2FA unlock'], [/verifyCronSecret\(/, 'cron secret'],
    [/verify(Webhook|Payment|Slack)Signature\(|verifySecret\(/, 'signed webhook'], [/resolveWidgetToken\(/, 'widget token'],
    [/verifyUnsubToken\(/, 'unsubscribe token'], [/assertOwnerCanMutate\(|requireOwner\(|assertWorkspaceOwner\(/, 'workspace owner'],
    [/assertCanMutate\(/, 'member who can edit'], [/verifyCurrentPassword\(/, 'password re-check'], [/getUser\(/, 'signed-in user'],
    [/guardMutation\(/, 'origin check'], [/rateLimitAllow\(/, 'rate limit'],
  ];
  const rows = files.map((f) => {
    const src = readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    const path = '/' + relative(join(repo, 'app'), dirname(f)).replace(/\\/g, '/').replace(/\[\.\.\.(\w+)\]/g, ':$1*').replace(/\[(\w+)\]/g, ':$1');
    const methods = [...new Set([...src.matchAll(/^export (?:async function|function|const) (GET|POST|PUT|PATCH|DELETE)\b/gm)].map((m) => m[1]))];
    const guards = GUARDS.filter(([re]) => re.test(src)).map(([, g]) => g);
    const what = (src.match(/\*\s*WHAT:\s*(.+(?:\n\s*\*(?!\s*[A-Z][A-Z ]+:)(?!\/)\s+\S.*)*)/) || [, ''])[1].replace(/\n\s*\*\s*/g, ' ');
    const desc = what.replace(/^((GET|POST|PUT|PATCH|DELETE)(\s*(\/|,|and|\+)\s*)?)+\s*[—:-]?\s*/, '').replace(/^\S/, (c) => c.toUpperCase());
    return [path, methods.join(', '), guards.join(' · ') || 'public', desc];
  });
  const groups = {};
  for (const r of rows) (groups[r[0].split('/')[2]] ||= []).push(r);
  const counts = rows.reduce((a, r) => { r[1].split(', ').forEach((m) => { a[m] = (a[m] || 0) + 1; }); return a; }, {});
  out('trytokka', 'routes.generated.md', `**${rows.length} route files** · ${Object.entries(counts).map(([m, n]) => `${n} ${m}`).join(' · ')} handlers. Guards are read from each file: the helpers it calls before doing any work.\n\n`
    // Founder-only and scheduled-job routes are summarised, not listed: guarded anyway, but no need to publish the map.
    + Object.entries(groups).map(([g, rs]) => (['admin', 'cron'].includes(g)
      ? `### /api/${g} <small>(${rs.length})</small>\n\n${rs.length} ${g === 'admin' ? 'founder-only routes, each behind' : 'scheduled-job routes, each behind'} **${[...new Set(rs.map((r) => r[2].split(' · ')[0]))].join(' / ')}**. What each one does is below; the exact URLs are left out of this public document on purpose.\n\n`
        + rs.map((r) => `- ${(r[3].replace(/`?\/api\/[\w/:*-]+`?\s*/g, '').replace(/^\W+/, '') || r[0].split('/').pop().replace(/-/g, ' ')).replace(/^\S/, (c) => c.toUpperCase())}`).join('\n')
      : `### /api/${g} <small>(${rs.length})</small>\n\n${table(['Route', 'Methods', 'Guards', 'What it does'], rs)}`)).join('\n\n'));

  // Database: replay all migrations in order (create / add / drop / rename / RLS / policies) to get the current schema.
  const migDir = join(repo, 'supabase/migrations');
  const migs = readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort();
  const T = new Map();
  const tname = (s) => s.replace(/^public\./, '').replace(/"/g, '');
  const splitTop = (body) => { const parts = []; let depth = 0, cur = ''; for (const ch of body) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch; } if (cur.trim()) parts.push(cur); return parts; };
  const colOf = (def) => {
    const m = def.trim().match(/^"?([a-z_][a-z0-9_]*)"?\s+(.+)$/is); if (!m || /^(constraint|primary|unique|foreign|check|exclude)$/i.test(m[1])) return null;
    const type = m[2].split(/\s+(?=not\b|null\b|default\b|references\b|primary\b|unique\b|check\b|generated\b|constraint\b)/i)[0].trim().toLowerCase();
    const ref = (m[2].match(/references\s+([\w."]+)/i) || [])[1];
    return { name: m[1], type, ref: ref ? tname(ref) : '', pk: /primary key/i.test(m[2]) };
  };
  for (const f of migs) {
    const sql = readFileSync(join(migDir, f), 'utf8').replace(/--.*$/gm, '');
    const num = f.slice(0, 3);
    for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?([\w."]+)\s*\(/gi)) {
      let i = m.index + m[0].length, depth = 1; while (depth && i < sql.length) { if (sql[i] === '(') depth++; if (sql[i] === ')') depth--; i++; }
      const name = tname(m[1]); if (T.has(name)) continue;
      T.set(name, { cols: splitTop(sql.slice(m.index + m[0].length, i - 1)).map(colOf).filter(Boolean), rls: false, policies: new Set(), since: num });
    }
    for (const m of sql.matchAll(/alter\s+table\s+(?:only\s+)?(?:if\s+exists\s+)?([\w."]+)\s+([^;]+);/gi)) {
      const t = T.get(tname(m[1])); if (!t) continue;
      for (const part of splitTop(m[2])) {
        const add = part.match(/add\s+column\s+(?:if\s+not\s+exists\s+)?(.+)/is); const drop = part.match(/drop\s+column\s+(?:if\s+exists\s+)?"?(\w+)/i);
        const ren = part.match(/rename\s+column\s+"?(\w+)"?\s+to\s+"?(\w+)/i);
        if (add) { const c = colOf(add[1]); if (c && !t.cols.some((x) => x.name === c.name)) t.cols.push(c); }
        if (drop) t.cols = t.cols.filter((x) => x.name !== drop[1]);
        if (ren) { const c = t.cols.find((x) => x.name === ren[1]); if (c) c.name = ren[2]; }
        if (/enable\s+row\s+level\s+security/i.test(part)) t.rls = true;
      }
    }
    for (const m of sql.matchAll(/drop\s+table\s+(?:if\s+exists\s+)?([\w."]+)/gi)) T.delete(tname(m[1]));
    for (const m of sql.matchAll(/create\s+policy\s+("[^"]+"|\w+)\s+on\s+([\w."]+)/gi)) T.get(tname(m[2]))?.policies.add(m[1]);
    for (const m of sql.matchAll(/drop\s+policy\s+(?:if\s+exists\s+)?("[^"]+"|\w+)\s+on\s+([\w."]+)/gi)) T.get(tname(m[2]))?.policies.delete(m[1]);
  }
  const tables = [...T.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  out('trytokka', 'database.generated.md', `**${tables.length} tables** in the public schema after replaying all **${migs.length} migrations** (\`${migs[0].slice(0, 3)}\` … \`${migs.at(-1).slice(0, 3)}\`). `
    + `Row-Level Security is on for ${tables.filter(([, t]) => t.rls).length} of them; ${tables.reduce((n, [, t]) => n + t.policies.size, 0)} policies are live.\n\n`
    + table(['Table', 'RLS · policies', 'Since', 'Columns (→ references)'], tables.map(([n, t]) => [`\`${n}\``, `${t.rls ? 'on' : 'off'} · ${t.policies.size}`, t.since,
      t.cols.map((c) => `${c.name}${c.pk ? ' (PK)' : ''} ${c.type}${c.ref ? ` → ${c.ref}` : ''}`).join(', ')])));

  // Relationship map, GitDiagram style: tables grouped by area; arrows for references between tables, and one
  // "owned by" arrow per group to the user (33 tables point at auth.users, so drawing each would be a star).
  const AREAS = [['spend', 'Spend & sync', 'blue', /connection|usage|sync|spend|pricing|price|model|budget|manual|provider|import|snapshot|insight/],
    ['billing', 'Billing', 'amber', /billing|(?<!push_)subscription|payment|plan|invoice|refund|dispute|entitlement/],
    ['alerts', 'Alerts & notifications', 'rose', /alert|notif|push|email|digest|unsub|webhook/],
    ['team', 'Workspaces & access', 'mint', /workspace|member|invite|api_key|widget|team|seat|preference/],
    ['ops', 'Admin & operations', 'indigo', /admin|flag|cron|health|audit|job|telemetry|throttle|lock/],
    ['growth', 'Growth', 'sand', /referral|newsletter|rating|interest|social|support|feedback|waitlist|funnel/],
    ['security', 'Security & privacy', 'rose', /key_access|device|mfa|recovery|legal|retention|consent/]];
  const area = (n) => (AREAS.find(([, , , re]) => re.test(n)) || ['other', 'Other', 'sand'])[0];
  const id = (n) => 't_' + n.replace(/\W/g, '_');
  const byArea = {};
  for (const [n, t] of tables) (byArea[area(n)] ||= []).push([n, t]);
  // Two hubs (auth.users, workspaces) get one arrow per group; only references to other tables are drawn one by one.
  const HUBS = { 'auth.users': 'owned by', workspaces: 'scoped to workspace' };
  // One box per area listing its tables (44 boxes can't fit an A4 page legibly); arrows show the two hubs.
  const lines = ['flowchart LR', '  U(("auth.users"))'];
  for (const [key, title, tone] of [...AREAS, ['other', 'Other', 'sand']]) {
    const list = byArea[key]; if (!list) continue;
    lines.push(`  ${key}["${title} · ${list.length}<br/><code>${list.map(([n]) => n).join('<br/>')}</code>"]`, `  class ${key} ${tone}`);
    if (list.some(([, t]) => t.cols.some((c) => c.ref === 'auth.users'))) lines.push(`  ${key} -.->|${HUBS['auth.users']}| U`);
    if (key !== 'team' && list.some(([, t]) => t.cols.some((c) => c.ref === 'workspaces'))) lines.push(`  ${key} -->|${HUBS.workspaces}| team`);
  }
  out('trytokka', 'database-map.generated.md', '```mermaid\n' + lines.join('\n') + '\n```');
}

// ── Worker endpoints (llm-docs-lab, Repo Mentor, the Try sites): path tests in the request handler ──────
const workerRoutes = (file, notes = {}) => {
  const lines = readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n'); const seen = new Map();
  const RE = /pathname(?:\s*===\s*'([^']+)'|\.startsWith\('([^']+)'\))/g;
  const hits = lines.map((l, i) => (RE.test(l) ? i : -1)).filter((i) => i >= 0); RE.lastIndex = 0;
  lines.forEach((l, i) => {
    for (const m of l.matchAll(RE)) {
      const path = m[1] || `${m[2]}…`; if (seen.has(path)) continue;
      const next = hits.find((h) => h > i) ?? i + 40;
      const win = lines.slice(i, Math.min(next, i + 40)).join('\n'); // this route's own branch only
      const method = [...new Set([...win.matchAll(/method\s*[!=]==\s*'([A-Z]+)'/g)].map((x) => x[1]))].join(', ') || 'GET';
      const guard = [/[Bb]earer|authorization|_TOKEN|tokenMatches\(/.test(win) && 'bearer token', /rateLimited?\(|RATE_LIMIT\b/.test(win) && 'rate limit'].filter(Boolean).join(' · ') || 'public';
      let c = ''; for (let j = i - 1; j >= Math.max(0, i - 4); j--) { const t = lines[j].trim(); if (t === '*/' || t === '/*') continue; if (/^\/\/|^\*|^\/\*/.test(t)) c = t.replace(/^\/\/\s?|^\/?\*+\s?|\*\/$/g, '').replace(/^[─\s]+|[─\s]+$/g, '') + ' ' + c; else if (t) break; }
      seen.set(path, [`\`${path}\``, method, guard, notes[path] || c.trim()]);
    }
  });
  return [...seen.values()];
};
out('llm-docs-lab', 'routes.generated.md', table(['Path', 'Method', 'Guard', 'Notes'], workerRoutes(`${CO}/llm-docs-lab/src/worker.mjs`, {
  '/ask': 'Streams a cited answer: embed the question, query Vectorize, generate from the retrieved chunks only.', '/agent': 'Tool-calling agent: retrieves chunks as a tool, neutralises retrieved text, answers with citations.',
  '/search': 'Top-k chunks for a question (used by the eval runner).', '/ingest': 'Upserts chunk vectors (owner token).', '/ingest/delete': 'Deletes vectors by id (owner token).',
  '/health': 'Liveness.', '/probe': 'Checks the embedding model answers.', '/quota': 'Remaining daily model budget.' })));
{
  const rm = `${CO}/Repo-mentor`;
  const mcp = readFileSync(`${rm}/mcp/repo-mentor-mcp.mjs`, 'utf8');
  const tools = [...mcp.matchAll(/name:\s*'([a-z_]+)',\s*\n?\s*description:\s*'([^']+)'/g)].map((m) => [`\`${m[1]}\``, m[2]]);
  out('repo-mentor', 'routes.generated.md', `### Cloud Worker (\`worker/index.mjs\`)\n\n${table(['Path', 'Method', 'Guard', 'Notes'], workerRoutes(`${rm}/worker/index.mjs`))}\n\n`
    + `### MCP server (\`mcp/repo-mentor-mcp.mjs\`): ${tools.length} tools an AI assistant can call\n\n${table(['Tool', 'What it answers'], tools)}`);
}
{
  const sites = [['TryQuickImg', `${CO}/TryQuickImg/tryquickimg`], ['TryDevSnip', `${CO}/TryDevSnip/trydevsnip`], ['TryCalculatingNow', `${CO}/TryCalcNest/trycalcnest`], ['acsaven.com', `${CO}/Acsaven/acsaven`]];
  out('try-tools', 'routes.generated.md', sites.map(([name, dir]) => {
    const pages = existsSync(join(dir, 'src/pages')) ? walk(join(dir, 'src/pages'), (p) => /\.(astro|md|mdx|ts)$/.test(p)).length : 0;
    const w = existsSync(join(dir, 'worker.js')) ? workerRoutes(join(dir, 'worker.js')) : [];
    return `### ${name} <small>(${pages} page files in src/pages; dynamic files expand to many pages at build)</small>\n\n${w.length ? table(['Path', 'Method', 'Guard', 'Notes'], w) : 'Static site: no server routes; the Worker only serves files and adds headers.'}`;
  }).join('\n\n'));
}

// ── Scout: commands, settings and stored state, straight from package.json and storage.ts ─────────────
{
  const dir = `${CO}/TryTokka/trytokka-vscode-ext`;
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const props = pkg.contributes.configuration?.properties || pkg.contributes.configuration?.[0]?.properties || {};
  const consts = readFileSync(join(dir, 'src/constants.ts'), 'utf8');
  const urls = [...consts.matchAll(/(\w+):\s*`?\$\{TRYTOKKA_ORIGIN\}([^`'",]+)/g)].map((m) => [m[1], m[2]]);
  out('trytokka', 'scout.generated.md', `### Commands (${pkg.contributes.commands.length})\n\n${table(['Command', 'Title'], pkg.contributes.commands.map((c) => [`\`${c.command}\``, c.title]))}\n\n`
    + `### Settings (${Object.keys(props).length})\n\n${table(['Setting', 'Type', 'Default', 'What it does'], Object.entries(props).map(([k, v]) => [`\`${k}\``, v.type, JSON.stringify(v.default), v.description || v.markdownDescription || '']))}\n\n`
    + `### TryTokka URLs it uses (\`src/constants.ts\`)\n\n${table(['Name', 'Path on trytokka.com'], urls.map(([n, p]) => [n, `\`${p}\``]))}`);
}

// ── astro-ops: the CLI's gates and every config option with its default ───────────────────────────────
{
  const dir = `${CO}/AstroStarter/astro-production-starter`;
  const { DEFAULTS } = await import(new URL(`file:///${dir}/src/config.mjs`.replace(/ /g, '%20')).href); // the real defaults object
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
  const bin = readFileSync(join(dir, 'bin/astro-ops.mjs'), 'utf8');
  const cmds = [...new Set([...bin.matchAll(/'(integrity|build-id|freshness|external-assets|discovery|links|budgets|init|all|check)'/g)].map((m) => m[1]))];
  out('try-tools', 'astro-ops.generated.md', `**Commands:** ${cmds.map((c) => `\`astro-ops ${c}\``).join(' · ')}\n\n`
    + Object.entries(DEFAULTS).map(([gate, opts]) => `### ${gate}\n\n${table(['Option', 'Default'], flat(opts).map(([k, v]) => [`\`${k}\``, `\`${JSON.stringify(v)}\``]))}`).join('\n\n'));
}
