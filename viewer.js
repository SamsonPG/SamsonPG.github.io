/**
 * viewer.js — in-page viewer for pictures, PDFs and YouTube videos (no dependencies).
 *
 * Pictures: links to .webp/.png/.jpg and photos in a .mosaic gallery open full screen, fitted to
 * the screen, with zoom buttons, wheel and pinch zoom, drag to pan, and ←/→ through a gallery.
 * PDFs: links to .pdf (not the Download buttons) render every page with pdf.js, which is
 * self-hosted in /vendor and only loaded when someone opens a PDF. If pdf.js fails to load, the
 * PDF opens in a new tab as before. Ctrl/⌘/middle-click keep the browser's normal behaviour.
 * Videos: links to a YouTube video (youtube.com/watch?v= or youtu.be/) play here in a
 * youtube-nocookie player that is only created on click; closing the viewer stops it. Links to this
 * site's own .mp4/.webm files (the social reels) play in a plain <video> player the same way.
 */
(() => {
  const BASE = new URL('.', document.currentScript.src).href;
  const PDFJS = BASE + 'vendor/pdfjs-4.10.38/';
  const IMG_RE = /\.(webp|png|jpe?g)(\?|#|$)/i;
  const PDF_RE = /\.pdf(\?|#|$)/i;
  const VID_RE = /\.(mp4|webm)(\?|#|$)/i;
  const YT_RE = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/watch\?(?:[^#]*&)?v=|youtu\.be\/)([\w-]{11})/;

  const dlg = document.createElement('dialog');
  dlg.className = 'pv';
  dlg.setAttribute('aria-label', 'Viewer');
  dlg.innerHTML = `
    <div class="pv__bar">
      <span class="pv__title"></span>
      <span class="pv__tools">
        <button type="button" data-a="prev" aria-label="Previous picture">‹</button>
        <button type="button" data-a="next" aria-label="Next picture">›</button>
        <button type="button" data-a="out" aria-label="Zoom out">−</button>
        <output class="pv__pct" aria-live="polite">100%</output>
        <button type="button" data-a="in" aria-label="Zoom in">+</button>
        <button type="button" data-a="fit" aria-label="Fit to screen">Fit</button>
        <a class="pv__open" target="_blank" rel="noopener" aria-label="Open the original in a new tab">↗</a>
        <a class="pv__dl" download aria-label="Download">⬇</a>
        <button type="button" data-a="close" aria-label="Close viewer">✕</button>
      </span>
    </div>
    <div class="pv__stage" tabindex="-1"><img class="pv__img" alt=""><div class="pv__pdf"></div><div class="pv__video"></div><p class="pv__msg" role="status"></p></div>`;
  document.body.appendChild(dlg);
  const $ = (s) => dlg.querySelector(s);
  const stage = $('.pv__stage'), img = $('.pv__img'), pdfBox = $('.pv__pdf'), videoBox = $('.pv__video'), msg = $('.pv__msg');

  let mode = null, group = [], idx = 0;
  let s = 1, fit = 1, x = 0, y = 0;            // picture scale, fit scale, pan offset
  let pdfDoc = null, pdfScale = 1, pdfFit = 1, renderId = 0;

  const clampScale = (v, base) => Math.min(Math.max(v, base * 0.5), Math.max(base * 8, 4));
  const showPct = (v) => { $('.pv__pct').textContent = Math.round(v * 100) + '%'; };

  // ---- pictures -----------------------------------------------------------------------
  function applyImg() {
    const r = stage.getBoundingClientRect();
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    // Keep at least a quarter of the picture on screen; centre it when it is smaller than the stage.
    x = w <= r.width ? (r.width - w) / 2 : Math.min(Math.max(x, r.width - w - r.width / 4), r.width / 4);
    y = h <= r.height ? (r.height - h) / 2 : Math.min(Math.max(y, r.height - h - r.height / 4), r.height / 4);
    img.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    showPct(s);
  }
  function zoomImg(next, cx, cy) {
    const r = stage.getBoundingClientRect();
    cx = cx ?? r.width / 2; cy = cy ?? r.height / 2;
    next = clampScale(next, fit);
    x = cx - ((cx - x) * next) / s; y = cy - ((cy - y) * next) / s; s = next;
    applyImg();
  }
  function fitImg() {
    const r = stage.getBoundingClientRect();
    fit = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight, 1);
    s = fit; x = 0; y = 0; applyImg();
  }
  function showImage(i) {
    idx = (i + group.length) % group.length;
    const it = group[idx];
    msg.textContent = 'Loading…';
    img.hidden = true;
    img.onload = () => { msg.textContent = ''; img.hidden = false; fitImg(); };
    img.onerror = () => { msg.textContent = 'This picture could not be loaded.'; };
    img.src = it.src; img.alt = it.alt || '';
    $('.pv__title').textContent = (it.alt || '') + (group.length > 1 ? `  ·  ${idx + 1} / ${group.length}` : '');
    $('.pv__open').href = it.src; $('.pv__dl').href = it.src;
  }

  // drag to pan, pinch to zoom, wheel to zoom at the cursor, double-click to toggle fit / 2×
  const pts = new Map(); let pinch = null, drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (mode !== 'img') return;
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s }; drag = null; }
    else drag = { x: e.clientX - x, y: e.clientY - y };
  });
  stage.addEventListener('pointermove', (e) => {
    if (mode !== 'img' || !pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()], r = stage.getBoundingClientRect();
      zoomImg(pinch.s * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d), (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    } else if (drag) { x = e.clientX - drag.x; y = e.clientY - drag.y; applyImg(); }
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) drag = null; };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => {
    if (mode !== 'img') return;
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    zoomImg(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  stage.addEventListener('dblclick', (e) => {
    if (mode !== 'img') return;
    const r = stage.getBoundingClientRect();
    if (s > fit * 1.05) fitImg(); else zoomImg(Math.max(fit * 2.5, 1), e.clientX - r.left, e.clientY - r.top);
  });

  // ---- PDFs ---------------------------------------------------------------------------
  let pdfjsLib = null;
  async function loadPdfJs() {
    if (pdfjsLib) return pdfjsLib;
    pdfjsLib = await import(PDFJS + 'pdf.min.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
    return pdfjsLib;
  }
  async function renderPdf() {
    const id = ++renderId;
    const ratio = window.devicePixelRatio || 1;
    pdfBox.textContent = '';
    for (let n = 1; n <= pdfDoc.numPages; n++) {
      const page = await pdfDoc.getPage(n);
      if (id !== renderId) return;                 // a newer zoom or another PDF took over
      const vp = page.getViewport({ scale: pdfScale });
      const c = document.createElement('canvas');
      c.width = Math.floor(vp.width * ratio); c.height = Math.floor(vp.height * ratio);
      c.style.width = Math.floor(vp.width) + 'px'; c.style.height = Math.floor(vp.height) + 'px';
      c.setAttribute('aria-label', `Page ${n} of ${pdfDoc.numPages}`);
      pdfBox.appendChild(c);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : null }).promise;
    }
    showPct(pdfScale / pdfFit);
  }
  async function showPdf(href, title) {
    msg.textContent = 'Loading the PDF…';
    $('.pv__title').textContent = title;
    $('.pv__open').href = href; $('.pv__dl').href = href;
    try {
      const lib = await loadPdfJs();
      pdfDoc = await lib.getDocument(href).promise;
      const first = await pdfDoc.getPage(1);
      const w = first.getViewport({ scale: 1 }).width;
      pdfFit = pdfScale = Math.min((stage.clientWidth - 24) / w, 1.6);
      msg.textContent = '';
      $('.pv__title').textContent = `${title}  ·  ${pdfDoc.numPages} page${pdfDoc.numPages === 1 ? '' : 's'}`;
      await renderPdf();
    } catch (err) {
      close();
      window.open(href, '_blank', 'noopener');     // fallback: the browser's own PDF viewer
    }
  }
  function zoomPdf(f) { pdfScale = Math.min(Math.max(pdfScale * f, pdfFit * 0.5), pdfFit * 4); renderPdf(); }

  // ---- videos -------------------------------------------------------------------------
  function showVideo(id, title, href) {
    $('.pv__title').textContent = title;
    $('.pv__open').href = href;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    f.title = title || 'YouTube video';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin'; // YouTube refuses to play (error 153) without a referrer
    videoBox.replaceChildren(f);
  }
  function showFile(href, title) {
    $('.pv__title').textContent = title;
    $('.pv__open').href = href;
    const v = document.createElement('video');
    v.src = href; v.controls = v.autoplay = v.playsInline = true;
    v.setAttribute('aria-label', title);
    videoBox.replaceChildren(v);
  }

  // ---- open / close -------------------------------------------------------------------
  function open(kind) {
    mode = kind;
    dlg.dataset.mode = kind;
    img.hidden = kind !== 'img'; pdfBox.hidden = kind !== 'pdf'; videoBox.hidden = kind !== 'video';
    $('[data-a="prev"]').hidden = $('[data-a="next"]').hidden = !(kind === 'img' && group.length > 1);
    if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add('pv-lock'); }
    stage.focus();
  }
  function close() { if (dlg.open) dlg.close(); }
  // Esc closes the dialog natively, so all clean-up lives on the close event.
  dlg.addEventListener('close', () => {
    renderId++; pdfDoc = null; pdfBox.textContent = ''; videoBox.textContent = ''; img.removeAttribute('src'); msg.textContent = '';
    document.documentElement.classList.remove('pv-lock'); mode = null;
  });
  dlg.addEventListener('click', (e) => { if (e.target === stage && mode === 'pdf') return; if (e.target === dlg) close(); });

  $('.pv__tools').addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (!a) return;
    if (a === 'close') return close();
    if (mode === 'img') ({ prev: () => showImage(idx - 1), next: () => showImage(idx + 1), in: () => zoomImg(s * 1.25), out: () => zoomImg(s / 1.25), fit: fitImg })[a]?.();
    if (mode === 'pdf') ({ in: () => zoomPdf(1.25), out: () => zoomPdf(1 / 1.25), fit: () => { pdfScale = pdfFit; renderPdf(); } })[a]?.();
  });
  dlg.addEventListener('keydown', (e) => {
    if (mode === 'video') return;
    if (mode === 'img' && e.key === 'ArrowRight' && group.length > 1) showImage(idx + 1);
    else if (mode === 'img' && e.key === 'ArrowLeft' && group.length > 1) showImage(idx - 1);
    else if (e.key === '+' || e.key === '=') mode === 'img' ? zoomImg(s * 1.25) : zoomPdf(1.25);
    else if (e.key === '-') mode === 'img' ? zoomImg(s / 1.25) : zoomPdf(1 / 1.25);
    else if (e.key === '0') mode === 'img' ? fitImg() : (pdfScale = pdfFit, renderPdf());
    else return;
    e.preventDefault();
  });
  addEventListener('resize', () => { if (mode === 'img' && img.naturalWidth) fitImg(); });

  // ---- wire up the page ---------------------------------------------------------------
  const galleryOf = (el) => {
    const box = el.closest('.mosaic');
    return box ? [...box.querySelectorAll('img')] : [el];
  };
  document.querySelectorAll('.mosaic img').forEach((im) => {
    if (im.closest('a')) return;
    im.tabIndex = 0; im.setAttribute('role', 'button'); im.classList.add('pv-zoomable');
    im.setAttribute('aria-label', `Open picture: ${im.alt || 'photo'}`);
  });
  const openPicture = (el) => {
    const list = galleryOf(el);
    group = list.map((i) => ({ src: i.currentSrc || i.src, alt: i.alt }));
    open('img'); showImage(list.indexOf(el));
  };
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const im = e.target.closest('img.pv-zoomable');
    if (im) { e.preventDefault(); openPicture(im); return; }
    const a = e.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || dlg.contains(a)) return;
    const href = a.href, yt = href.match(YT_RE);
    if (yt) {
      e.preventDefault();
      const title = a.querySelector('h3, h4')?.textContent || a.querySelector('img')?.alt?.replace(/\s*video( thumbnail| poster)?$/i, '')
        || a.closest('article')?.querySelector('h3')?.textContent || a.textContent.trim() || 'Video';
      open('video'); showVideo(yt[1], title.trim(), href);
    } else if (VID_RE.test(href) && new URL(href).origin === location.origin) {
      e.preventDefault();
      open('video'); showFile(href, a.getAttribute('aria-label')?.replace(/^Play\s+/, '') || 'Video');
    } else if (IMG_RE.test(href)) {
      e.preventDefault();
      const inner = a.querySelector('img');
      group = [{ src: href, alt: inner?.alt || a.getAttribute('aria-label') || '' }];
      open('img'); showImage(0);
    } else if (PDF_RE.test(href) && new URL(href).origin === location.origin) {
      e.preventDefault();
      const card = a.closest('.doc');
      const title = card?.querySelector('h3')?.textContent || a.getAttribute('aria-label')?.replace(/\s*\(PDF.*$/, '') || decodeURIComponent(href.split('/').pop());
      open('pdf'); showPdf(href, title);
    }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('img.pv-zoomable')) { e.preventDefault(); openPicture(e.target); }
  });
})();
