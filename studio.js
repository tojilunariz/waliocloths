// The 3D preview of a custom shirt.
import * as THREE from './vendor/three.module.js';
import { createTee } from './tee.js';

export const TEES = { Black: '#151515', White: '#f1efe8', Cream: '#d9cbb0', Brown: '#4a2a1c', Red: '#b3141d', Green: '#0b3d2a' };

export function createStudio(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xfff8ea, 0x33332e, 1.5));
  const key = new THREE.DirectionalLight(0xfff1d6, 1.6); key.position.set(-3, 3, 5); scene.add(key);
  for (const z of [-4, 4]) { const rim = new THREE.DirectionalLight(0xc9a24b, 0.9); rim.position.set(4, 1, z); scene.add(rim); }
  const front = createTee();
  scene.add(front.group);

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let target = -0.3, angle = target, drag = null, visible = false;

  new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(15));
    camera.position.z = Math.max(2.55 / half, 2.6 / (half * camera.aspect));
    camera.updateProjectionMatrix();
  }).observe(canvas);

  canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag !== null) { target += (e.clientX - drag) * 0.011; drag = e.clientX; } });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => (drag = null));
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { target += e.key === 'ArrowLeft' ? -0.4 : 0.4; e.preventDefault(); }
  });
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    angle += (target - angle) * (calm ? 1 : 0.08);
    front.group.rotation.y = angle;
    renderer.render(scene, camera);
  });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);

  return {
    view(isBack) { target = isBack ? Math.PI - 0.3 : 0.3; },
    paint({ colour, image, text, sides }) {
      const ink = colour === 'White' || colour === 'Cream' ? '#111111' : '#f1efe8';
      const art = (g, { px, py }) => {
        let y = py(0.95);
        if (image) {
          const k = Math.min(380 / image.width, 390 / image.height);
          g.drawImage(image, px(0) - image.width * k / 2, y, image.width * k, image.height * k);
          y += image.height * k + 24;
        }
        g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = ink;
        g.font = '68px Anton, Impact, sans-serif';
        g.fillText(text || (image ? '' : 'YOUR DESIGN'), px(0), image ? y : py(0.45), 400);
      };
      front.paint(TEES[colour], art, sides);
    },
  };
}
