// Walio Admin Panel. Saves go to the GitHub repository; the website reads the same files.
const API = 'https://api.github.com/repos/tojilunariz/waliocloths/contents/';
const BRANCH = '3d-website';
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const CATEGORIES = ['Anime', 'Screen', 'Sport', 'Cinema', 'Rides', 'Statement'];
const PREVIEW = !!window.__DATA__;   // the downloadable copy: look around, no saving
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const ICONS = {
  Dashboard: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
  Products: 'M8 3 3 7l2.5 3.5L7 10v11h10V10l1.500.5L21 7l-5-4c-1 2.700-7 2.700-8 0z',
  Offers: 'M3 11V3h8l10 10-8 8zM7.500 7.500h.01',
  'Website updates': 'M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  'Prices and shipping': 'M7 4h11M7 9h11M7 4c8 0 8 10 0 10l8 7',
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', ICONS[name]); svg.append(path);
  return svg;
}

let token = '', settings, products, page = 'Dashboard', search = '';
const sha = {}, uploads = new Map(), dirty = new Set();
const say = (t) => ($('#msg').textContent = t);
const changed = (file) => { dirty.add(file); say('Unsaved changes'); };
addEventListener('beforeunload', (e) => { if (dirty.size) e.preventDefault(); });

/* ---------- GitHub ---------- */
async function gh(path, options = {}) {
  const r = await fetch(API + path, { ...options, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } });
  if (r.ok) return r.json();
  throw new Error(r.status === 401 ? 'That key was not accepted.'
    : r.status === 409 || r.status === 422 ? 'The files changed since you opened this page. Reload and try again.'
    : r.status === 403 || r.status === 404 ? 'This key cannot write to the waliocloths repository.' : `GitHub error ${r.status}.`);
}
async function read(file) {
  const out = await gh(`${file}?ref=${BRANCH}`);
  sha[file] = out.sha;
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(out.content.replace(/\s/g, '')), (c) => c.charCodeAt(0))));
}
const base64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };
const put = (path, content, message, fileSha) => gh(path, { method: 'PUT', body: JSON.stringify({ message, branch: BRANCH, content, ...(fileSha ? { sha: fileSha } : {}) }) });

function problem() {
  if (settings.offers.some((o) => !o.title.trim() || (o.type !== 'freeship' && !(o.value > 0)))) return 'Every offer needs a title and a value.';
  if (settings.offers.some((o) => o.type === 'percent' && o.value > 90)) return 'A percentage discount cannot be more than 90.';
  if (settings.notices.some((n) => !n.text.trim())) return 'An announcement is empty.';
  if (products.some((p) => !p.name.trim() || !p.sizes.length)) return 'Every product needs a name and at least one size.';
  if (!(settings.price.regular > 0 && settings.price.custom > 0)) return 'Prices must be more than zero.';
  if (!/^[\w.-]+@\w+$/.test(settings.upi)) return 'Check the UPI ID.';
  return '';
}
async function save() {
  if (PREVIEW) return say('This is a preview copy. Saving works on the live site.');
  if (!dirty.size) return say('Nothing to save.');
  const wrong = problem();
  if (wrong) return say(wrong);
  $('#action').disabled = true;
  try {
    say('Saving…');
    for (const [path, content] of uploads) { await put(path, content, 'Add product photo'); uploads.delete(path); }
    for (const [file, value] of [['settings.json', settings], ['products.json', products]]) {
      if (!dirty.has(file)) continue;
      const out = await put(file, base64(new TextEncoder().encode(JSON.stringify(value, null, 1) + '\n')), `Update ${file} from admin panel`, sha[file]);
      sha[file] = out.content.sha; dirty.delete(file);
    }
    say('Saved. The website updates in a few minutes.');
  } catch (err) { say(err.message); }
  $('#action').disabled = false;
}

