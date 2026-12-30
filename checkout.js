// The checkout page: bag, delivery details, UPI payment, send order.
import qrcode from './vendor/qrcode.js';
import { ZONES } from './shop.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
const KEY = 'walio-bag';
const FIELDS = ['name', 'phone', 'email', 'address', 'landmark', 'city', 'district', 'state', 'pincode', 'coupon'];
const STATES = ['Tamil Nadu', 'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh',
  'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

export function createCheckout(shop, wa, asset, products) {
  const dialog = $('#bag'), form = $('#checkout');
  let items = [], ref = '', refKey = '', paying = false;
  const field = (name) => form.elements.namedItem(name);
  const value = (name) => field(name).value.trim();

  const product = (it) => products.find((x) => x.id === it.id && !x.hidden);
  const unit = (it) => (it.type === 'regular' && product(it)?.price) || shop.price[it.type];
  const shirts = () => items.reduce((n, it) => n + it.qty * it.lines.length, 0);
  const goods = () => items.reduce((n, it) => n + unit(it) * it.qty * it.lines.length, 0);
  field('state').replaceChildren(new Option('Choose your state', ''), ...STATES.map((s) => new Option(s, s)));

  function totals() {
    const z = shop.zone(value('pincode'));
    const d = shop.deal(goods(), shirts(), value('coupon'));
    const ship = d.freeShipping && z ? 0 : shop.shipping(z, shirts());
    return { z, d, ship, goods: goods(), total: ship == null ? null : goods() - d.off + ship };
  }

  // remember everything, because phones often reload the page after a payment app
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        items: items.map(({ files, ...it }) => it),
        form: Object.fromEntries(FIELDS.map((n) => [n, field(n).value])),
        utr: field('utr').value, ref, refKey, paying,
      }));
    } catch { /* private mode: the bag just isn't remembered */ }
  }

  /* ---- checking the details ---- */
  const phone = () => value('phone').replace(/[\s-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '');
  const rules = {
    name: () => value('name').length >= 2 || 'Enter your full name.',
    phone: () => /^[6-9]\d{9}$/.test(phone()) || 'Enter a 10-digit mobile number.',
    email: () => !value('email') || /^\S+@\S+\.\S+$/.test(value('email')) || 'Check the email address, or leave it empty.',
    address: () => value('address').length >= 8 || 'Enter your house number and street.',
    city: () => value('city').length >= 2 || 'Enter your town or city.',
    district: () => value('district').length >= 2 || 'Enter your district.',
    pincode: () => !!shop.zone(value('pincode')) || 'Enter a valid 6-digit pincode. If it is correct, message us on WhatsApp.',
    state: () => {
      const z = shop.zone(value('pincode')), s = value('state');
      if (!s) return 'Choose your state.';
      return !z || (z === 'other') !== (s === 'Tamil Nadu') || 'The state does not match your pincode.';
    },
  };
  function check(name) {
    const result = rules[name]();
    $(`#err-${name}`).textContent = result === true ? '' : result;
    field(name).setAttribute('aria-invalid', String(result !== true));
    return result === true;
  }

  function hidePayment() { paying = false; $('#pay-step').hidden = true; $('#done').hidden = true; steps(); }
  function steps() {
    const at = !$('#done').hidden || paying ? 3 : items.length ? 2 : 1;
    document.querySelectorAll('#steps li').forEach((li, i) => li.toggleAttribute('aria-current', i + 1 === at));
  }

  function summary() {
    const t = totals();
    $('#sum-goods').textContent = rupees(t.goods);
    $('#sum-ship').textContent = t.ship == null ? 'Enter pincode' : rupees(t.ship);
    $('#sum-total').textContent = t.total == null ? `${rupees(t.goods - t.d.off)} + shipping` : rupees(t.total);
    $('#sum-off').textContent = `−${rupees(t.d.off)}`;
    $('#sum-off').hidden = $('#sum-off-label').hidden = !t.d.off;
    $('#coupon-msg').textContent = t.d.note;
    $('#zone').textContent = t.z ? `Delivering to: ${ZONES[t.z]}. Shipping for ${shirts()} shirt${shirts() > 1 ? 's' : ''}.` : '';
  }

  function render() {
    $('#bag-count').textContent = shirts();
    $('#bag-empty').hidden = items.length > 0;
    $('#order-area').hidden = items.length === 0;
    $('#bag-items').replaceChildren(...items.map((it, i) => {
      const change = (fn) => () => { fn(); hidePayment(); render(); };
      const step = (d, label) => {
        const b = el('button', { type: 'button', textContent: d > 0 ? '+' : '−', ariaLabel: label });
        b.onclick = change(() => { it.qty = Math.min(50, it.qty + d); if (it.qty < 1) items.splice(i, 1); });
        return b;
      };
      const remove = el('button', { type: 'button', className: 'link', textContent: 'Remove' });
      remove.onclick = change(() => items.splice(i, 1));
      return el('li', {},
        ...(it.image ? [el('img', { src: asset(it.image), alt: '' })] : []),
        el('div', { className: 'what' },
          el('b', { textContent: it.title }),
          ...it.lines.map((l) => el('span', { textContent: l })),
          el('span', { textContent: `${rupees(unit(it))} per shirt` }),
          el('div', { className: 'qty' }, step(-1, 'One less'), el('output', { textContent: it.qty }), step(1, 'One more'), remove)),
        el('b', { textContent: rupees(unit(it) * it.qty * it.lines.length) }));
    }));
    summary(); steps(); save();
  }

  /* ---- payment ---- */
  function appLinks(query) {
    const ua = navigator.userAgent;
    const android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua);
    const intent = (pkg) => `intent://pay?${query}#Intent;scheme=upi;package=${pkg};end`;
    if (android) {
      $('#gpay').href = intent('com.google.android.apps.nbu.paisa.user');
      $('#phonepe').href = intent('com.phonepe.app');
      $('#anyupi').href = `upi://pay?${query}`;
    } else if (ios) {
      $('#gpay').href = `tez://upi/pay?${query}`;
      $('#phonepe').href = `phonepe://pay?${query}`;
    }
    $('#apps').hidden = !(android || ios);
    $('#anyupi').hidden = !android;
  }

  function showPayment() {
    const { total } = totals();
    const key = JSON.stringify([total, items.map((it) => [it.title, it.lines, it.qty])]);
    if (key !== refKey) { ref = `WC${Date.now().toString(36).toUpperCase()}`; refKey = key; field('utr').value = ''; }
    const query = `pa=${shop.upi}&pn=${encodeURIComponent(shop.payee)}&am=${total.toFixed(2)}&cu=INR&tn=${ref}`;
    appLinks(query);
    const code = qrcode(0, 'M');
    code.addData(`upi://pay?${query}`); code.make();
    $('#qr').innerHTML = code.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
    $('#pay-amount').textContent = rupees(total);
    $('#upi-id').textContent = shop.upi;
    $('#order-ref').textContent = ref;
    $('#upi-copy').textContent = 'Copy UPI ID';
    $('#utr-msg').textContent = '';
    const files = items.flatMap((it) => it.files ?? []);
    $('#share').hidden = !(files.length && navigator.canShare?.({ files }));
    $('#attach').hidden = !items.some((it) => it.fileNames?.length);
    paying = true;
    $('#pay-step').hidden = false;
    steps(); save();
  }

  function message(utr) {
    const t = totals();
    return ['Hi Walio Cloths, I have paid by UPI. Payment screenshot attached next.',
      `Order ref: ${ref}`, `UPI transaction ID: ${utr}`, '',
      ...items.flatMap((it) => [`${it.title} x ${it.qty}`, ...it.lines.map((l) => `  ${l}`), ...(it.fileNames?.length ? [`  Pictures to follow: ${it.fileNames.join(', ')}`] : [])]),
      '', `Shirts: ${rupees(t.goods)}`, ...(t.d.label ? [`Offer: ${t.d.label}${t.d.off ? ` (−${rupees(t.d.off)})` : ' (free shipping)'}`] : []), `Shipping (${ZONES[t.z]}): ${rupees(t.ship)}`, `Total paid: ${rupees(t.total)}`, '',
      `Name: ${value('name')}`, `Phone: ${phone()}`, ...(value('email') ? [`Email: ${value('email')}`] : []),
      `Address: ${value('address')}`, ...(value('landmark') ? [`Landmark: ${value('landmark')}`] : []),
      `${value('city')}, ${value('district')} district, ${value('state')} ${value('pincode')}`].join('\n');
  }

  function send() {
    const utr = field('utr').value.replace(/\s/g, '');
    if (!/^\d{12}$/.test(utr)) { $('#utr-msg').textContent = 'Enter the 12-digit UPI transaction ID (UTR) shown in your payment app.'; field('utr').focus(); return; }
    $('#utr-msg').textContent = '';
    const link = wa(message(utr));
    $('#wa-again').href = link;
    window.open(link, '_blank', 'noopener');
    $('#done').hidden = false;
    steps();
    $('#done').scrollIntoView({ block: 'start' });
  }

  form.addEventListener('input', (e) => {
    const n = e.target.name;
    if (n === 'utr') { $('#done').hidden = true; steps(); return save(); }
    // Tamil Nadu pincodes fill in the state by themselves
    if (n === 'pincode' && ['chennai', 'tamilnadu'].includes(shop.zone(value('pincode')))) field('state').value = 'Tamil Nadu';
    if (n === 'pincode' && shop.zone(value('pincode')) === 'chennai' && !value('district')) field('district').value = 'Chennai';
    if (n === 'pincode' && shop.zone(value('pincode')) === 'other' && value('state') === 'Tamil Nadu') field('state').value = '';
    if (rules[n] && field(n).getAttribute('aria-invalid') === 'true') check(n);
    hidePayment(); summary(); save();
  });
  form.addEventListener('focusout', (e) => { if (rules[e.target.name] && e.target.value) check(e.target.name); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (paying) return send();   // Enter pressed in the transaction ID box
    const bad = FIELDS.filter((n) => rules[n] && !check(n));
    if (bad.length) { field(bad[0]).focus(); return; }
    showPayment();
    $('#pay-step').scrollIntoView({ block: 'start', behavior: 'smooth' });
  });

  $('#send').onclick = send;
  $('#share').onclick = () => navigator.share({ files: items.flatMap((it) => it.files ?? []), text: `Pictures for my Walio order ${ref}` }).catch(() => {});
  $('#upi-copy').onclick = () => navigator.clipboard.writeText(shop.upi)
    .then(() => ($('#upi-copy').textContent = 'UPI ID copied')).catch(() => ($('#upi-copy').textContent = 'Press and hold the ID to copy'));
  const empty = () => { items = []; field('utr').value = ''; ref = refKey = ''; hidePayment(); render(); };
  $('#clear').onclick = empty;
  $('#finish').onclick = () => { empty(); dialog.close(); };

  // the checkout has its own address (#order), so the phone's back button closes it
  const open = () => {
    render();
    if (!dialog.open) dialog.showModal();
    // some embedded previews forbid changing the address; checkout still works there
    if (location.hash !== '#order') try { history.pushState({ order: true }, '', '#order'); } catch {}
    dialog.scrollTop = 0;
  };
  dialog.addEventListener('close', () => {
    if (location.hash !== '#order') return;
    try { if (history.state?.order) history.back(); else history.replaceState(null, '', location.pathname + location.search); } catch {}
  });
  addEventListener('popstate', () => { if (location.hash !== '#order' && dialog.open) dialog.close(); else if (location.hash === '#order' && !dialog.open) open(); });
  $('#bag-open').onclick = open;
  $('#bag-close').onclick = () => dialog.close();
  $('#browse').onclick = () => { dialog.close(); setTimeout(() => $('#shop').scrollIntoView(), 50); };

  /* ---- restore ---- */
  let wasPaying = false;
  try {
    const old = JSON.parse(localStorage.getItem(KEY));
    items = (old?.items ?? []).filter((it) => (it.type === 'custom' || product(it)) && Array.isArray(it.lines) && it.qty > 0).map((it) => ({ ...it, files: [] }));
    for (const n of FIELDS) if (old?.form?.[n]) field(n).value = old.form[n];
    field('utr').value = old?.utr ?? '';
    ref = old?.ref ?? ''; refKey = old?.refKey ?? '';
    wasPaying = !!old?.paying;
  } catch { /* nothing saved */ }
  render();
  if (wasPaying && items.length && totals().total != null) showPayment();
  if (location.hash === '#order') open();

  return {
    open,
    add(item) {
      const same = !item.files?.length && items.find((it) => it.type === item.type && it.title === item.title && it.lines.join() === item.lines.join() && !it.files?.length);
      if (same) same.qty = Math.min(50, same.qty + item.qty); else items.push(item);
      hidePayment(); render();
    },
  };
}
