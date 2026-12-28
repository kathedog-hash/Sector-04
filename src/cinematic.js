import * as THREE from 'three';

// Tiny procedural sky-to-ground reflection map so PBR metals never look dark or flat
function buildEnvTexture(renderer) {
  try {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 32);
    g.addColorStop(0.0, '#6a8fb3');  // cool slate-blue sky zenith
    g.addColorStop(0.46, '#cfd6d2'); // hazy sunlit horizon
    g.addColorStop(0.54, '#8b836b'); // warm dry earth bounce
    g.addColorStop(1.0, '#363b2b');  // dark olive ground
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 32);

    const src = new THREE.CanvasTexture(cv);
    src.mapping = THREE.EquirectangularReflectionMapping;
    src.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(src);
    src.dispose(); pmrem.dispose();
    return rt.texture;
  } catch (_) {
    return null;
  }
}

export function installCinematicGraphics(scene, renderer, sun) {
  const maxAniso = Math.min(4, (renderer.capabilities.getMaxAnisotropy && renderer.capabilities.getMaxAnisotropy()) || 1);
  const envTex = buildEnvTexture(renderer);
  const upgradedTex = new WeakSet();
  const pbrCache = new Map();
  let enabled = false;
  let scanTimer = 0;

  function boostTexture(tex) {
    if (!tex || upgradedTex.has(tex)) return;
    upgradedTex.add(tex);
    if (tex.anisotropy < maxAniso) {
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
    }
  }

  function isEligibleForPBR(mat) {
    if (!mat || Array.isArray(mat)) return false;
    if (!mat.isMeshLambertMaterial && !mat.isMeshPhongMaterial) return false;
    // CRITICAL: never overwrite alpha-cutout or custom wind-sway foliage shaders!
    if (mat.alphaTest > 0 || mat.customProgramCacheKey || mat.transparent) return false;
    return true;
  }

  function getOrCreatePBR(orig) {
    let pbr = pbrCache.get(orig.uuid);
    if (pbr) return pbr;

    // Smart material classification (gunmetal vs armor paint vs matte fabric/concrete/earth)
    const shin = orig.shininess || 0;
    let roughness = 0.92, metalness = 0.02;
    if (shin >= 40) { roughness = 0.36; metalness = 0.52; }      // brushed gunmetal / rifle barrel
    else if (shin >= 18) { roughness = 0.56; metalness = 0.30; } // vehicle steel / helmets / cannon
    else if (shin >= 10) { roughness = 0.72; metalness = 0.16; } // matte CARC armor paint
    else if (orig.vertexColors) { roughness = 0.96; metalness = 0.0; } // flat ground earth

    const opts = {
      color: orig.color.clone(),
      map: orig.map || null,
      vertexColors: !!orig.vertexColors,
      side: orig.side,
      roughness,
      metalness,
      envMapIntensity: 0.65,
      polygonOffset: !!orig.polygonOffset,
      polygonOffsetFactor: orig.polygonOffsetFactor || 0,
      polygonOffsetUnits: orig.polygonOffsetUnits || 0
    };
    if (orig.bumpMap) { opts.bumpMap = orig.bumpMap; opts.bumpScale = orig.bumpScale || 0.03; }
    pbr = new THREE.MeshStandardMaterial(opts);
    pbrCache.set(orig.uuid, pbr);
    return pbr;
  }

  function processScene() {
    scene.traverse(obj => {
      if (!obj.isMesh || !obj.material || Array.isArray(obj.material)) return;
      const mat = obj.material;
      if (mat.map) boostTexture(mat.map);
      if (mat.bumpMap) boostTexture(mat.bumpMap);

      // Skip sky dome & flat road ribbons for shadows
      const isSky = obj.geometry && obj.geometry.type === 'SphereGeometry';
      const isRoadOrFlat = !!mat.polygonOffset || mat.transparent || mat.alphaTest > 0;
      const isGround = obj.geometry && obj.geometry.type === 'PlaneGeometry';

      if (enabled) {
        if (!obj.userData._origMat && isEligibleForPBR(mat)) {
          obj.userData._origMat = mat;
          obj.material = getOrCreatePBR(mat);
        }
        if (!isSky && !mat.transparent && !mat.alphaTest) {
          obj.receiveShadow = true;
          obj.castShadow = !isGround && !isRoadOrFlat;
        }
      } else {
        if (obj.userData._origMat) {
          obj.material = obj.userData._origMat;
          delete obj.userData._origMat;
        }
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
  }

  function setEnabled(flag) {
    enabled = !!flag;
    scene.environment = enabled ? envTex : null;
    if (enabled) {
      sun.color.setHex(0xffecc8);
      sun.intensity = 1.62;
      sun.shadow.mapSize.set(1024, 1024); // balanced mobile soft shadow (not heavy 2048!)
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      renderer.toneMappingExposure = 1.08;
    } else {
      sun.color.setHex(0xfff0d2);
      sun.intensity = 1.42;
      renderer.toneMappingExposure = 1.04;
    }
    processScene();
  }

  // Initial pass applies 4x anisotropic texture sharpening immediately even on MED!
  processScene();

  return {
    setEnabled,
    update(dt) {
      scanTimer += dt;
      if (scanTimer >= 0.85) { scanTimer = 0; processScene(); }
    }
  };
}
