// Every shirt on the site. To add one: put a photo in assets/shirts/ and add a line.
// price: a number in rupees, or leave SHOP.price as null to show "Price on WhatsApp".

export const SHOP = {
  whatsapp: '917397776773',
  instagram: 'https://www.instagram.com/waliocloths.in/',
  dm: 'https://ig.me/m/waliocloths.in',
  price: null,            // one price for all shirts, unless a shirt has its own

  // Google Pay / UPI checkout appears once upi AND a price are filled in.
  upi: '',                // your real UPI ID, e.g. from Google Pay for Business
  payee: 'Walio Cloths',  // name customers see while paying
  freeDeliveryFrom: 999,
  deliveryTamilNadu: 60,
  deliveryElsewhere: null, // rupees for other states; null = ask on WhatsApp first
};

export const SIZES = ['S', 'M', 'L', 'XL'];

export const RING = ['captain-cool', 'loki-green', 'improve', 'zoro', 'msd', 'animeia', 'mustang',
  'hell', 'levi', 'sisters', 'do-or-die', 'titan', 'rdr2', 'sanji'];

export const CATEGORIES = ['All', 'Anime', 'Screen', 'Sport', 'Cinema', 'Rides', 'Statement'];

// [photo, name, category]
export const PRODUCTS = [
  ['captain-cool', 'Captain Cool newsprint', 'Sport'],
  ['zoro', 'Zoro', 'Anime'],
  ['loki-green', 'Loki, God of Timeline (green)', 'Screen'],
  ['improve', 'No need to prove, just improve', 'Statement'],
  ['mustang', 'Mustang, born free', 'Rides'],
  ['msd', 'MSD 7', 'Sport'],
  ['thalapathy', 'Thalapathy', 'Cinema'],
  ['dragonball', 'Dragon Ball Z', 'Anime'],
  ['animeia', 'Animeia', 'Anime'],
  ['jon-snow', 'Jon Snow', 'Screen'],
  ['rajini', 'Superstar Rajinikanth', 'Cinema'],
  ['do-or-die', 'Do or die', 'Statement'],
  ['onepiece', 'One Piece crew', 'Anime'],
  ['ronaldo-greatness', 'Greatness is earned', 'Sport'],
  ['bmw-stack', 'BMW M4 blueprint', 'Rides'],
  ['titan', 'Attack on Titan', 'Anime'],
  ['loki', 'Loki, God of Timeline (black)', 'Screen'],
  ['somebodys-love', 'Somebody’s love', 'Statement'],
  ['cristiano', 'Cristiano', 'Sport'],
  ['itachi', 'Itachi', 'Anime'],
  ['rdr2', 'Red Dead Redemption 2', 'Screen'],
  ['sai', 'Sai Abhyankkar, next wave', 'Cinema'],
  ['whitebeard', 'Whitebeard', 'Anime'],
  ['messi', 'Messi collage', 'Sport'],
  ['moonknight', 'Moon Knight', 'Screen'],
  ['levi', 'Levi shards', 'Anime'],
  ['homeland', 'Homeland or death', 'Cinema'],
  ['garage-stack', 'Mercedes and friends', 'Rides'],
  ['sisters', 'Twin portraits', 'Anime'],
  ['doom', 'Doom', 'Screen'],
  ['sanji', 'Sanji', 'Anime'],
  ['spiderman', 'Spider-Man splash', 'Screen'],
  ['cena-farewell', 'John Cena farewell tour', 'Sport'],
  ['eren', 'Eren titan', 'Anime'],
  ['kill-the-boy', 'Kill the boy', 'Screen'],
  ['manga', 'Manga ink', 'Anime'],
  ['hell', 'Hell answers to him', 'Screen'],
  ['kokushibo', 'Kokushibo', 'Anime'],
  ['doom-hood', 'Doom hood', 'Screen'],
  ['cena-card', 'John Cena, last time is now', 'Sport'],
  ['one-captain', 'One Captain', 'Screen'],
  ['vj-siddhu', 'VJ Siddhu Vlogs', 'Cinema'],
].map(([id, name, category]) => ({ id, name, category, price: null }));
