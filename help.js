// Manual and Donate: two small keys in the free place next to the effects. The manual opens inside Drizzle, page by page, and works offline. GPL-3.0-only.
{
  const $ = (s) => document.querySelector(s), make = (t, p, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  const PAGES = 9, GIVE = 'https://ko-fi.com/dafonk', PDF = { fr: 'Drizzle-Manuel.pdf', en: 'Drizzle-Manual.pdf' };
  let lang = /^fr/i.test(navigator.language) ? 'fr' : 'en'; try { lang = localStorage.getItem('manual') || lang; } catch (e) {}
  const ico = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
  const book = () => ico('<path d="M10 5.2C8 3.6 5.3 3.2 2.5 3.4v11.8c2.8-.2 5.5.2 7.5 1.8 2-1.6 4.7-2 7.5-1.8V3.4C14.7 3.2 12 3.600 10 5.200Zm0 0V17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>');
  const heart = () => make('img', { src: 'donate.svg', alt: '' }); // the DAFONK Donate icon, the same file in every project
  const box = make('div', { id: 'man', hidden: true }), list = make('div', { className: 'pages', tabIndex: 0 });
  const tab = (l, t) => make('button', { textContent: t, onclick: () => { lang = l; try { localStorage.setItem('manual', l); } catch (e) {} fill(); } });
  const fr = tab('fr', 'Français'), en = tab('en', 'English');
  function fill() { fr.setAttribute('aria-pressed', lang === 'fr'); en.setAttribute('aria-pressed', lang === 'en'); list.replaceChildren(...Array.from({ length: PAGES }, (_, i) => make('img', { src: `manual/${lang}-${i + 1}.webp`, width: 1240, height: 1754, loading: i > 1 ? 'lazy' : 'eager', alt: (lang === 'fr' ? 'Manuel, page ' : 'Manual, page ') + (i + 1) }))); list.scrollTop = 0; }
  const close = () => { box.hidden = true; list.replaceChildren(); $('#manual').focus(); };
  // on a phone or tablet the file goes through the share sheet; a tab opened from the home screen would have no way back
  async function pdf() {
    const url = 'manual/' + PDF[lang];
    if ('ontouchstart' in window && navigator.canShare) { try { const f = new File([await (await fetch(url)).blob()], PDF[lang], { type: 'application/pdf' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e.name === 'AbortError') return; } }
    window.open(new URL(url, location.href).href, '_blank');
  }
  box.append(make('div', { className: 'bar' }, make('h2', { textContent: 'Manual' }), fr, en, make('span', { className: 'grow' }), make('button', { textContent: 'Open the PDF', onclick: pdf }), make('button', { textContent: 'Close', id: 'manx', onclick: close })), list);
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Manual'); document.body.append(box);
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); e.stopPropagation(); });
  $('#fx').append(make('div', { id: 'more' }, make('button', { id: 'manual', onclick: () => { box.hidden = false; fill(); $('#manx').focus(); } }, book(), 'Manual'), make('button', { id: 'donate', title: 'ko-fi.com/dafonk', onclick: () => window.open(GIVE, '_blank', 'noopener') }, heart(), 'Donate')));
}
