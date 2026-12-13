// Framer er JS-er bodole amader nijer choto JS: scroll reveal, mobile menu etc.
(() => {
  const hidden = (e) => {
    const s = e.getAttribute('style') || '';
    return /opacity:\s*0(\.001)?(;|$)/.test(s);
  };
  const els = [...document.querySelectorAll('[style*="opacity:0"],[style*="opacity: 0"]')].filter(hidden);
  els.forEach((e) => {
    e.__orig = { t: e.style.transform, f: e.style.filter };
    e.style.transition = 'opacity 1.7s cubic-bezier(.22,.61,.36,1), transform 1.7s cubic-bezier(.22,.61,.36,1), filter 1.7s ease';
  });
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach((e) => { e.style.transition = 'none'; e.style.opacity = '1'; e.style.transform = 'none'; e.style.filter = 'none'; }); return; }
  const show = (e) => { e.__shown = true; e.style.transitionDelay = (e.__delay || 0) + 'ms'; e.style.opacity = '1'; e.style.transform = 'none'; e.style.filter = 'none'; };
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
    const vh = window.innerHeight; let k = 0;
    for (const e of els) {
      if (e.__shown) continue;
      const r = e.getBoundingClientRect();
      if (!r.width) continue;
      if (!idx.has(e)) idx.set(e, rowIndex(e));
      const i = idx.get(e);
      if (r.bottom < 0 || r.top < vh * (0.9 - 0.2 * i)) { e.__delay = k++ * 260; show(e); }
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
    const payload = { access_key: KEY, from_name: 'Robin Portfolio', subject: 'New inquiry (' + kind + ')', ...fields };
    if (payload['Project Type']) { payload.subject = 'New inquiry (' + kind + '): ' + payload['Project Type']; }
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

// ===== Rozen-style interactions =====
(() => {
  const vh = () => window.innerHeight;
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const textNodes = (root, re) => { const out = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode; if (re.test(n.nodeValue.trim()) && !n.parentElement.closest('script,style,noscript')) out.push(n); } return out; };
  const colByText = (re) => [...document.querySelectorAll('[data-framer-name="Column"]')].find((c) => re.test(c.textContent));

  // 1) Marquee (ticker) -- infinite scroll
  document.querySelectorAll('ul').forEach((ul) => {
    const items = [...ul.children].filter((l) => l.classList.contains('ticker-item'));
    if (items.length < 2 || ul.__tick) return; ul.__tick = 1;
    const gap = parseFloat(getComputedStyle(ul).columnGap || getComputedStyle(ul).gap) || 0;
    for (let k = 0; k < 2; k++) items.forEach((l) => { const c = l.cloneNode(true); c.setAttribute('aria-hidden', 'true'); ul.appendChild(c); });
    ul.style.width = 'max-content'; ul.style.maxWidth = 'none';
    const start = () => { const period = (ul.scrollWidth + gap) / 3; if (!period) return; ul.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-' + period + 'px)' }], { duration: period * 22, iterations: Infinity, easing: 'linear' }); };
    requestAnimationFrame(start);
  });

  // 2) Stats count-up
  const stats = colByText(/Years Experience/);
  if (stats) {
    const nodes = textNodes(stats, /^\d+[+%]?$/);
    nodes.forEach((n) => { const m = n.nodeValue.trim().match(/^(\d+)([+%]?)$/); n.__t = +m[1]; n.__s = m[2]; n.nodeValue = '0' + m[2]; });
    const run = () => nodes.forEach((n) => { const t0 = performance.now(), dur = 1700; const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); n.nodeValue = Math.round(n.__t * e) + n.__s; if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
    const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); run(); } }, { threshold: 0.35 });
    io.observe(stats);
  }

  // 3) Intro paragraph: word by word gray -> dark on scroll
  const intro = colByText(/\(Intro\)/);
  if (intro) {
    const p = [...intro.querySelectorAll('p.framer-text')].filter((x) => x.textContent.trim().length > 60 && visible(x))[0];
    if (p) {
      const words = [];
      const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); const tn = []; while (w.nextNode()) if (w.currentNode.nodeValue.trim()) tn.push(w.currentNode);
      tn.forEach((n) => { const frag = document.createDocumentFragment(); n.nodeValue.split(/(\s+)/).forEach((tok) => { if (!tok) return; if (/^\s+$/.test(tok)) frag.appendChild(document.createTextNode(tok)); else { const s = document.createElement('span'); s.textContent = tok; s.style.cssText = 'transition:opacity .35s ease;opacity:.22'; words.push(s); frag.appendChild(s); } }); n.parentNode.replaceChild(frag, n); });
      const upd = () => { const r = p.getBoundingClientRect(); const a = vh() * 0.85, b = vh() * 0.35; const prog = Math.max(0, Math.min(1, (a - r.top) / (a - b + r.height * 0.6))); const k = prog * words.length; words.forEach((s, i) => { s.style.opacity = i < k ? '1' : '.22'; }); };
      window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
    }
  }

  // 4) Works: card stacking (sticky)
  const wl = document.querySelector('[data-framer-name="Works list"]');
  if (wl) {
    const cards = [...wl.querySelectorAll('[data-framer-name^="Work "]')].filter((c) => visible(c));
    cards.forEach((c, i) => { c.style.position = 'sticky'; c.style.top = '70px'; c.style.zIndex = String(i + 1); });
  }

  // 5) FAQ accordion
  const qs = [...document.querySelectorAll('[data-framer-name^="Question "]')];
  if (qs.length) {
    qs.forEach((q, i) => {
      const row = q.querySelector('[data-framer-name="Title row"]'); if (!row) return;
      const ans = [...q.children].find((c) => c !== row); if (!ans) return;
      const ico = document.createElement('span'); ico.className = 'faq-ico'; ico.style.cssText = 'margin-left:auto;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;background:#6d28d9;color:#fff;font:400 22px/1 Inter,sans-serif;flex:none;transition:background .3s'; row.style.cursor = 'pointer'; row.appendChild(ico);
      ans.style.overflow = 'hidden'; ans.style.transition = 'max-height .5s ease, opacity .4s ease';
      const set = (open) => { q.__open = open; ans.style.maxHeight = open ? ans.scrollHeight + 'px' : '0px'; ans.style.opacity = open ? '1' : '0'; ico.textContent = open ? '–' : '+'; };
      set(i === 0); row.addEventListener('click', () => { qs.forEach((o) => o !== q && o.__set && o.__set(false)); set(!q.__open); }); q.__set = set;
    });
    window.addEventListener('resize', () => qs.forEach((q) => q.__open && q.__set && q.__set(true)));
  }

  // 6) Headings: word by word reveal (hero on load, others on scroll)
  const heads = [...document.querySelectorAll('h1.framer-text,h2.framer-text')].filter(visible);
  heads.forEach((h) => {
    const tn = []; const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.nodeValue.trim()) tn.push(w.currentNode);
    const spans = [];
    tn.forEach((n) => { const frag = document.createDocumentFragment(); n.nodeValue.split(/(\s+)/).forEach((tok) => { if (!tok) return; if (/^\s+$/.test(tok)) frag.appendChild(document.createTextNode(tok)); else { const s = document.createElement('span'); s.textContent = tok; s.style.cssText = 'display:inline-block;opacity:0;transform:translateY(55%);transition:opacity 1.3s cubic-bezier(.22,.61,.36,1),transform 1.3s cubic-bezier(.22,.61,.36,1)'; spans.push(s); frag.appendChild(s); } }); n.parentNode.replaceChild(frag, n); });
    const go = () => spans.forEach((s, i) => { s.style.transitionDelay = i * 160 + 'ms'; s.style.opacity = '1'; s.style.transform = 'none'; });
    const r = h.getBoundingClientRect();
    if (r.top < vh()) setTimeout(go, 250); else { const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '0px 0px -12% 0px' }); io.observe(h); }
  });
})();

