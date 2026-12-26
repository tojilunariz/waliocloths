// Edit this file to put your real shirts on the site.
//
// price:  a number in rupees, e.g. 499. Leave null to show "Price on WhatsApp".
// print:  your design. Use a transparent PNG: 'assets/my-design.png'
//         (or one of the built-in samples: 'mark', 'crest', 'kolam', 'type').
// sample: set to false once the entry is a real product; it removes the "Sample" note.

export const SHOP = {
  whatsapp: '917397776773',
  phone: '+91 73977 76773',
  email: 'waliocloths@gmail.com',
  instagram: 'https://www.instagram.com/walio.cloths/',
  freeDeliveryFrom: 999,
  deliveryCharge: 60,
};

export const COLOURS = {
  'Forest green': '#0b3d23',
  'Deep green': '#061a0f',
  'Sage': '#6b8f76',
  'White': '#f1efe8',
  'Charcoal': '#2c3e50',
};

export const SIZES = ['S', 'M', 'L', 'XL'];

export const PRODUCTS = [
  { id: 'mark',  name: 'Crown mark tee', category: 'Essentials',    print: 'mark',  colour: 'Forest green', price: null, sample: true },
  { id: 'crest', name: 'Big crown tee',  category: 'Dark edition',  print: 'crest', colour: 'Deep green',   price: null, sample: true },
  { id: 'kolam', name: 'Kolam tee',      category: 'Graphic tees',  print: 'kolam', colour: 'White',        price: null, sample: true },
  { id: 'type',  name: 'Statement tee',  category: 'Oversized fit', print: 'type',  colour: 'Sage',         price: null, sample: true, oversized: true },
];
