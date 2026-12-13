// Framer er JS-er bodole amader nijer choto JS: scroll reveal, mobile menu etc.
(() => {
  const hidden = (e) => {
    const s = e.getAttribute('style') || '';
    return /opacity:\s*0(\.001)?(;|$)/.test(s);
  };
  const els = [...document.querySelectorAll('[style*="opacity:0"],[style*="opacity: 0"]')].filter(hidden);
  els.forEach((e) => {
    e.__orig = { t: e.style.transform, f: e.style.filter };
    e.style.transition = 'opacity 1.2s cubic-bezier(.22,.61,.36,1), transform 1.2s cubic-bezier(.22,.61,.36,1), filter 1.2s ease';
  });
  const show = (e) => { e.__shown = true; e.style.opacity = '1'; e.style.transform = 'none'; e.style.filter = 'none'; };
  // ek row-er card (3 column) gulo: scroll korle 1st, aro scroll korle 2nd, tarpor 3rd
  const rowIndex = (e) => {
    const r = e.getBoundingClientRect();
    if (!r.width || !e.parentElement) return 0;
    const sib = els.filter((x) => x !== e && x.parentElement === e.parentElement && x.getBoundingClientRect().width && Math.abs(x.getBoundingClientRect().top - r.top) < 40);
    if (!sib.length) return 0;
    return sib.filter((x) => x.getBoundingClientRect().left < r.left - 4).length;
  };
  const idx = new Map();
  const check = () => {
    const vh = window.innerHeight;
    for (const e of els) {
      if (e.__shown) continue;
      const r = e.getBoundingClientRect();
      if (!r.width) continue;
      if (!idx.has(e)) idx.set(e, rowIndex(e));
      const i = idx.get(e);
      if (r.bottom < 0 || r.top < vh * (0.9 - 0.2 * i)) show(e);
    }
  };
  let tick = false;
  const onScroll = () => { if (tick) return; tick = true; requestAnimationFrame(() => { tick = false; check(); }); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { idx.clear(); onScroll(); });
  check();
})();

// Live clock (Dhaka) - ghonta:minute:second, protit second e cholbe
(() => {
  const re = /\d{1,2}:\d{2}(:\d{2})?\s?[AP]M/;
  const nodes = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) if (re.test(w.currentNode.nodeValue) && !w.currentNode.parentElement.closest('script,style,noscript')) nodes.push(w.currentNode);
  if (!nodes.length) return;
  const tick = () => {
    const t = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    nodes.forEach((n) => { n.nodeValue = n.nodeValue.replace(re, t); });
  };
  tick(); setInterval(tick, 1000);
})();

// Mobile menu: Framer er "closed" <-> "open" variant toggle
(() => {
  const icons = document.querySelectorAll('[data-framer-name="Menu Icon"]');
  icons.forEach((icon) => {
    let root = icon.parentElement;
    while (root && !/framer-v-[a-z0-9]+/.test(root.className)) root = root.parentElement;
    if (!root) return;
    const closedCls = (root.className.match(/framer-v-[a-z0-9]+/) || [])[0];
    const OPEN = 'framer-v-1vfevig';
    const top = icon.querySelector('[data-framer-name="Top"]');
    const bottom = icon.querySelector('[data-framer-name="Bottom"]');
    icon.style.cursor = 'pointer';
    const set = (open) => {
      root.classList.toggle(OPEN, open);
      root.classList.toggle(closedCls, !open);
      if (top) top.style.transform = open ? 'rotate(45deg)' : 'none';
      if (bottom) bottom.style.transform = open ? 'rotate(-45deg)' : 'none';
      root.dataset.open = open ? '1' : '';
    };
    icon.addEventListener('click', (e) => { e.stopPropagation(); set(!root.dataset.open); });
    root.querySelectorAll('a[href]').forEach((a) => a.addEventListener('click', () => set(false)));
  });
})();

// Framer er nested link (span[href]) gulo clickable kori
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-nested-link][href]');
  if (el && !e.target.closest('a[href]')) { e.preventDefault(); location.href = el.getAttribute('href'); }
});

// Card/button jeta data-href ache (admin theke deya link)
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-href]');
  if (!el) return;
  const h = el.getAttribute('data-href');
  if (/^https?:\/\//.test(h) && !h.startsWith(location.origin)) window.open(h, '_blank', 'noopener');
  else location.href = h;
});

