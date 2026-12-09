/* v185 · logo 3D "Prateleira" (o mesmo logo vigente, em blocos) com three.js local (app/vendor/three, MIT).
   Carregado sob demanda pelo v185-fx.js só quando há WebGL 2, sem "menos movimento" e aparelho não fraco.
   Desenha só enquanto visível (IntersectionObserver + aba visível); qualidade baixa no celular. Nunca recebe toque. */
import * as THREE from '../vendor/three/three.module.min.js';

/* retângulos do SVG do logo vigente (viewBox 100): 5 barras do S + 3 caixinhas */
const BARS = [[22,14,56,12],[22,14,12,40],[22,42,56,12],[66,42,12,44],[22,74,56,12]];
const BOXES = [[46,30,10,10],[56,32,8,8],[30,60,10,12]];

export function mount(host, opts = {}) {
  const low = !!opts.low;
  const renderer = new THREE.WebGLRenderer({ antialias: !low, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement;
  cv.className = 'e99-3d-canvas'; cv.setAttribute('aria-hidden', 'true'); cv.style.pointerEvents = 'none';
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50); cam.position.set(0, 0, 4.2);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 4); scene.add(key);
  const red = new THREE.PointLight(0xff1a0a, 6, 6, 2); red.position.set(-1.2, -0.6, 1.6); scene.add(red);
  const g = new THREE.Group(); scene.add(g);
  const matS = new THREE.MeshStandardMaterial({ color: 0xe0140f, roughness: 0.28, metalness: 0.15, emissive: 0x3a0000 });
  const matB = new THREE.MeshStandardMaterial({ color: 0x1b1a1e, roughness: 0.32, metalness: 0.9 });
  const k = 1 / 36, depth = 0.32;
  const add = (r, m, d) => { const [x, y, w, h] = r; const mesh = new THREE.Mesh(new THREE.BoxGeometry(w * k, h * k, d), m); mesh.position.set((x + w / 2 - 50) * k, -(y + h / 2 - 50) * k, 0); g.add(mesh); };
  BARS.forEach((r) => add(r, matS, depth)); BOXES.forEach((r) => add(r, matB, depth * 1.25));
  host.appendChild(cv);
  let w = 0, h = 0;
  const size = () => { const r = host.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height; if (!w || !h) return; renderer.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px'; cam.aspect = w / h; cam.updateProjectionMatrix(); };
  let vis = true, raf = 0, t0 = performance.now(), mx = 0, my = 0, ready = false;
  const frame = (t) => {
    raf = 0; if (!vis || document.hidden || !cv.isConnected) return;
    size(); const s = (t - t0) / 1000;
    g.rotation.y += ((Math.sin(s * 0.6) * 0.55 + mx * 0.35) - g.rotation.y) * 0.08;
    g.rotation.x += ((Math.sin(s * 0.45) * 0.12 + my * 0.2) - g.rotation.x) * 0.08;
    red.position.x = Math.sin(s * 0.9) * 1.6;
    renderer.render(scene, cam);
    if (!ready) { ready = true; host.setAttribute('data-3d', 'ready'); }
    raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis) go(); }) : null;
  if (io) io.observe(host);
  const onMove = (e) => { if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
  const onVis = () => { if (!document.hidden) go(); };
  addEventListener('pointermove', onMove, { passive: true }); document.addEventListener('visibilitychange', onVis);
  go();
  return () => { cancelAnimationFrame(raf); io && io.disconnect(); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis); renderer.dispose(); cv.remove(); host.removeAttribute('data-3d'); };
}
