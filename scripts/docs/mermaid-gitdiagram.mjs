// GitDiagram-style Mermaid setup, shared by build-docs (PDFs) and render-codemap (case-study code maps).
export const MERMAID = 'https://cdn.jsdelivr.net/npm/mermaid@11.17.2/dist/mermaid.esm.min.mjs';
export const MERMAID_ELK = 'https://cdn.jsdelivr.net/npm/@mermaid-js/layout-elk@1.0.2/dist/mermaid-layout-elk.esm.min.mjs';
export const MERMAID_SCRIPT = `<script type="module">
if (!document.querySelector('.mermaid')) document.body.dataset.ready = '1';
else {
  const [{ default: mermaid }, { default: elk }] = await Promise.all([import('${MERMAID}'), import('${MERMAID_ELK}')]);
  mermaid.registerLayoutLoaders(elk);
  // GitDiagram's look: ELK orthogonal routing, pastel groups with mono caps titles, rounded shadowed boxes, mono file line + edge labels.
  mermaid.initialize({ startOnLoad: false, securityLevel: 'loose', theme: 'base', layout: 'elk',
    flowchart: { htmlLabels: true, curve: 'linear', padding: 12, nodeSpacing: 30, rankSpacing: 40 },
    elk: { nodePlacementStrategy: 'BRANDES_KOEPF', mergeEdges: false },
    er: { fontSize: 11 },
    themeVariables: { fontFamily: 'Segoe UI, system-ui, sans-serif', fontSize: '12px', primaryColor: '#f7f4ff', primaryBorderColor: '#b3a8d9',
      primaryTextColor: '#1f1a2e', lineColor: '#7a6ea3', clusterBkg: '#ece6fb', clusterBorder: '#cfc4f1', edgeLabelBackground: '#f3ecfd', tertiaryColor: '#f3ecfd' },
    themeCSS: '.cluster rect{rx:14px;ry:14px}.cluster-label .nodeLabel,.cluster-label span,.cluster-label p{font:600 9.5px Consolas,ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:#4b4f8c}'
      + '.node rect,.node polygon,.node circle,.node path{filter:drop-shadow(0 1px 1.5px rgba(50,30,90,.28))}.node rect{rx:8px;ry:8px}.nodeLabel{font-weight:600;line-height:1.25}'
      + '.nodeLabel code{display:block;font:400 9.5px Consolas,ui-monospace,monospace;color:#5c5873;background:none;padding:0;margin-top:1px}'
      + '.edgeLabel,.edgeLabel p,.edgeLabel span,.labelBkg{font:9.5px Consolas,ui-monospace,monospace;color:#3f3a55;background:#f3ecfd}.flowchart-link{stroke-width:1.3px}' });
  // Shared tones (GitDiagram's palette): write "class a,b blue" in any flowchart.
  const TONES = '\\nclassDef blue fill:#dde5ff,stroke:#8ea2e8,color:#1e2a5a\\nclassDef mint fill:#dcf3e6,stroke:#79c79a,color:#14432a'
    + '\\nclassDef amber fill:#fdecd6,stroke:#e2a95c,color:#5a3608\\nclassDef rose fill:#fde3e8,stroke:#e58ea2,color:#5c1427'
    + '\\nclassDef indigo fill:#e8e3fb,stroke:#9d8fe0,color:#2c2366\\nclassDef sand fill:#f6efe6,stroke:#c9b49a,color:#3f3222';
  document.querySelectorAll('.mermaid').forEach((el) => { if (/^\\s*flowchart/.test(el.textContent)) el.textContent += TONES; });
  mermaid.run({ querySelector: '.mermaid' }).then(() => { document.body.dataset.ready = '1'; }, (e) => { document.body.dataset.ready = 'error:' + e.message; });
}
</script>`;