// Filter tab (My work / Templates)
(() => {
  const tabs = [...document.querySelectorAll('[data-framer-name$=" Filter"]')];
  const cards = [...document.querySelectorAll('[data-cat]')].filter((e) => !e.hasAttribute('data-framer-name') || e.getAttribute('data-framer-name') === 'Primary');
  if (!tabs.length || !cards.length) return;
  const norm = (x) => x.toLowerCase().replace(/website design/g, 'web design').replace(/\s+/g, ' ').trim();
  const unit = (el) => { const v = el.closest('.ssr-variant'); return v && v.parentElement && v.parentElement.children.length > 3 ? v : el; };
  const active = (t, on) => {
    t.style.setProperty('--border-bottom-width', on ? '2px' : '0px'); t.style.setProperty('--border-color', '#6d28d9');
    const sp = t.querySelector('span'); if (sp) sp.style.color = on ? '#181422' : '#706a82';
  };
  tabs.forEach((t) => t.addEventListener('click', () => {
    const label = norm(t.textContent); const all = label === 'all';
    tabs.forEach((x) => active(x, x === t));
    cards.forEach((c) => { const m = all || norm(c.getAttribute('data-cat')).includes(label.replace(/ design$/, '').replace(/^web$/, 'web')); unit(c).style.display = m ? '' : 'none'; });
  }));
})();

// Footer wordmark "ROBIN": container-er full width, height adhek visible
(() => {
  const spans = [...document.querySelectorAll('span[data-wordmark]')];
  const fit = () => {
    spans.forEach((sp) => {
      const box = sp.closest('[data-framer-component-type="RichTextContainer"]');
      if (!box) return;
      const col = box.closest('[data-framer-name="Column"]') || box.closest('[data-framer-name="Footer"]');
      if (!col) return;
      const cs = getComputedStyle(col);
      const target = col.getBoundingClientRect().width - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0) - 0;
      if (!(target > 50) || !box.getBoundingClientRect().width) return;
      sp.style.display = 'inline-block'; sp.style.whiteSpace = 'nowrap';
      // glyph er asol (ink) width mapi, jate left/right e kete na jay
      const cv = document.createElement('canvas').getContext('2d');
      cv.font = '700 100px "Inter Display", Inter, sans-serif'; cv.letterSpacing = '-6px';
      const m = cv.measureText('ROBIN');
      const ink = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
      if (!ink) return;
      const fs = 100 * target / ink;
      sp.style.fontSize = fs + 'px';
      sp.style.marginLeft = (m.actualBoundingBoxLeft * fs / 100) + 'px';
      const p = sp.closest('p'); if (p) p.style.lineHeight = '0.8em';
      box.style.width = target + 'px';
      box.style.height = Math.round(fs * 0.5) + 'px';
      box.style.overflow = 'hidden';
    });
  };
  if (!spans.length) return;
  const run = () => requestAnimationFrame(fit);
  window.addEventListener('resize', run);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  run(); window.addEventListener('load', run);
})();

// Home "Selected works": poora item (preview image shoho) clickable -> case study page
(() => {
  document.querySelectorAll('[data-framer-name^="Work "]').forEach((w) => {
    const a = w.querySelector('a[href^="/projects/"]');
    if (!a) return;
    w.style.cursor = 'pointer';
    w.addEventListener('click', (e) => { if (e.target.closest('a[href]')) return; location.href = a.getAttribute('href'); });
  });
})();

