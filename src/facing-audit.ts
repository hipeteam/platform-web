import * as THREE from 'three';
import { BEAST_CATALOG } from './features/anima-arena/services/beastCatalog';
import { createBeast3DInstance, resolveBeastGlbUrl } from './features/anima-arena/services/threeModelCache';

const YAWS = [0, Math.PI / 2, -Math.PI / 2, Math.PI];
const PAGE = 2;

const seenFiles = new Set<string>();
const IDS: { id: string; stage: 1 | 2 | 3; file: string }[] = [];
for (const species of Object.values(BEAST_CATALOG)) {
  for (const stage of [1, 2, 3] as const) {
    const url = resolveBeastGlbUrl(species.id, species.archetype, stage);
    if (!url) continue;
    const file = url.slice(url.lastIndexOf('/') + 1);
    if (seenFiles.has(file)) continue;
    seenFiles.add(file);
    IDS.push({ id: species.id, stage, file });
  }
}

const root = document.createElement('div');
root.id = 'facing-audit';
root.style.cssText = 'position:fixed;inset:0;z-index:99999;overflow:auto;background:#0b1220;color:#e2e8f0;font:13px sans-serif;padding:8px';
document.body.appendChild(root);

function fitPortrait(camera: THREE.PerspectiveCamera, group: THREE.Group) {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const distance = Math.max(size.y / half, size.x / half, 1.4) * 0.7;
  camera.position.set(center.x, center.y, center.z + distance);
  camera.lookAt(center);
}

async function show(index: number) {
  root.replaceChildren();
  const slice = IDS.slice(index * PAGE, index * PAGE + PAGE);
  const title = document.createElement('div');
  title.textContent = `So góc ${index + 1}/${Math.ceil(IDS.length / PAGE)} · 0 / 90 / -90 / 180`;
  root.appendChild(title);
  for (const entry of slice) {
    const speciesId = entry.id;
    const species = BEAST_CATALOG[speciesId];
    const row = document.createElement('div');
    row.style.marginBottom = '8px';
    const head = document.createElement('div');
    head.style.fontWeight = '700';
    head.textContent = `${species?.name ?? speciesId} · ${entry.file}`;
    const line = document.createElement('div');
    line.style.cssText = 'display:flex;gap:6px';
    row.append(head, line);
    root.appendChild(row);
    const made = await createBeast3DInstance({
      speciesId,
      element: species.element,
      stage: entry.stage,
      level: 8,
      rarity: species.rarity,
      targetHeight: 2.05,
    });
    for (const yaw of YAWS) {
      const wrap = document.createElement('div');
      const cap = document.createElement('div');
      cap.textContent = `${Math.round((yaw * 180) / Math.PI)}°`;
      const canvas = document.createElement('canvas');
      canvas.width = 330;
      canvas.height = 260;
      wrap.append(cap, canvas);
      line.appendChild(wrap);
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x162033);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 1.8);
      key.position.set(2, 5, 4);
      scene.add(key);
      made.group.rotation.y = 0.58 + yaw;
      scene.add(made.group);
      const camera = new THREE.PerspectiveCamera(30, 330 / 260, 0.1, 50);
      fitPortrait(camera, made.group);
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setSize(330, 260, false);
      renderer.render(scene, camera);
      renderer.dispose();
      scene.remove(made.group);
    }
    made.dispose();
  }
  const status = document.createElement('div');
  status.id = 'facing-audit-ready';
  status.textContent = `ready ${index}`;
  root.appendChild(status);
}

const api = { pages: Math.ceil(IDS.length / PAGE), show };
(window as unknown as { __facing: typeof api }).__facing = api;
void show(0);
