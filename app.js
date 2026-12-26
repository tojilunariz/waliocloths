import { SHOP, SIZES, RING, CATEGORIES, PRODUCTS } from './products.js';
import { createStudio, TEES } from './studio.js';
import qrcode from './vendor/qrcode.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const asset = (p) => window.__ASSETS__?.[p] ?? p;
const photo = (id) => asset(`assets/shirts/${id}.webp`);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const wa = (lines) => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;

/* ---------- 3D ring of shirts ---------- */
const ring = $('#ring'), viewport = $('#ring-view');
const step = 360 / RING.length;
const items = RING.map((id) => {
  const p = PRODUCTS.find((x) => x.id === id);
  const b = el('button', { type: 'button', ariaLabel: p.name }, el('img', { src: asset(`assets/cut/${id}.webp`), alt: '', draggable: false }));
  b.onclick = () => { if (moved < 8) open(p); };
  return b;
});
ring.append(...items);
let radius = 0, turn = 0, speed = 0, lastX = null, moved = 0, hover = false;
function layout() {
  const w = items[0].offsetWidth;
  radius = Math.round((w * 1.12) / 2 / Math.tan(Math.PI / RING.length));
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
      el('span', { className: 'shot' }, el('img', { src: photo(p.id), alt: '', loading: 'lazy' })),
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
function sizes() {
  $('#s-sizes').replaceChildren(...SIZES.map((s) => {
    const b = el('button', { type: 'button', textContent: s, ariaPressed: String(s === size) });
    b.onclick = () => { size = s; sizes(); link(); };
    return b;
  }));
}
/* ---------- Google Pay / UPI ---------- */
const pay = $('#pay');
function order() {
  const price = current.price ?? SHOP.price;
  const qty = Math.max(1, Math.floor(Number($('#s-qty').value)) || 1);
  const sub = price * qty;
  const tn = pay.elements.region.value === 'tn';
  const charge = tn ? SHOP.deliveryTamilNadu : SHOP.deliveryElsewhere;
  const delivery = charge == null ? null : sub >= SHOP.freeDeliveryFrom ? 0 : charge;
  return { qty, delivery, total: delivery == null ? null : sub + delivery };
}
// any change to the order hides the old QR, so nobody pays a stale amount
function refreshPay() {
  const ready = SHOP.upi && (current.price ?? SHOP.price) != null;
  pay.hidden = !ready;
  $('#pay-step').hidden = true;
  if (!ready) return;
  const { delivery, total } = order();
  $('#pay-go').hidden = total == null;
  $('#pay-total').textContent = total == null
    ? 'Message us on WhatsApp for the delivery charge to your state, before paying.'
    : `Total ₹${total} (delivery ₹${delivery})`;
}
pay.addEventListener('input', (e) => { if (e.target.name === 'region') refreshPay(); else $('#pay-step').hidden = true; });
pay.addEventListener('submit', (e) => {
  e.preventDefault();
  const { qty, total } = order();
  if (total == null) return;
  const ref = `WC${Date.now().toString(36).toUpperCase()}`;
  const uri = `upi://pay?pa=${encodeURIComponent(SHOP.upi)}&pn=${encodeURIComponent(SHOP.payee)}&am=${total.toFixed(2)}&cu=INR&tn=${ref}`;
  const code = qrcode(0, 'M');
  code.addData(uri); code.make();
  $('#qr').innerHTML = code.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  $('#pay-copy').textContent = `Copy UPI ID: ${SHOP.upi}`;
  const f = pay.elements;
  $('#pay-done').href = wa(['Hi Walio Cloths, I have paid by UPI. Screenshot attached next.', `Order ref: ${ref}`, current.name,
    `Size: ${size}`, `Quantity: ${qty}`, `Amount: ₹${total}`, '', `Name: ${f.namedItem('name').value}`, `Phone: ${f.phone.value}`, `Address: ${f.address.value}`]);
  $('#pay-step').hidden = false;
  $('#pay-step').scrollIntoView({ block: 'nearest' });
});
$('#pay-copy').onclick = () => navigator.clipboard.writeText(SHOP.upi)
  .then(() => ($('#pay-copy').textContent = 'UPI ID copied'))
  .catch(() => ($('#pay-copy').textContent = SHOP.upi));

function link() {
  refreshPay();
  const price = current.price ?? SHOP.price;
  const qty = Math.max(1, Number($('#s-qty').value) || 1);
  $('#s-wa').href = wa(['Hi Walio Cloths, I would like to order:', current.name, `Size: ${size}`, `Quantity: ${qty}`,
    ...(price == null ? ['Please tell me the price.'] : [`Price: ₹${price} each`])]);
}
function open(p) {
  current = p;
  const price = p.price ?? SHOP.price;
  $('#s-img').src = photo(p.id); $('#s-img').alt = p.name;
  $('#s-name').textContent = p.name;
  $('#s-price').textContent = price == null ? 'Price shared on WhatsApp' : `₹${price}`;
  $('#s-qty').value = 1;
  sizes(); link();
  sheet.showModal();
}
$('#s-qty').oninput = link;
$('#s-close').onclick = () => sheet.close();
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

/* ---------- your design, in 3D ---------- */
try {
  const studio = createStudio($('#tee'));
  let colour = 'Black', back = true;
  const controls = () => {
    $('#swatches').replaceChildren(...Object.entries(TEES).map(([name, hex]) => {
      const b = el('button', { type: 'button', ariaLabel: name, title: name, ariaPressed: String(name === colour) });
      b.style.setProperty('--c', hex);
      b.onclick = () => { colour = name; studio.colour(name); controls(); };
      return b;
    }));
    $('#front').ariaPressed = String(!back); $('#back').ariaPressed = String(back);
    $('#custom-wa').href = wa(['Hi Walio Cloths, I want a custom T-shirt.', `Colour: ${colour}`, `Print on the ${back ? 'back' : 'front'}`, 'I will send my design here.']);
  };
  $('#front').onclick = () => { back = false; studio.side(false); controls(); };
  $('#back').onclick = () => { back = true; studio.side(true); controls(); };
  $('#file').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => { studio.image(img); $('#file-msg').textContent = `Showing ${f.name}`; };
    img.onerror = () => ($('#file-msg').textContent = 'That file could not be read. Choose a PNG or JPG.');
    img.src = URL.createObjectURL(f);
  };
  controls();
} catch (err) {
  console.error(err);
  $('#custom').classList.add('no-3d');
  $('#custom-wa').href = wa(['Hi Walio Cloths, I want a custom T-shirt.']);
}