// Hover: purple <-> white color ulte jabe (fade)
(() => {
  const css = `
.inv-p,.inv-w,.inv-p .ib-p{transition:background-color .35s ease,color .35s ease,box-shadow .35s ease!important}
.inv-p *,.inv-w *{transition:color .35s ease,fill .35s ease!important}
.inv-p:hover{background-color:#fff!important;box-shadow:inset 0 0 0 1px #6d28d9!important}
.inv-p:hover,.inv-p:hover .framer-text,.inv-p:hover span,.inv-p:hover p{color:#6d28d9!important}
.inv-p:hover svg,.inv-p:hover svg *{fill:#6d28d9!important}
.inv-p:hover .ib-p{background-color:#6d28d9!important}
.inv-p:hover .ib-p,.inv-p:hover .ib-p *{color:#fff!important}
.inv-p:hover .ib-p svg,.inv-p:hover .ib-p svg *{fill:#fff!important;stroke:#fff!important;color:#fff!important}
.inv-w:hover{background-color:#6d28d9!important;box-shadow:inset 0 0 0 1px #6d28d9!important}
.inv-w:hover,.inv-w:hover .framer-text,.inv-w:hover span,.inv-w:hover p{color:#fff!important}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const PURPLE = /^rgb\(109, 40, 217\)$/, WHITE = /^rgb\((255, 255, 255|247, 247, 249|250, 250, 252)\)$/;
  document.querySelectorAll('a,button,[data-framer-name$=" Filter"]').forEach((e) => {
    const r = e.getBoundingClientRect(); if (!r.width && !e.offsetWidth) return;
    if (e.closest('[data-framer-name="Navigation"]') && !e.matches('[data-framer-name="Contact CTA"]')) return;
    const bg = getComputedStyle(e).backgroundColor;
    if (PURPLE.test(bg) && !e.matches('[data-framer-name="Variant"]') && (e.textContent.trim() || e.matches('[data-framer-name="Open button"]'))) e.classList.add('inv-p');
    else if (PURPLE.test(bg)) e.classList.add('inv-p');
    if (e.classList.contains('inv-p')) e.querySelectorAll('[data-framer-name="Icon box"]').forEach((ib) => { if (!WHITE.test(getComputedStyle(ib).backgroundColor)) ib.classList.add('ib-p'); });
    else if (WHITE.test(bg) && e.textContent.trim() && r.width < 420 && r.height < 80) e.classList.add('inv-w');
  });
})();

// Forms -> Web3Forms (email: fazlehrabbirobin@gmail.com). Access key public hoy.
(() => {
  const KEY = '069d08eb-bb83-4552-9eb1-b17edc7a34be';
  const note = (form, msg, ok) => {
    let n = form.querySelector('.f-note');
    if (!n) { n = document.createElement('div'); n.className = 'f-note'; n.style.cssText = 'margin-top:12px;font:500 14px Inter,sans-serif'; form.appendChild(n); }
    n.textContent = msg; n.style.color = ok ? '#16a34a' : '#dc2626';
  };
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest && e.target.closest('form[data-framer-form]');
    if (!form) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const btn = form.querySelector('button[type="submit"],button');
    const label = btn && !btn.hasAttribute('data-nolabel') ? btn.querySelector('span') : null;
    const orig = label ? label.textContent : '';
    const fields = {};
    let trap = false;
    form.querySelectorAll('input,select,textarea').forEach((el) => {
      if (!el.name) return;
      const hidden = el.tabIndex === -1 || el.getAttribute('aria-hidden') === 'true';
      if (hidden) { if (el.value) trap = true; return; }
      fields[el.name] = el.value;
    });
    if (trap) { note(form, 'Thank you!', true); return; }
    const kind = form.getAttribute('data-framer-name') || 'Form';
    const payload = { access_key: KEY, from_name: 'Robin Portfolio', subject: 'New inquiry (' + kind + ')' + (fields.Subject ? ': ' + fields.Subject : ''), ...fields };
    if (payload.Subject) { payload['Service Needed'] = payload.Subject; delete payload.Subject; }
    if (fields.Email) payload.replyto = fields.Email;
    if (btn) btn.disabled = true; if (label) label.textContent = 'Sending...';
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json();
      if (!j.success) throw new Error(j.message || 'failed');
      form.reset(); note(form, 'Thank you! Your message has been sent. I will reply within 24 hours.', true);
    } catch (err) { note(form, 'Sorry, could not send. Please email fazlehrabbirobin@gmail.com', false); }
    if (btn) btn.disabled = false; if (label) label.textContent = orig;
  }, true);
})();

// Footer wordmark "ROBIN": poora width, ink-fit
(() => {
  const marks = [...document.querySelectorAll('.rf-mark')];
  if (!marks.length) return;
  const fit = () => marks.forEach((box) => {
    const sp = box.querySelector('span'); const target = box.clientWidth; if (!target) return;
    const cv = document.createElement('canvas').getContext('2d');
    cv.font = '700 100px "Inter Display", Inter, sans-serif'; cv.letterSpacing = '-6px';
    const m = cv.measureText('ROBIN'); const ink = m.actualBoundingBoxRight + m.actualBoundingBoxLeft; if (!ink) return;
    const fs = 100 * target / ink;
    sp.style.fontSize = fs + 'px'; sp.style.marginLeft = (m.actualBoundingBoxLeft * fs / 100) + 'px';
    box.style.height = Math.round(fs * 0.62) + 'px';
  });
  const run = () => requestAnimationFrame(fit);
  window.addEventListener('resize', run); window.addEventListener('load', run);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  run();
})();
