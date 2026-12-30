import { SHOP, SIZES, RING, CATEGORIES } from './products.js';
import { makeShop } from './shop.js';
import { createCheckout } from './checkout.js';
import { createStudio, TEES } from './studio.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const asset = (p) => window.__ASSETS__?.[p] ?? p;
const photo = (p) => asset(p.image);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const wa = (text) => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;
const data = (name) => window.__DATA__?.[name] ?? fetch(name, { cache: 'no-cache' }).then((r) => r.json());
const [settings, pins, catalogue] = await Promise.all([data('settings.json'), data('pins.json'), data('products.json')]);
const shop = makeShop(settings, pins);
const PRODUCTS = catalogue.filter((p) => !p.hidden);
const checkout = createCheckout(shop, wa, asset, PRODUCTS);
const priceOf = (p) => p.price || shop.price.regular;
// sale banners and announcements set on the admin page
const news = [...shop.notices.map((n) => n.text), ...shop.offers.map((o) => (o.code ? `${o.title}. Use code ${o.code}` : o.title))];
$('#news').hidden = !news.length;
$('#news').replaceChildren(...news.map((t) => el('p', { textContent: t })));
document.querySelectorAll('[data-price]').forEach((n) => (n.textContent = `₹${shop.price[n.dataset.price]}`));
document.querySelectorAll('[data-rate]').forEach((n) => (n.textContent = `₹${shop.shipping(n.dataset.rate, 1)}`));