/* ---------- form pieces ---------- */
function input(text, value, set, attrs = {}) {
  const n = el('input', attrs); n.value = value ?? '';
  n.oninput = () => set(attrs.type === 'number' ? (n.value === '' ? null : Number(n.value)) : n.value);
  return el('label', {}, text, n);
}
function select(text, value, options, set) {
  const n = el('select', {}, ...options.map(([v, t]) => new Option(t, v)));
  n.value = value; n.onchange = () => set(n.value);
  return el('label', {}, text, n);
}
function check(text, value, set) {
  const n = el('input', { type: 'checkbox', checked: value });
  n.onchange = () => set(n.checked);
  return el('label', { className: 'check' }, n, text);
}
function button(text, onclick, className = '') { return el('button', { type: 'button', textContent: text, onclick, className }); }
const box = (title, ...kids) => el('section', { className: 'box' }, el('h2', { textContent: title }), ...kids);
const photoSrc = (p) => uploads.has(p.image) ? `data:image/${p.image.split('.').pop()};base64,${uploads.get(p.image)}` : window.__ASSETS__?.[p.image] ?? p.image;

/* ---------- pages ---------- */
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const running = (o) => o.active && (!o.ends || o.ends >= today);

function dashboard() {
  const live = products.filter((p) => !p.hidden);
  const stat = (label, value, note) => el('div', { className: 'box stat' }, label, el('b', { textContent: value }), el('small', { textContent: note }));
  const counts = CATEGORIES.map((c) => [c, live.filter((p) => p.category === c).length]);
  const top = Math.max(1, ...counts.map((c) => c[1]));
  const bars = el('div', { className: 'bars' }, ...counts.map(([name, n]) => {
    const bar = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    bar.style.height = `${Math.round((n / top) * 160)}px`;
    const rect = document.createElementNS(bar.namespaceURI, 'rect');
    rect.setAttribute('width', '100%'); rect.setAttribute('height', '100%'); rect.setAttribute('rx', '5'); bar.append(rect);
    return el('div', {}, el('b', { textContent: n }), bar, el('span', { textContent: name }));
  }));
  const quick = [['Offers', 'Manage Offers', 'Add discounts, coupon codes, sale banners'],
    ['Products', 'Manage Products', 'Add new T-shirts, prices, sizes, images'],
    ['Website updates', 'Website Updates', 'New drops, announcements, shipping notices']];
  return [
    el('div', { className: 'stats' },
      stat('Products live', live.length, `${products.length - live.length} hidden`),
      stat('Active offers', settings.offers.filter(running).length, `${settings.offers.length} in total`),
      stat('Announcements showing', settings.notices.filter(running).length, `${settings.notices.length} in total`),
      stat('T-shirt price', `₹${settings.price.regular}`, `Custom ₹${settings.price.custom}`)),
    el('div', { className: 'two' }, box('Shirts by category', bars),
      el('section', { className: 'box quick' }, el('h2', { textContent: 'Walio Admin Panel' }),
        ...quick.map(([to, title, note]) => el('button', { type: 'button', onclick: () => show(to) }, icon(to), el('span', {}, el('b', { textContent: title }), el('small', { textContent: note })))))),
    el('p', { className: 'muted', textContent: 'Sales and revenue are not shown: orders arrive on WhatsApp and the website does not record them.' }),
  ];
}

function offers() {
  const edit = () => changed('settings.json');
  const rows = settings.offers.map((o, i) => el('div', { className: 'row' },
    input('Title shown to customers', o.title, (v) => { o.title = v; edit(); }, { maxLength: 60 }),
    input('Coupon code (empty = automatic)', o.code, (v) => { o.code = v.toUpperCase().replace(/\s/g, ''); edit(); }, { maxLength: 20 }),
    select('Type', o.type, [['percent', '% off shirts'], ['flat', '₹ off order'], ['freeship', 'Free shipping']], (v) => { o.type = v; edit(); }),
    input('Value', o.value, (v) => { o.value = v ?? 0; edit(); }, { type: 'number', min: 0 }),
    input('Minimum shirts', o.minShirts, (v) => { o.minShirts = v || 1; edit(); }, { type: 'number', min: 1 }),
    input('Last day', o.ends, (v) => { o.ends = v; edit(); }, { type: 'date' }),
    check('Active', o.active, (v) => { o.active = v; edit(); }),
    button('Delete', () => { settings.offers.splice(i, 1); edit(); show(page); }, 'danger')));
  return [box('Discounts and coupons',
    el('p', { className: 'muted', textContent: 'Active offers appear in the sale banner. A customer gets the single best offer; offers do not add up. Coupon codes are not secret.' }),
    button('Add offer', () => { settings.offers.unshift({ title: '', code: '', type: 'percent', value: 10, minShirts: 1, ends: '', active: true }); edit(); show(page); }, 'add'),
    ...rows)];
}

