/* Store links for the buttons on the page.
   Paste each store's URL between the quotes. A button with an empty url
   shows "SOON" and is not clickable; with a url it opens the store page. */
const STORES = [
  { id: 'steam',  name: 'Steam',            verb: 'Wishlist on', for: 'PC · Mac',      url: '' },
  { id: 'apple',  name: 'App Store',        verb: 'Download on the', for: 'iPhone · iPad', url: '' },
  { id: 'google', name: 'Google Play',      verb: 'Get it on',   for: 'Android',       url: '' },
  { id: 'epic',   name: 'Epic Games Store', verb: 'Get it on',   for: 'PC · Mac',      url: '' },
  { id: 'itch',   name: 'itch.io',          verb: 'Play on',     for: 'PC · Mac',      url: '' },
];

(() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safe = (u) => /^https:\/\//.test(u || '');
  const html = STORES.map((s) => {
    const inner = `<span class="st-verb">${esc(s.verb)}</span><b>${esc(s.name)}</b><small>${esc(s.for)}</small>`;
    return safe(s.url)
      ? `<a class="store live st-${esc(s.id)}" href="${esc(s.url)}" target="_blank" rel="noopener">${inner}<i class="st-go" aria-hidden="true">▶</i></a>`
      : `<span class="store st-${esc(s.id)}" aria-disabled="true">${inner}<i class="st-soon">SOON</i></span>`;
  }).join('');
  document.querySelectorAll('[data-stores]').forEach((el) => (el.innerHTML = html));
})();
