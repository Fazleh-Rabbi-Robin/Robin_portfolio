// Framer er JS-er bodole amader nijer choto JS: scroll reveal, mobile menu etc.
(() => {
  const hidden = (e) => {
    const s = e.getAttribute('style') || '';
    return /opacity:\s*0(\.001)?(;|$)/.test(s);
  };
  const els = [...document.querySelectorAll('[style*="opacity:0"],[style*="opacity: 0"]')].filter(hidden);
  els.forEach((e) => {
    e.__orig = { t: e.style.transform, f: e.style.filter };
    e.style.transition = 'opacity .8s ease, transform .8s ease, filter .8s ease';
  });
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const e = en.target; io.unobserve(e);
      e.style.opacity = '1'; e.style.transform = 'none'; e.style.filter = 'none';
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
  els.forEach((e) => io.observe(e));
})();

// Live clock (Dhaka) jekhane "09:09 AM" moto text ache
(() => {
  const re = /^\d{1,2}:\d{2}\s?[AP]M$/;
  const nodes = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) if (re.test(w.currentNode.nodeValue.trim())) nodes.push(w.currentNode);
  const tick = () => {
    const t = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit' });
    nodes.forEach((n) => (n.nodeValue = t));
  };
  tick(); setInterval(tick, 30000);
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
