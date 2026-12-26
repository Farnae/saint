/* Interactions du site : menu, panier, galerie. Tout passe par délégation sur document. */
{
const S = window.SAINT, T = S.t, $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = c => new Intl.NumberFormat(S.lang, {style: 'currency', currency: S.cur, minimumFractionDigits: c % 100 ? 2 : 0}).format(c / 100);
const api = (url, body) => fetch(url, body && {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
  .then(r => r.ok ? r.json() : Promise.reject(r));
const say = m => window.saintToast && window.saintToast(m, 'info');

/* En-tête transparent sur la bannière */
const head = () => $('#hdr')?.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', head, {passive: true}); head();

/* Panier */
function draw(cart) {
  document.querySelectorAll('[data-count]').forEach(e => e.textContent = cart.item_count);
  $('.bag-body').innerHTML = !cart.item_count
    ? `<p>${esc(T.empty)}</p><p><a class="link" href="${S.root}/collections/all">${esc(T.view)}</a></p>`
    : cart.items.map(i => `<div class="line" data-key="${esc(i.key)}" data-qty="${i.quantity}">
        <img src="${esc(S.thumbs[i.handle] || i.image)}" alt="" width="96" height="120">
        <div><a href="${esc(i.url)}">${esc(i.product_title)}</a>${i.variant_title ? `<p>${esc(i.variant_title)}</p>` : ''}
          <div class="qty"><button type="button" data-step="-1" aria-label="${esc(T.less)}">−</button><span>${i.quantity}</span><button type="button" data-step="1" aria-label="${esc(T.more)}">+</button></div>
          <button type="button" class="link small" data-step="0">${esc(T.remove)}</button></div>
        <p>${money(i.final_line_price)}</p></div>`).join('')
      + `<div class="sum"><p class="total"><span>${esc(T.total)}</span><span>${money(cart.total_price)}</span></p>
        <p class="note">${esc(T.ship)}</p><a class="btn" href="/checkout">${esc(T.checkout)}</a></div>`;
  return cart;
}
const load = () => api('/cart.js').then(draw);
const open = d => { if (!d.open) d.showModal(); document.documentElement.style.overflow = 'hidden'; $('[aria-controls="' + d.id + '"]')?.setAttribute('aria-expanded', 'true'); };
document.addEventListener('close', e => { document.documentElement.style.overflow = ''; $('[aria-controls="' + e.target.id + '"]')?.setAttribute('aria-expanded', 'false'); }, true);

document.addEventListener('click', async e => {
  const o = e.target.closest('[data-open]');
  if (o) { e.preventDefault(); if (o.dataset.open === 'bag') load().catch(() => location.href = '/cart'); return open($('#' + o.dataset.open)); }
  if (e.target.closest('[data-close]') || e.target.matches('dialog')) return e.target.closest('dialog').close();
  const step = e.target.closest('[data-step]');
  if (!step) return;
  const line = step.closest('.line'), d = +step.dataset.step;
  if (line.dataset.busy) return;
  line.dataset.busy = 1;
  try {
    const cart = await api('/cart.js');
    if (d > 0 && cart.item_count >= S.max) return say(T.max);
    draw(await api('/cart/change.js', {id: line.dataset.key, quantity: d ? +line.dataset.qty + d : 0}));
    if (!line.closest('dialog') && line.isConnected) location.reload();
  } catch { say(T.error); } finally { delete line.dataset.busy; }
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('.buy-form');
  if (!f) return;
  e.preventDefault();
  const b = $('button[type=submit]', f);
  b.disabled = true;
  try {
    const cart = await api('/cart.js');
    if (cart.item_count >= S.max) say(T.max);
    else await api('/cart/add.js', {items: [{id: +new FormData(f).get('id'), quantity: 1}]});
    await load(); open($('#bag'));
  } catch { say(T.error); } finally { b.disabled = false; }
});

/* Points sous les photos (mobile) */
function gallery() {
  const g = $('.gal'), d = $('.dots');
  if (!g) return;
  d.innerHTML = [...g.children].map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('');
  g.addEventListener('scroll', () => { const n = Math.round(g.scrollLeft / g.clientWidth); [...d.children].forEach((x, i) => x.classList.toggle('on', i === n)); }, {passive: true});
}
gallery();

/* Barre d'achat mobile de l'accueil : visible entre la bannière et le pied de page */
const bar = () => {
  const s = $('.stick'), b = $('.banner');
  if (!s || !b) return;
  s.hidden = b.getBoundingClientRect().bottom > 0 || $('footer').getBoundingClientRect().top < innerHeight;
};
addEventListener('scroll', bar, {passive: true}); bar();

/* Contact : objet prérempli depuis « Demander un retour » */
const sub = $('#ContactFormSubject'), pre = new URLSearchParams(location.search).get('objet');
if (sub && pre) sub.value = pre.slice(0, 80);
}
