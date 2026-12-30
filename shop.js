// Prices and shipping. All numbers come from settings.json (edit it on admin.html).
const unpack = (s) => { let n = 0; return new Set(s.split(',').map((d) => String((n += Number(d))))); };

export function makeShop(settings, pins) {
  const chennai = new Set(settings.chennaiPincodes);
  const tn = unpack(pins.tamilnadu), other = unpack(pins.other);

  // 'chennai' | 'tamilnadu' | 'other' | null (not a known pincode)
  function zone(pin) {
    if (!/^[1-8]\d{5}$/.test(pin)) return null;
    if (chennai.has(pin)) return 'chennai';
    if (tn.has(pin)) return 'tamilnadu';
    return other.has(pin) ? 'other' : null;
  }

  // Weight slabs win when the admin has added any; otherwise a flat rate per shirt.
  function shipping(z, shirts) {
    if (!z || !shirts) return null;
    const { perShirt, shirtGrams, slabs } = settings.shipping;
    const grams = shirts * shirtGrams;
    const slab = [...slabs].sort((a, b) => a.upToGrams - b.upToGrams).find((s) => grams <= s.upToGrams);
    return slab ? slab[z] : perShirt[z] * shirts;
  }

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const live = (o) => o.active && (!o.ends || o.ends >= today);
  const offers = (settings.offers ?? []).filter(live);
  const notices = (settings.notices ?? []).filter(live);

  // The best single offer for this bag. Offers never stack.
  function deal(goods, shirts, typed = '') {
    const code = typed.trim().toUpperCase();
    const worth = (o) => (o.type === 'percent' ? Math.round((goods * Math.min(o.value, 90)) / 100)
      : o.type === 'flat' ? Math.min(o.value, goods - 1) : 0);
    const match = offers.filter((o) => !o.code || o.code.toUpperCase() === code);
    const usable = match.filter((o) => shirts >= (o.minShirts || 1));
    // free shipping is compared at the smallest shipping rate
    const score = (o) => (o.type === 'freeship' ? settings.shipping.perShirt.chennai * shirts : worth(o));
    const best = usable.sort((a, b) => score(b) - score(a))[0];
    const typedOffer = code && offers.find((o) => o.code.toUpperCase() === code);
    const note = !code ? (best ? `Offer applied: ${best.title}` : '')
      : !typedOffer ? 'That coupon code is not valid.'
      : shirts < (typedOffer.minShirts || 1) ? `Add ${typedOffer.minShirts - shirts} more shirt(s) to use ${code}.`
      : best === typedOffer ? `Coupon ${code} applied.` : `A better offer is already applied: ${best.title}`;
    return { off: best ? worth(best) : 0, freeShipping: best?.type === 'freeship', label: best ? best.code || best.title : '', note };
  }

  return { zone, shipping, deal, offers, notices, price: settings.price, upi: settings.upi, payee: settings.payee };
}

export const ZONES = { chennai: 'Chennai district', tamilnadu: 'Tamil Nadu', other: 'Other state' };
