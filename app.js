import * as THREE from './vendor/three.module.js';
import { createTee } from './tee.js';
import { artFor } from './prints.js';
import { SHOP, COLOURS, SIZES, PRODUCTS } from './products.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { product: PRODUCTS[0], colour: PRODUCTS[0].colour, size: 'M' };
const priceText = (p) => (p.price == null ? 'Price on WhatsApp' : `₹${p.price}`);

/* ---------- 3D stage ---------- */
let stage = null;
try {
  const canvas = $('#tee');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xfff8ea, 0x2a4535, 1.45));
  const key = new THREE.DirectionalLight(0xfff1d6, 1.7); key.position.set(-3, 3, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc9a24b, 2.0); rim.position.set(4, 1, -3); scene.add(rim);
  const tee = createTee();
  scene.add(tee.group);

  let target = -0.35, angle = calm ? -0.35 : -1.6, tilt = 0, touched = false, drag = null;
  const fit = (w, h) => {
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(15));
    camera.position.set(0, 0, Math.max(2.55 / half, 2.6 / (half * camera.aspect)));
    camera.updateProjectionMatrix();
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false); fit(w, h);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; touched = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    target += (e.clientX - drag.x) * 0.011;
    tilt = THREE.MathUtils.clamp(tilt + (e.clientY - drag.y) * 0.004, -0.3, 0.3);
    drag = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', () => (drag = null));
  canvas.addEventListener('pointercancel', () => (drag = null));
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { target += e.key === 'ArrowLeft' ? -0.4 : 0.4; touched = true; e.preventDefault(); }
  });

  const draw = (t) => {
    const sway = !touched && !calm ? Math.sin(t / 1800) * 0.28 : 0;
    angle += (target + sway - angle) * (calm ? 1 : 0.075);
    tee.group.rotation.set(tilt, angle, 0);
    tee.group.position.y = calm ? 0 : Math.sin(t / 1400) * 0.035;
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(draw);

  stage = {
    async show(product, colour) {
      const art = await artFor(product.print);
      tee.group.scale.x = product.oversized ? 1.09 : 1;
      tee.paint(COLOURS[colour], art);
    },
    face(back) { touched = true; target = Math.round(target / (Math.PI * 2)) * Math.PI * 2 + (back ? Math.PI : 0); tilt = 0; },
    // still picture of each product for the collection cards
    async photos() {
      const out = {};
      const saved = tee.group.rotation.clone();
      for (const p of PRODUCTS) {
        await this.show(p, p.colour);
        renderer.setPixelRatio(1); renderer.setSize(560, 600, false); fit(560, 600);
        tee.group.rotation.set(0, -0.18, 0); tee.group.position.y = 0;
        renderer.render(scene, camera);
        out[p.id] = canvas.toDataURL('image/png');
        resize();
      }
      tee.group.rotation.copy(saved);
      return out;
    },
  };
} catch (err) {
  console.error(err);
  document.body.classList.add('no-3d');
}

/* ---------- controls ---------- */
function choice(box, values, current, render, pick) {
  box.replaceChildren(...values.map((v) => {
    const b = document.createElement('button');
    b.type = 'button'; render(b, v);
    b.setAttribute('aria-pressed', String(v === current));
    b.onclick = () => pick(v);
    return b;
  }));
}

function sync() {
  const { product, colour, size } = state;
  choice($('#swatches'), Object.keys(COLOURS), colour, (b, v) => { b.style.setProperty('--c', COLOURS[v]); b.title = v; b.setAttribute('aria-label', v); },
    (v) => { state.colour = v; sync(); });
  choice($('#sizes'), SIZES, size, (b, v) => (b.textContent = v), (v) => { state.size = v; sync(); });
  $('#stage-name').textContent = product.name;
  $('#stage-meta').textContent = `${colour} · ${priceText(product)}`;
  $('#stage-sample').hidden = !product.sample;
  $('#f-design').value = product.id;
  $('#f-colour').value = colour;
  $('#f-size').value = size;
  stage?.show(product, colour);
}

function select(p) { state.product = p; state.colour = p.colour; stage?.face(false); sync(); }

$('#front').onclick = () => stage?.face(false);
$('#back').onclick = () => stage?.face(true);

/* ---------- order form ---------- */
const fill = (el, pairs) => el.replaceChildren(...pairs.map(([v, t]) => new Option(t, v)));
fill($('#f-design'), PRODUCTS.map((p) => [p.id, p.name]));
fill($('#f-colour'), Object.keys(COLOURS).map((c) => [c, c]));
fill($('#f-size'), SIZES.map((s) => [s, s]));
$('#f-design').onchange = (e) => select(PRODUCTS.find((p) => p.id === e.target.value));
$('#f-colour').onchange = (e) => { state.colour = e.target.value; sync(); };
$('#f-size').onchange = (e) => { state.size = e.target.value; sync(); };

$('#order-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const p = state.product, qty = Math.max(1, Number(f.get('qty')) || 1);
  const lines = [
    'Hi Walio Cloths, I would like to order:',
    `${p.name}${p.sample ? ' (sample design on website)' : ''}`,
    `Colour: ${state.colour}`, `Size: ${state.size}`, `Quantity: ${qty}`,
  ];
  if (p.price != null) {
    const sub = p.price * qty, ship = sub >= SHOP.freeDeliveryFrom ? 0 : SHOP.deliveryCharge;
    lines.push(`Total: ₹${sub + ship} (delivery ₹${ship})`);
  }
  lines.push('', `Name: ${f.get('name')}`, `Address: ${f.get('address')}`);
  location.href = `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
});

/* ---------- collection ---------- */
const cards = PRODUCTS.map((p) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'card';
  b.innerHTML = '<span class="shot"><img alt=""></span><span class="name"></span><span class="meta"></span>';
  b.querySelector('.name').textContent = p.name;
  b.querySelector('.meta').textContent = `${p.category}. ${priceText(p)}${p.sample ? '. Sample' : ''}`;
  b.onclick = () => { select(p); $('#top').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };
  return b;
});
$('#cards').replaceChildren(...cards);

$('#insta').href = SHOP.instagram;
(async () => {
  if (stage) {
    const shots = await stage.photos();
    cards.forEach((c, i) => (c.querySelector('img').src = shots[PRODUCTS[i].id]));
  }
  sync();
})();