function updates() {
  const edit = () => changed('settings.json');
  return [box('Announcements',
    el('p', { className: 'muted', textContent: 'New drops and shipping notices, shown in a strip at the top of the website.' }),
    button('Add announcement', () => { settings.notices.unshift({ text: '', ends: '', active: true }); edit(); show(page); }, 'add'),
    ...settings.notices.map((n, i) => el('div', { className: 'row' },
      input('Message', n.text, (v) => { n.text = v; edit(); }, { maxLength: 120 }),
      input('Last day', n.ends, (v) => { n.ends = v; edit(); }, { type: 'date' }),
      check('Showing', n.active, (v) => { n.active = v; edit(); }),
      button('Delete', () => { settings.notices.splice(i, 1); edit(); show(page); }, 'danger'))))];
}

// shrink a photo before it is uploaded
async function prepare(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1000 / Math.max(img.width, img.height));
  const canvas = el('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL('image/webp', 0.85);   // some phones fall back to PNG
  return { ext: url.slice(11, url.indexOf(';')), content: url.split(',')[1] };
}

function productsPage() {
  const edit = () => changed('products.json');
  const draft = { name: '', category: 'Anime', price: null, sizes: ['S', 'M', 'L', 'XL'] };
  const file = el('input', { type: 'file', accept: 'image/*' });
  const sizeChecks = (p, after) => el('div', { className: 'checks' }, ...SIZES.map((s) => check(s, p.sizes.includes(s), (on) => {
    p.sizes = SIZES.filter((x) => (x === s ? on : p.sizes.includes(x))); after();
  })));
  async function add() {
    if (!draft.name.trim() || !file.files[0] || !draft.sizes.length) return say('A new shirt needs a name, a photo and a size.');
    try {
      const { ext, content } = await prepare(file.files[0]);
      const id = `${draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'shirt'}-${Date.now().toString(36)}`;
      const image = `assets/shirts/${id}.${ext}`;
      uploads.set(image, content);
      products.unshift({ id, ...draft, name: draft.name.trim(), hidden: false, image });
      edit(); show(page);
    } catch { say('That picture could not be read. Use a JPG or PNG.'); }
  }
  const form = el('div', { className: 'row add' },
    el('label', {}, 'Photo', file),
    input('Name', '', (v) => (draft.name = v)),
    select('Category', draft.category, CATEGORIES.map((c) => [c, c]), (v) => (draft.category = v)),
    input('Price ₹ (empty = standard)', '', (v) => (draft.price = v), { type: 'number', min: 1 }),
    sizeChecks(draft, () => {}),
    button('Add T-shirt', add, 'primary'));
  const list = el('div');
  const draw = () => list.replaceChildren(...products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())).map((p) =>
    el('div', { className: 'row product' },
      el('img', { src: photoSrc(p), alt: '', loading: 'lazy' }),
      input('Name', p.name, (v) => { p.name = v; edit(); }),
      select('Category', p.category, CATEGORIES.map((c) => [c, c]), (v) => { p.category = v; edit(); }),
      input('Price ₹', p.price, (v) => { p.price = v; edit(); }, { type: 'number', min: 1, placeholder: settings.price.regular }),
      sizeChecks(p, edit),
      check('Hidden', p.hidden, (v) => { p.hidden = v; edit(); }))));
  const find = el('input', { className: 'search', placeholder: 'Search shirts', ariaLabel: 'Search shirts', value: search });
  find.oninput = () => { search = find.value; draw(); };
  draw();
  return [el('div', { className: 'stack' }, box('Add a new T-shirt', form), box(`All T-shirts (${products.length})`, find, list))];
}

