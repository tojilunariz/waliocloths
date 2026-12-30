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

  return { zone, shipping, price: settings.price, upi: settings.upi, payee: settings.payee };
}

export const ZONES = { chennai: 'Chennai district', tamilnadu: 'Tamil Nadu', other: 'Other state' };
