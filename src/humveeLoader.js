import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Easy tuning if your downloaded GLB faces another direction or already has a turret/gun
const HUMVEE_GLB_URL = './models/humvee.glb';
const HUMVEE_TARGET_LEN = 4.92;   // real AM General M1151 length (meters)
const HUMVEE_YAW_FIX = 0;         // change to Math.PI if backwards, or Math.PI/2 / -Math.PI/2 if sideways
const HUMVEE_SHOW_TURRET = true;  // set false if your GLB already includes its own gun you want to show
const HUMVEE_TURRET_Y = 1.98;     // roof height for our working scoped M2 .50 cal

let cachedScenePromise = null;

function loadHumveeScene() {
  if (!cachedScenePromise) {
    const loader = new GLTFLoader();
    cachedScenePromise = new Promise((resolve, reject) => {
      loader.load(HUMVEE_GLB_URL, gltf => resolve(gltf.scene), undefined, reject);
    });
  }
  return cachedScenePromise;
}

export function attachHumveeGLB(body, wheels, turret, lights) {
  loadHumveeScene().then(srcScene => {
    const model = srcScene.clone(true);

    // Keep materials readable in LOW/MED mode (no black metallic crush when scene.environment is null)
    const nodeNames = [];
    model.traverse(obj => {
      if (obj.name) nodeNames.push(obj.name);
      if (!obj.isMesh || !obj.material) return;
      obj.userData.dynamic = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.isMeshStandardMaterial) {
          m.metalness = Math.min(m.metalness ?? 0.2, 0.30);
          m.roughness = Math.max(m.roughness ?? 0.85, 0.64);
        }
        if (m.transparent) m.depthWrite = false;
      }
    });

    // Auto-orient if longest horizontal axis is X instead of Z
    const wrap = new THREE.Group();
    wrap.add(model);
    wrap.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(model);
    if (box.isEmpty()) return;

    const size = new THREE.Vector3(), center = new THREE.Vector3();
    box.getSize(size);
    if (size.x > size.z * 1.15) {
      model.rotation.y += Math.PI / 2;
      wrap.updateMatrixWorld(true);
      box.setFromObject(model);
      box.getSize(size);
    }
    if (HUMVEE_YAW_FIX !== 0) {
      model.rotation.y += HUMVEE_YAW_FIX;
      wrap.updateMatrixWorld(true);
      box.setFromObject(model);
      box.getSize(size);
    }

    // Scale to exact real M1151 length (4.92m), center horizontally, and sit tires flush at y = 0
    const len = Math.max(0.001, size.z);
    model.scale.multiplyScalar(HUMVEE_TARGET_LEN / len);
    wrap.updateMatrixWorld(true);
    box.setFromObject(model);
    box.getCenter(center);
    model.position.x -= center.x;
    model.position.y -= box.min.y;
    model.position.z -= center.z;

    // Hide placeholder procedural Humvee body & wheels (keep headlight beams & working scoped .50 cal!)
    for (const ch of body.children) {
      if (ch === turret) continue;
      if (lights && lights.beams && lights.beams.includes(ch)) continue;
      ch.visible = false;
    }
    for (const w of wheels) w.mesh.visible = false;

    if (turret) {
      turret.visible = HUMVEE_SHOW_TURRET;
      turret.position.y = HUMVEE_TURRET_Y;
    }

    body.add(wrap);
    console.log('[HUMVEE GLB] Loaded & scaled:', {
      lenM: HUMVEE_TARGET_LEN,
      heightM: Number((box.max.y - box.min.y).toFixed(2)),
      nodes: nodeNames.slice(0, 40)
    });
  }).catch(err => {
    console.warn('[HUMVEE GLB] Using procedural fallback (could not load ' + HUMVEE_GLB_URL + '):', err);
  });
}
