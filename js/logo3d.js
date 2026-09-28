import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

const canvas = document.getElementById('logo3d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 0, 9);

const holder = new THREE.Group(); // posición (derecha / centro)
const pivot = new THREE.Group();  // rotación por scroll
holder.add(pivot);
scene.add(holder);

// Normaliza cualquier modelo a ~3.2 unidades y lo centra
function fit(obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  obj.position.sub(center);
  const s = 3.2 / Math.max(size.x, size.y, size.z || 1);
  const wrap = new THREE.Group();
  wrap.add(obj);
  wrap.scale.setScalar(s);
  pivot.add(wrap);
}

// Respaldo: "DH" extruido mientras no exista dh-logo-3d.glb
function fallback() {
  new FontLoader().load('https://cdn.jsdelivr.net/npm/three@0.169.0/examples/fonts/helvetiker_bold.typeface.json', (font) => {
    const geo = new TextGeometry('DH', { font, size: 1, depth: 0.35, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 4 });
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x8a5cff, metalness: 0.6, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15 });
    fit(new THREE.Mesh(geo, mat));
  });
}

new GLTFLoader().load('dh-logo-3d.glb', (g) => fit(g.scene), undefined, fallback);

let mobile = false, sideX = 3;
function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  mobile = w < 900;
  const halfW = Math.tan(THREE.MathUtils.degToRad(17.5)) * 9 * camera.aspect;
  sideX = Math.min(halfW * 0.5, 3.4);
}
addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvas);
resize();

// Progreso de 0 a 1 entre el inicio y el punto antes del footer
function progress() {
  const foot = document.querySelector('footer');
  const end = foot ? Math.max(1, foot.offsetTop - innerHeight * 1.05) : Math.max(1, document.documentElement.scrollHeight - innerHeight);
  return { p: Math.min(1, Math.max(0, scrollY / end)), over: Math.max(0, scrollY - end) };
}

let current = 0, lastW = 0, lastH = 0;
renderer.setAnimationLoop(() => {
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  if (cw && ch && (cw !== lastW || ch !== lastH)) { lastW = cw; lastH = ch; resize(); }
  const { p, over } = progress();
  current += (p - current) * 0.08;
  // Recorrido: derecha (hero) → izquierda (Qué hacemos) → derecha (Talentos), girando
  const x = mobile ? 0 : sideX * Math.cos(current * Math.PI * 2);
  const y = Math.sin(current * Math.PI * 2) * 0.35;
  holder.position.set(x, y, mobile ? -3 : 0);
  pivot.rotation.y = current * Math.PI * 2;
  pivot.rotation.x = -0.25 + current * 0.5;
  // Antes del footer: el logo sube junto con la página y nunca cruza la línea del footer
  canvas.style.transform = over > 0 ? `translateY(${-over}px)` : '';
  canvas.style.opacity = mobile ? '0.35' : '1';
  renderer.render(scene, camera);
});