// CTA / nav link: letter-by-letter roll on hover
(() => {
  const css = 'html{scroll-behavior:smooth}.rl{display:inline-flex;overflow:hidden;height:1.4em;line-height:1.4em;vertical-align:top}.rl>b{position:relative;display:inline-block;font:inherit;white-space:pre;transition:transform .5s cubic-bezier(.7,0,.2,1);transition-delay:calc(var(--i)*16ms)}.rl>b::after{content:attr(data-c);position:absolute;left:0;top:100%}.rl-h:hover .rl>b{transform:translateY(-100%)}';
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const targets = [...document.querySelectorAll('a.inv-p,a.inv-w,[data-framer-name="Contact CTA"],[data-framer-name="Links"] a,[data-framer-name="Navigation"] a')];
  targets.forEach((a) => {
    if (a.__rl || a.matches('[data-framer-name="Logo"]')) return;
    const ps = [...a.querySelectorAll('p.framer-text,span.framer-text')].filter((x) => x.children.length === 0 && x.textContent.trim() && x.getBoundingClientRect().width > 0);
    const lab = ps[ps.length - 1]; if (!lab) return;
    a.__rl = 1; const txt = lab.textContent; lab.textContent = '';
    const wrap = document.createElement('span'); wrap.className = 'rl'; wrap.setAttribute('aria-label', txt);
    [...txt].forEach((ch, i) => { const b = document.createElement('b'); b.textContent = ch; b.setAttribute('data-c', ch); b.style.setProperty('--i', i); b.setAttribute('aria-hidden', 'true'); wrap.appendChild(b); });
    lab.appendChild(wrap); a.classList.add('rl-h');
  });
})();
