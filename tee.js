// The 3D shirt: two inflated panels (front, back) sewn along the seams.
import * as THREE from './vendor/three.module.js';
import Delaunator from './vendor/delaunator.js';

const SPAN = 4.9;               // world units covered by the square texture
export const TEX = 1024;

// Right half of the outline, neck to hem. The last value says whether the edge
// starting at that point is a sewn seam (true) or an opening (false).
function outline(neckDip) {
  const half = [];
  for (let i = 0; i <= 10; i++) {             // neckline curve
    const t = i / 10, a = t * Math.PI / 2;
    half.push([0.62 * Math.sin(a), 2.12 - neckDip * Math.cos(a), false]);
  }
  half[half.length - 1][2] = true;
  half.push([1.0, 2.01, true], [1.36, 1.86, true], [1.75, 1.55, true], [2.36, 0.88, false],
            [1.82, 0.36, true], [1.30, 0.86, true], [1.23, 0.2, true], [1.21, -0.7, true],
            [1.26, -1.6, true], [1.30, -2.18, false], [0.65, -2.23, false], [0, -2.25, false]);
  const left = half.slice(1, -1).reverse().map((p, i, arr) => {
    const src = half[half.length - 3 - i];    // flag of the mirrored edge
    return [-p[0], p[1], src[2]];
  });
  return half.concat(left);
}

function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}

function inside(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function panel(side) {
  const poly = outline(side > 0 ? 0.36 : 0.12);
  const edges = poly.map((p, i) => [p, poly[(i + 1) % poly.length]]);
  const pts = [];
  for (const [a, b] of edges) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.045));
    for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  }
  const step = 0.055;
  for (let row = 0, y = -2.25; y <= 2.15; y += step * 0.866, row++) {
    for (let x = -2.4 + (row % 2) * step / 2; x <= 2.4; x += step) {
      if (inside(x, y, poly) && edges.every(([a, b]) => segDist(x, y, a, b) > 0.03)) pts.push([x, y]);
    }
  }
  const tri = Delaunator.from(pts).triangles;
  const index = [];
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]];
    const cx = (pts[a][0] + pts[b][0] + pts[c][0]) / 3, cy = (pts[a][1] + pts[b][1] + pts[c][1]) / 3;
    if (!inside(cx, cy, poly)) continue;
    if (side > 0) index.push(a, c, b); else index.push(a, b, c);
  }
  const pos = [], uv = [];
  for (const [x, y] of pts) {
    let d = 9;
    for (const [a, b] of edges) if (a[2]) d = Math.min(d, segDist(x, y, a, b));
    const sleeve = THREE.MathUtils.smoothstep(Math.abs(x), 1.1, 1.9);
    const puff = Math.sqrt(Math.sin(Math.min(d / 0.75, 1) * Math.PI / 2));
    const depth = (0.34 - 0.13 * sleeve) * puff;
    // soft creases: gathered under the arms, a little drape toward the hem
    const under = Math.exp(-((Math.abs(x) - 1.0) ** 2 * 5 + (y - 0.5) ** 2 * 2.2));
    const crease = under * 0.05 * Math.sin((y + Math.abs(x) * 0.8) * 13)
                 + 0.028 * Math.sin(x * 4.2 + Math.sin(y * 1.7) * 1.6) * THREE.MathUtils.smoothstep(-y, 0, 2);
    pos.push(x, y, side * (depth + crease * puff));
    uv.push(0.5 + side * x / SPAN, 0.5 + y / SPAN);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return { geometry: g, pos };
}

// canvas pixel for a world point on the front panel
const px = (x) => (0.5 + x / SPAN) * TEX;
const py = (y) => (0.5 - y / SPAN) * TEX;

function knit() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  let seed = 7;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const x = (i / 4) % 256;
    const v = 112 + (x % 3 === 0 ? 22 : 0) + (seed % 50);
    img.data.set([v, v, v, 255], i);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  return t;
}

export function createTee() {
  const group = new THREE.Group();
  const bump = knit();
  const canvases = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = TEX; return c; });
  const textures = canvases.map((c) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  });
  const fabric = (opts) => new THREE.MeshStandardMaterial({ roughness: 0.93, bumpMap: bump, bumpScale: 0.7, ...opts });
  const inner = fabric({ side: THREE.BackSide });
  const collar = fabric({});

  [1, -1].forEach((side, i) => {
    const { geometry } = panel(side);
    group.add(new THREE.Mesh(geometry, fabric({ map: textures[i] })));
    group.add(new THREE.Mesh(geometry, inner));
    // ribbed collar following this panel's neckline
    const dip = side > 0 ? 0.36 : 0.12;
    const curve = [];
    for (let k = -20; k <= 20; k++) {
      const t = k / 20, a = t * Math.PI / 2;
      const x = 0.62 * Math.sin(a), y = 2.12 - dip * Math.cos(a);
      curve.push(new THREE.Vector3(x, y, side * 0.34 * Math.sqrt(Math.sin(Math.min((0.62 - Math.abs(x)) / 0.75, 1) * Math.PI / 2))));
    }
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 90, 0.052, 10), collar));
  });

  function paint(colour, art, sides = { front: true, back: false }) {
    canvases.forEach((c, i) => {
      const g = c.getContext('2d');
      g.fillStyle = colour; g.fillRect(0, 0, TEX, TEX);
      // stitching at hem and sleeve ends
      const light = new THREE.Color(colour).getHSL({}).l > 0.6;
      g.strokeStyle = light ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.17)';
      g.lineWidth = 2; g.setLineDash([7, 5]);
      const line = (a, b) => { g.beginPath(); g.moveTo(px(a[0]), py(a[1])); g.lineTo(px(b[0]), py(b[1])); g.stroke(); };
      for (const o of [0, 0.045]) {
        line([-1.3, -2.06 + o], [1.3, -2.06 + o]);
        for (const s of [1, -1]) line([s * (2.27 - o), 0.95 + o], [s * (1.74 - o), 0.44 + o]);
      }
      g.setLineDash([]);
      for (const s of [1, -1]) line([s * 1.32, 1.84], [s * 1.28, 0.88]);   // armhole seams
      if (art && (i === 0 ? sides.front : sides.back)) art(g, { px, py, light });
      textures[i].needsUpdate = true;
    });
    inner.color.set(colour).multiplyScalar(0.55);
    collar.color.set(colour).multiplyScalar(0.82);
  }

  return { group, paint };
}