/* ---------- 3D ring of shirts ---------- */
const ring = $('#ring'), viewport = $('#ring-view');
const ringList = RING.map((id) => PRODUCTS.find((x) => x.id === id)).filter(Boolean);
const step = 360 / ringList.length;
const items = ringList.map((p) => {
  const id = p.id;
  const b = el('button', { type: 'button', ariaLabel: p.name }, el('img', { src: asset(`assets/cut/${id}.webp`), alt: '', draggable: false }));
  b.onclick = () => { if (moved < 8) open(p); };
  return b;
});
ring.append(...items);
let radius = 0, turn = 0, speed = 0, lastX = null, moved = 0, hover = false;
function layout() {
  const w = items[0]?.offsetWidth ?? 0;
  radius = Math.round((w * 1.12) / 2 / Math.tan(Math.PI / Math.max(3, ringList.length)));
  items.forEach((b, i) => (b.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`));
}
new ResizeObserver(layout).observe(viewport);
viewport.addEventListener('pointerdown', (e) => { lastX = e.clientX; moved = 0; speed = 0; });
addEventListener('pointermove', (e) => {
  if (lastX === null) return;
  const dx = e.clientX - lastX; lastX = e.clientX;
  moved += Math.abs(dx); speed = dx * 0.12; turn += speed;
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => (lastX = null));
viewport.addEventListener('pointerenter', () => (hover = true));
viewport.addEventListener('pointerleave', () => (hover = false));
ring.addEventListener('focusin', (e) => { const i = items.indexOf(e.target); if (i >= 0 && e.target.matches(':focus-visible')) { turn = -i * step; speed = 0; hover = true; } });
ring.addEventListener('focusout', () => (hover = false));
(function spin() {
  if (lastX === null) { turn += speed; speed *= 0.94; if (!calm && !hover) turn += 0.11; }
  ring.style.transform = `translateZ(${-radius}px) rotateY(${turn}deg)`;
  items.forEach((b, i) => {
    const facing = Math.cos(((i * step + turn) * Math.PI) / 180);
    b.style.opacity = Math.max(0, Math.min(1, (facing - 0.35) * 2)).toFixed(2);
    b.style.pointerEvents = facing > 0.5 ? 'auto' : 'none';
  });
  requestAnimationFrame(spin);
})();

/* ---------- shop ---------- */
const QUOTES = ['Outfit first. Explanation never.', 'Born to stand out, not blend in.', 'Fandom looks good on you.',
  'Plain is a choice. Not yours.', 'Walk in. Let the back do the talking.', 'Your story, in cotton.'];
let category = 'All', shown = 12;
const grid = $('#grid'), more = $('#more');
function tilt(card) {
  if (calm || !matchMedia('(hover: hover)').matches) return;
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
    card.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`);
  });
  card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
}
function draw() {
  const list = PRODUCTS.filter((p) => category === 'All' || p.category === category);
  const cards = list.slice(0, shown).map((p) => {
    const card = el('button', { type: 'button', className: 'card' },
      el('span', { className: 'shot' }, el('img', { src: photo(p), alt: '', loading: 'lazy' })),
      el('span', { className: 'name', textContent: p.name }));
    card.onclick = () => open(p);
    tilt(card);
    return card;
  });
  // a line of attitude between the shirts
  QUOTES.forEach((q, i) => {
    const at = 3 + i * 6;
    if (cards.length > at) cards.splice(at, 0, el('p', { className: `say say${i % 3}`, textContent: q }));
  });
  grid.replaceChildren(...cards);
  more.hidden = list.length <= shown;
  more.textContent = `Show ${list.length - shown} more`;
  $('#filters').replaceChildren(...CATEGORIES.map((c) => {
    const b = el('button', { type: 'button', textContent: c, ariaPressed: String(c === category) });
    b.onclick = () => { category = c; shown = 12; draw(); $('#filters').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
    return b;
  }));
}
more.onclick = () => { shown = 99; draw(); };
draw();

/* ---------- product sheet ---------- */
const sheet = $('#sheet');
let current = null, size = 'M';
const pick = (box, values, on, choose) => box.replaceChildren(...values.map((v) => {
  const b = el('button', { type: 'button', textContent: v, ariaPressed: String(on(v)) });
  b.onclick = () => choose(v);
  return b;
}));
function sizes() { pick($('#s-sizes'), current.sizes, (s) => s === size, (s) => { size = s; sizes(); }); }
function open(p) {
  current = p;
  $('#s-img').src = photo(p); $('#s-img').alt = p.name;
  $('#s-name').textContent = p.name;
  $('#s-qty').value = 1;
  $('#s-price').textContent = `₹${priceOf(p)}`;
  if (!p.sizes.includes(size)) size = p.sizes[0];
  sizes();
  sheet.showModal();
}
function addCurrent() {
  const qty = Math.max(1, Math.floor(Number($('#s-qty').value)) || 1);
  checkout.add({ type: 'regular', id: current.id, title: current.name, lines: [`Size ${size}`], qty, image: current.image });
  sheet.close();
}
$('#s-add').onclick = addCurrent;
$('#s-buy').onclick = () => { addCurrent(); checkout.open(); };
$('#s-close').onclick = () => sheet.close();
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

/* ---------- custom shirts ---------- */
const custom = $('#custom-form');
const c = { colour: 'Black', size: 'M', partner: 'M', images: [], image: null };
const val = (n) => custom.elements.namedItem(n).value.trim();
const on = (n) => custom.elements.namedItem(n).checked;
let studio = null;
try { studio = createStudio($('#tee')); } catch (err) { console.error(err); $('#custom').classList.add('no-3d'); }

function refresh() {
  const couple = val('kind') === 'couple';
  $('#text-row').hidden = !on('o_text');
  $('#graphic-row').hidden = !on('o_graphic');
  $('#partner-row').hidden = !couple;
  $('#partner-text-row').hidden = !(couple && on('o_text'));
  const qty = Math.max(1, Math.floor(Number(val('qty'))) || 1);
  $('#c-total').textContent = `₹${shop.price.custom * qty * (couple ? 2 : 1)} + shipping`;
  $('#swatches').replaceChildren(...Object.entries(TEES).map(([name, hex]) => {
    const b = el('button', { type: 'button', ariaLabel: name, title: name, ariaPressed: String(name === c.colour) });
    b.style.setProperty('--c', hex);
    b.onclick = () => { c.colour = name; refresh(); };
    return b;
  }));
  pick($('#c-size'), SIZES, (s) => s === c.size, (s) => { c.size = s; refresh(); });
  pick($('#c-partner'), SIZES, (s) => s === c.partner, (s) => { c.partner = s; refresh(); });
  studio?.paint({ colour: c.colour, image: c.image, text: on('o_text') ? val('text') : '', sides: { front: on('front'), back: on('back') } });
}
custom.addEventListener('input', (e) => {
  if (e.target.type === 'file') return;
  $('#c-msg').textContent = '';
  if (e.target.name === 'back' || e.target.name === 'front') studio?.view(e.target.name === 'back' ? e.target.checked : !e.target.checked);
  refresh();
});
$('#file').onchange = (e) => {
  c.images = [...e.target.files].slice(0, 6);
  c.image = null;
  $('#file-msg').textContent = c.images.length ? c.images.map((f) => f.name).join(', ') : '';
  if (!c.images.length) return refresh();
  const img = new Image();
  img.onload = () => { c.image = img; refresh(); };
  img.onerror = () => { $('#file-msg').textContent = 'That picture could not be previewed. PNG or JPG works best.'; refresh(); };
  img.src = URL.createObjectURL(c.images[0]);
};
$('#view-front').onclick = () => studio?.view(false);
$('#view-back').onclick = () => studio?.view(true);

custom.addEventListener('submit', (e) => {
  e.preventDefault();
  const couple = val('kind') === 'couple';
  const wants = [on('o_text') && 'Custom name and text', on('o_graphic') && 'Custom graphic design', on('o_own') && 'My own design'].filter(Boolean);
  const sides = [on('front') && 'Front', on('back') && 'Back'].filter(Boolean);
  const problem = !wants.length ? 'Choose at least one kind of customisation.'
    : !sides.length ? 'Choose front, back or both.'
    : on('o_text') && !val('text') ? 'Type the name or text you want printed.'
    : on('o_graphic') && !val('graphic') ? 'Describe the graphic you want.'
    : on('o_own') && !c.images.length ? 'Upload your design first.' : '';
  if (problem) { $('#c-msg').textContent = problem; return; }
  const lines = [`Colour ${c.colour}, size ${c.size}${couple ? `, partner size ${c.partner}` : ''}`, `${wants.join(', ')}. Print on: ${sides.join(' and ')}`];
  if (on('o_text')) lines.push(`Text: ${val('text')}${couple && val('partnerText') ? ` / Partner: ${val('partnerText')}` : ''}`);
  if (on('o_graphic')) lines.push(`Design idea: ${val('graphic')}`);
  // a couple order is two shirts for each quantity
  checkout.add({
    type: 'custom', title: couple ? 'Couple custom tees' : 'Custom tee',
    lines: couple ? [lines.join('. '), 'Partner shirt'] : [lines.join('. ')],
    qty: Math.max(1, Math.floor(Number(val('qty'))) || 1), files: c.images, fileNames: c.images.map((f) => f.name),
  });
  $('#c-msg').textContent = '';
  checkout.open();
});
document.fonts.load('68px Anton').finally(refresh);

/* ---------- opening ---------- */
const intro = $('#intro');
const seen = calm || document.documentElement.classList.contains('seen');
intro.onclick = () => intro.remove();
setTimeout(() => intro.remove(), seen ? 0 : 2700);
if (!calm) setTimeout(() => (speed = 9), seen ? 100 : 1500);   // the ring whirls into place

// in an embedded preview, a "#section" link would reload the frame, so scroll instead
if (location.protocol === 'about:') document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  const to = a && document.getElementById(a.getAttribute('href').slice(1));
  if (to) { e.preventDefault(); to.scrollIntoView(); }
});
