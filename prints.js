// Artwork drawn onto the chest of the shirt. (cx, cy) are canvas pixels.
const GOLD = '#c9a24b';
const images = new Map();

export function loadImage(src) {
  if (!images.has(src)) {
    images.set(src, new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => { console.warn('Print image not found:', src); ok(null); };
      im.src = src;
    }));
  }
  return images.get(src);
}

function place(g, im, cx, cy, w, light) {
  const h = w * im.height / im.width;
  // the logo is ivory and gold, so darken it on white cloth
  g.save();
  if (light) g.filter = 'brightness(0.45) sepia(0.4)';
  g.drawImage(im, cx - w / 2, cy - h / 2, w, h);
  g.restore();
}

function kolam(g, cx, cy, ink) {
  g.save(); g.translate(cx, cy); g.lineWidth = 4; g.strokeStyle = ink; g.fillStyle = GOLD; g.lineCap = 'round';
  const s = 45;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if (Math.abs(i) + Math.abs(j) > 3) continue;
    g.beginPath(); g.arc(i * s, j * s, 4.5, 0, 7); g.fill();
    if ((i + j + 4) % 2 === 1) { g.beginPath(); g.arc(i * s, j * s, s * 0.66, 0, 7); g.stroke(); }
  }
  g.beginPath();
  for (let k = 0; k <= 4; k++) {
    const a = k * Math.PI / 2, r = s * 4.3;
    k ? g.quadraticCurveTo(Math.cos(a - Math.PI / 4) * r * 0.95, Math.sin(a - Math.PI / 4) * r * 0.95, Math.cos(a) * r, Math.sin(a) * r)
      : g.moveTo(r, 0);
  }
  g.stroke(); g.restore();
}

export async function artFor(print) {
  const logo = await loadImage(window.__LOGO__ || 'assets/logo-mark.png');
  if (print === 'mark') return (g, { px, py, light }) => logo && place(g, logo, px(0.55), py(0.95), 105, light);
  if (print === 'crest') return (g, { px, py, light }) => logo && place(g, logo, px(0), py(0.3), 330, light);
  if (print === 'kolam') return (g, { px, py, light }) => kolam(g, px(0), py(0.3), light ? '#0b3d23' : '#ede8dc');
  if (print === 'type') {
    await document.fonts.load('80px Marcellus').catch(() => {});
    return (g, { px, py, light }) => {
      g.textAlign = 'center'; g.fillStyle = light ? '#0b3d23' : '#f4f0e4';
      g.font = '82px Marcellus, serif';
      ['Wear what', 'defines you'].forEach((t, i) => g.fillText(t, px(0), py(0.65) + i * 92));
      g.fillStyle = GOLD; g.fillRect(px(0) - 45, py(0.65) + 128, 90, 6);
    };
  }
  const im = await loadImage(print);   // your own PNG
  return (g, { px, py }) => {
    if (!im) return;
    const k = Math.min(400 / im.width, 440 / im.height);
    g.drawImage(im, px(0) - im.width * k / 2, py(0.25) - im.height * k / 2, im.width * k, im.height * k);
  };
}