function prices() {
  const edit = () => changed('settings.json');
  const num = (text, obj, key, min = 0) => input(text, obj[key], (v) => { obj[key] = v ?? 0; edit(); }, { type: 'number', min });
  const s = settings.shipping;
  return [el('div', { className: 'stack' },
    box('T-shirt price (₹)', el('div', { className: 'row' }, num('Regular', settings.price, 'regular', 1), num('Customised', settings.price, 'custom', 1))),
    box('Shipping per T-shirt (₹)', el('div', { className: 'row' }, num('Chennai district', s.perShirt, 'chennai'), num('Rest of Tamil Nadu', s.perShirt, 'tamilnadu'), num('Other states', s.perShirt, 'other'))),
    box('Weight slabs (optional)', el('p', { className: 'muted', textContent: 'A slab sets one charge for a parcel up to that weight. Without slabs, the per T-shirt rate is used.' }),
      el('div', { className: 'row' }, num('Weight of one T-shirt (g)', s, 'shirtGrams', 1)),
      ...s.slabs.map((sl, i) => el('div', { className: 'row' }, num('Up to (g)', sl, 'upToGrams'), num('Chennai ₹', sl, 'chennai'), num('Tamil Nadu ₹', sl, 'tamilnadu'), num('Other ₹', sl, 'other'),
        button('Delete', () => { s.slabs.splice(i, 1); edit(); show(page); }, 'danger'))),
      button('Add slab', () => { s.slabs.push({ upToGrams: 500, chennai: s.perShirt.chennai, tamilnadu: s.perShirt.tamilnadu, other: s.perShirt.other }); edit(); show(page); })),
    box('Payment', el('div', { className: 'row' },
      input('UPI ID', settings.upi, (v) => { settings.upi = v.trim(); edit(); }),
      input('Name shown while paying', settings.payee, (v) => { settings.payee = v; edit(); }))))];
}

const PAGES = { Dashboard: dashboard, Products: productsPage, Offers: offers, 'Website updates': updates, 'Prices and shipping': prices };
function show(name) {
  page = name;
  $('#title').textContent = name;
  $('#action').textContent = 'Save changes';
  $('#nav').replaceChildren(...Object.keys(PAGES).map((n) => {
    const b = el('button', { type: 'button', onclick: () => show(n) }, icon(n), n);
    if (n === page) b.setAttribute('aria-current', 'page');
    return b;
  }));
  $('#page').replaceChildren(...PAGES[name]());
}

function start() {
  settings.offers ??= []; settings.notices ??= [];
  $('#gate').hidden = true; $('#app').hidden = false;
  show('Dashboard');
}
let savedUpi = '';
$('#action').onclick = () => {
  if (!PREVIEW && settings.upi !== savedUpi && !confirm(`Customers will now pay to ${settings.upi}. Is this correct?`)) return;
  savedUpi = settings.upi;
  save();
};
$('#logout').onclick = () => location.reload();
$('#login').onsubmit = async (e) => {
  e.preventDefault();
  token = $('#token').value.trim();
  $('#login-msg').textContent = 'Signing in…';
  try {
    settings = await read('settings.json'); products = await read('products.json');
    savedUpi = settings.upi; $('#token').value = ''; $('#login-msg').textContent = '';
    start();
  } catch (err) { token = ''; $('#login-msg').textContent = err.message; }
};
if (PREVIEW) {
  settings = structuredClone(window.__DATA__['settings.json']);
  products = structuredClone(window.__DATA__['products.json']);
  start(); say('Preview copy: saving is off');
}
