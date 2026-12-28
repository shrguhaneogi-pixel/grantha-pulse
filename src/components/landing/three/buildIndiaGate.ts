import * as THREE from 'three';
import type { ProceduralTextureSet } from './proceduralTextures';

export interface IndiaGateBuildResult {
  group: THREE.Group;
  dispose: () => void;
  /** Optional async swap-in if ASSETS.indiaGateGlb is set to a valid hosted GLB URL. */
  loadOptionalGlb: (url: string) => void;
}

/**
 * Normalize planar world-space UVs so ExtrudeGeometry masonry textures never stretch.
 */
function normalizeBoxUvs(geometry: THREE.BufferGeometry, scale = 0.22): void {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  if (!pos || !norm || !uv) return;

  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    if (nz >= nx && nz >= ny) {
      uv.setXY(i, x * scale, y * scale);
    } else if (nx >= ny) {
      uv.setXY(i, z * scale, y * scale);
    } else {
      uv.setXY(i, x * scale, z * scale);
    }
  }
  uv.needsUpdate = true;
}

/**
 * Build a museum-grade composite procedural 3D India Gate monument matching
 * the exact architectural proportions and sandstone richness of the reference sheet.
 * Grounded cleanly at y = 0, centered at (0, 0, 0), central passage open along Z.
 */
export function buildIndiaGate(
  textures: ProceduralTextureSet,
  castShadows: boolean,
): IndiaGateBuildResult {
  const root = new THREE.Group();
  root.name = 'IndiaGateMonument';

  const proceduralGroup = new THREE.Group();
  proceduralGroup.name = 'IndiaGateProcedural';
  root.add(proceduralGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Materials — varied roughness/tone across adjacent architectural tiers
  // Low envMapIntensity keeps matte Agra sandstone rich & sculpted instead of washed-out by RoomEnvironment
  const sandstoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6cfa8,
      map: textures.sandstoneMap,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.08,
      roughnessMap: textures.sandstoneRoughness,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.22,
    }),
  );

  const corniceStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9b88c,
      map: textures.sandstoneMap,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.055,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.26,
    }),
  );

  const trimStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc29868,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.04,
      roughness: 0.78,
      metalness: 0.03,
      envMapIntensity: 0.24,
    }),
  );

  const redPlinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0c4b0,
      map: textures.redStoneMap,
      bumpMap: textures.redStoneBump,
      bumpScale: 0.06,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.2,
    }),
  );

  const plazaStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8e7459,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.03,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.16,
    }),
  );

  // Pitch-dark unlit matte interior arch stone so the archway remains deeply shadowed
  const darkArchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x070504,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.0,
      side: THREE.DoubleSide,
    }),
  );

  // Dark coffer rib stone (barely catches faint edge bounce inside tunnel)
  const archRibMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16100d,
      roughness: 0.98,
      metalness: 0.0,
      envMapIntensity: 0.06,
    }),
  );

  const medallionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xebd4b0,
      map: textures.medallionMap,
      bumpMap: textures.medallionBump,
      bumpScale: 0.095,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.22,
    }),
  );

  const inscriptionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe8d0aa,
      map: textures.inscriptionMap,
      bumpMap: textures.inscriptionBump,
      bumpScale: 0.09,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.22,
    }),
  );

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    cast = castShadows,
    receive = true,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    proceduralGroup.add(m);
    return m;
  };

  // --- 1. Sleek Stepped Monument Terrace (tight to India Gate footprint, zero snowman overlap) ---
  const outerApron = trackGeo(new THREE.BoxGeometry(15.2, 0.26, 8.8));
  normalizeBoxUvs(outerApron, 0.16);
  addMesh(outerApron, plazaStoneMat, 0, 0.13, 0, false, true);

  const innerApron = trackGeo(new THREE.BoxGeometry(13.8, 0.22, 7.2));
  normalizeBoxUvs(innerApron, 0.18);
  addMesh(innerApron, redPlinthMat, 0, 0.37, 0, false, true);

  // Subtle dark contact shadow under monument footprint
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(16.6, 10.2));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
  );
  addMesh(shadowGeo, shadowMat, 0, 0.01, 0, false, false);

  // Core dimensions
  const baseY = 0.48;
  const totalW = 12.0; // X span (-6..+6)
  const archHalfW = 2.4; // Central archway opening = 4.8 wide
  const archSpringY = 4.95; // Where semicircular crown begins
  const entablatureBaseY = 8.45;
  const bodyDepth = 4.9;
  const halfD = bodyDepth / 2;

  // --- 2. Reddish Agra Sandstone Stepped Pier Plinths ---
  for (const side of [-1, 1]) {
    const pierCenterX = side * 4.2;
    const p1 = trackGeo(new THREE.BoxGeometry(4.15, 0.34, bodyDepth + 0.72));
    normalizeBoxUvs(p1, 0.2);
    addMesh(p1, redPlinthMat, pierCenterX, baseY + 0.17, 0);

    const p2 = trackGeo(new THREE.BoxGeometry(3.9, 0.32, bodyDepth + 0.46));
    normalizeBoxUvs(p2, 0.2);
    addMesh(p2, redPlinthMat, pierCenterX, baseY + 0.5, 0);

    const p3 = trackGeo(new THREE.BoxGeometry(3.68, 0.22, bodyDepth + 0.24));
    normalizeBoxUvs(p3, 0.22);
    addMesh(p3, trimStoneMat, pierCenterX, baseY + 0.77, 0);
  }

  // --- 3. Main Pier Body + Central Archway Facade (ExtrudeGeometry pierced arch) ---
  const facadeShape = new THREE.Shape();
  facadeShape.moveTo(-totalW / 2, baseY + 0.88);
  facadeShape.lineTo(-archHalfW, baseY + 0.88);
  facadeShape.lineTo(-archHalfW, archSpringY);
  facadeShape.absarc(0, archSpringY, archHalfW, Math.PI, 0, true);
  facadeShape.lineTo(archHalfW, baseY + 0.88);
  facadeShape.lineTo(totalW / 2, baseY + 0.88);
  facadeShape.lineTo(totalW / 2, entablatureBaseY);
  facadeShape.lineTo(-totalW / 2, entablatureBaseY);
  facadeShape.closePath();

  const facadeGeo = trackGeo(
    new THREE.ExtrudeGeometry(facadeShape, {
      depth: bodyDepth,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 36,
    }),
  );
  facadeGeo.translate(0, 0, -halfD);
  normalizeBoxUvs(facadeGeo, 0.19);
  addMesh(facadeGeo, sandstoneMat, 0, 0, 0);

  // --- 4. Deep Pitch-Dark Coffered Central Archway Tunnel ---
  // DoubleSide inner tunnel barrel vault so ceiling stays completely solid & dark from inside
  const vaultRadius = archHalfW - 0.04;
  const vaultLen = bodyDepth + 0.16;
  const vaultGeo = trackGeo(
    new THREE.CylinderGeometry(vaultRadius, vaultRadius, vaultLen, 36, 1, true, 0, Math.PI),
  );
  vaultGeo.rotateZ(Math.PI / 2);
  vaultGeo.rotateY(Math.PI / 2);
  addMesh(vaultGeo, darkArchMat, 0, archSpringY, 0, false, false);

  // Inner dark side walls beneath vault springing line
  const innerWallGeo = trackGeo(
    new THREE.PlaneGeometry(vaultLen, archSpringY - (baseY + 0.88)),
  );
  for (const side of [-1, 1]) {
    const iw = new THREE.Mesh(innerWallGeo, darkArchMat);
    iw.position.set(side * (archHalfW - 0.03), (baseY + 0.88 + archSpringY) / 2, 0);
    iw.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    proceduralGroup.add(iw);
  }

  // Deep shadow floor strip inside tunnel passage (zero specular bounce)
  const tunnelFloorGeo = trackGeo(new THREE.PlaneGeometry(archHalfW * 2.02, vaultLen + 1.4));
  tunnelFloorGeo.rotateX(-Math.PI / 2);
  addMesh(tunnelFloorGeo, darkArchMat, 0, baseY + 0.03, 0, false, false);

  // Carved recessed archivolts (front & back moulded rims framing the dark arch)
  const outerArchRingGeo = trackGeo(
    new THREE.TorusGeometry(archHalfW + 0.24, 0.17, 12, 42, Math.PI),
  );
  const innerArchRingGeo = trackGeo(
    new THREE.TorusGeometry(archHalfW + 0.06, 0.09, 10, 42, Math.PI),
  );
  const keystoneGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.72, 0.34));
  normalizeBoxUvs(keystoneGeo, 0.28);

  for (const zSign of [-1, 1]) {
    const zPos = zSign * (halfD + 0.08);
    addMesh(outerArchRingGeo, corniceStoneMat, 0, archSpringY, zPos);
    addMesh(innerArchRingGeo, trimStoneMat, 0, archSpringY, zPos - zSign * 0.02);
    addMesh(keystoneGeo, corniceStoneMat, 0, archSpringY + archHalfW + 0.24, zPos + zSign * 0.06);
  }

  // Coffered interior arch ribs recessed along the vault depth
  const ribGeo = trackGeo(
    new THREE.TorusGeometry(vaultRadius - 0.05, 0.075, 8, 28, Math.PI),
  );
  for (let i = -3; i <= 3; i++) {
    addMesh(ribGeo, archRibMat, 0, archSpringY, i * 0.68, false, false);
  }

  // Solid pitch-black archway shadow baffle when viewed from Scene 1 (scroll < 0.32),
  // fading away completely before the camera enters the tunnel at scroll 0.44 -> 0.70.
  const innerVeilGeo = trackGeo(new THREE.PlaneGeometry(archHalfW * 2.02, archSpringY + archHalfW));
  const innerVeilMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x050303,
      transparent: true,
      opacity: 1.0,
      depthWrite: true,
      side: THREE.DoubleSide,
    }),
  );
  const innerVeil = new THREE.Mesh(innerVeilGeo, innerVeilMat);
  innerVeil.name = 'ArchShadowVeil';
  innerVeil.position.set(0, (archSpringY + archHalfW) / 2 + 0.2, -0.45);
  proceduralGroup.add(innerVeil);

  // --- 5. Recessed Fluted Pilasters & Corner Buttress Piers (Front & Back) ---
  const pilasterOuterGeo = trackGeo(new THREE.BoxGeometry(0.68, 7.12, 0.24));
  const pilasterInnerGeo = trackGeo(new THREE.BoxGeometry(0.48, 6.72, 0.16));
  const panelFrameGeo = trackGeo(new THREE.BoxGeometry(1.55, 5.25, 0.12));
  const impBandGeo = trackGeo(new THREE.BoxGeometry(3.85, 0.24, bodyDepth + 0.44));
  const capBandGeo = trackGeo(new THREE.BoxGeometry(3.75, 0.2, bodyDepth + 0.34));
  normalizeBoxUvs(pilasterOuterGeo, 0.22);
  normalizeBoxUvs(pilasterInnerGeo, 0.22);
  normalizeBoxUvs(panelFrameGeo, 0.22);
  normalizeBoxUvs(impBandGeo, 0.22);
  normalizeBoxUvs(capBandGeo, 0.22);

  for (const side of [-1, 1]) {
    // Horizontal impost molding aligned with arch springline
    addMesh(impBandGeo, corniceStoneMat, side * 4.2, archSpringY, 0);
    // Lower pier stringcourse
    addMesh(capBandGeo, trimStoneMat, side * 4.2, baseY + 1.45, 0);
    // Upper vertical panel framing on outer piers
    for (const zSign of [-1, 1]) {
      const faceZ = zSign * (halfD + 0.08);
      // Outer & inner tall fluted pilasters flanking recessed face
      addMesh(pilasterOuterGeo, corniceStoneMat, side * 5.66, baseY + 4.44, faceZ);
      addMesh(pilasterOuterGeo, corniceStoneMat, side * 2.86, baseY + 4.44, faceZ);
      addMesh(pilasterInnerGeo, trimStoneMat, side * 5.06, baseY + 4.24, faceZ + zSign * 0.02);
      addMesh(pilasterInnerGeo, trimStoneMat, side * 3.44, baseY + 4.24, faceZ + zSign * 0.02);
      // Recessed vertical stone panel
      addMesh(panelFrameGeo, sandstoneMat, side * 4.25, baseY + 3.55, faceZ - zSign * 0.05);
    }

    // Side recessed arched blind portals on the left & right monument flanks
    const sideArchFrame = trackGeo(new THREE.TorusGeometry(1.18, 0.14, 10, 28, Math.PI));
    sideArchFrame.rotateY(Math.PI / 2);
    addMesh(sideArchFrame, corniceStoneMat, side * (totalW / 2 + 0.04), 3.4, 0);

    const sideRecessGeo = trackGeo(new THREE.BoxGeometry(0.18, 2.9, 2.15));
    addMesh(sideRecessGeo, archRibMat, side * (totalW / 2 - 0.01), 2.55, 0, false, true);

    const sideHalfDisc = trackGeo(new THREE.CircleGeometry(1.08, 24, 0, Math.PI));
    sideHalfDisc.rotateY(side === 1 ? Math.PI / 2 : -Math.PI / 2);
    addMesh(sideHalfDisc, archRibMat, side * (totalW / 2 + 0.04), 3.4, 0, false, true);
  }

  // --- 6. Carved Circular Solar Relief Medallions (Spandrels & Attic) ---
  const spandrelMedGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.72, 0.18, 32));
  spandrelMedGeo.rotateX(Math.PI / 2);
  const atticMedGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.66, 0.16, 32));
  atticMedGeo.rotateX(Math.PI / 2);

  for (const zSign of [-1, 1]) {
    for (const side of [-1, 1]) {
      // Lower spandrel medallions above impost line
      addMesh(spandrelMedGeo, medallionMat, side * 4.25, 6.85, zSign * (halfD + 0.11));
      // Attic medallions flanking the central INDIA frieze
      addMesh(atticMedGeo, medallionMat, side * 2.95, 11.42, zSign * (halfD * 0.74 + 0.1));
    }
  }

  // --- 7. Bold Multi-Tier Cornice Entablature + Instanced Dentils/Brackets ---
  const friezeGeo = trackGeo(new THREE.BoxGeometry(totalW + 0.25, 0.82, bodyDepth + 0.34));
  normalizeBoxUvs(friezeGeo, 0.2);
  addMesh(friezeGeo, sandstoneMat, 0, entablatureBaseY + 0.41, 0);

  const lowerMolding = trackGeo(new THREE.BoxGeometry(totalW + 0.56, 0.22, bodyDepth + 0.64));
  normalizeBoxUvs(lowerMolding, 0.22);
  addMesh(lowerMolding, trimStoneMat, 0, entablatureBaseY + 0.12, 0);

  const upperCornice1 = trackGeo(new THREE.BoxGeometry(totalW + 1.05, 0.24, bodyDepth + 1.12));
  normalizeBoxUvs(upperCornice1, 0.22);
  addMesh(upperCornice1, corniceStoneMat, 0, entablatureBaseY + 0.94, 0);

  const upperCornice2 = trackGeo(new THREE.BoxGeometry(totalW + 1.48, 0.28, bodyDepth + 1.56));
  normalizeBoxUvs(upperCornice2, 0.22);
  addMesh(upperCornice2, corniceStoneMat, 0, entablatureBaseY + 1.2, 0);

  // Carved bracket / dentil frieze blocks via InstancedMesh (high detail, single draw call)
  const dentilGeo = trackGeo(new THREE.BoxGeometry(0.19, 0.32, 0.22));
  const dentilXCount = 24;
  const dentilZCount = 9;
  const totalDentils = dentilXCount * 2 + dentilZCount * 2;
  const dentils = new THREE.InstancedMesh(dentilGeo, trimStoneMat, totalDentils);
  dentils.castShadow = castShadows;
  dentils.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let di = 0;
  for (const zSign of [-1, 1]) {
    for (let i = 0; i < dentilXCount; i++) {
      const t = i / (dentilXCount - 1);
      dummy.position.set(
        THREE.MathUtils.lerp(-totalW / 2 - 0.12, totalW / 2 + 0.12, t),
        entablatureBaseY + 0.72,
        zSign * (halfD + 0.28),
      );
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      dentils.setMatrixAt(di++, dummy.matrix);
    }
  }
  for (const xSign of [-1, 1]) {
    for (let i = 0; i < dentilZCount; i++) {
      const t = i / (dentilZCount - 1);
      dummy.position.set(
        xSign * (totalW / 2 + 0.24),
        entablatureBaseY + 0.72,
        THREE.MathUtils.lerp(-halfD + 0.25, halfD - 0.25, t),
      );
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.updateMatrix();
      dentils.setMatrixAt(di++, dummy.matrix);
    }
  }
  dentils.instanceMatrix.needsUpdate = true;
  dentils.computeBoundingSphere();
  proceduralGroup.add(dentils);

  // --- 8. Stepped Attic Crown & Recessed "INDIA" Inscription Frieze ---
  const atticBaseY = entablatureBaseY + 1.34; // 9.79
  const atticTier1 = trackGeo(new THREE.BoxGeometry(10.8, 0.88, bodyDepth * 0.88));
  normalizeBoxUvs(atticTier1, 0.2);
  addMesh(atticTier1, sandstoneMat, 0, atticBaseY + 0.44, 0);

  const atticCap1 = trackGeo(new THREE.BoxGeometry(11.15, 0.2, bodyDepth * 0.92));
  normalizeBoxUvs(atticCap1, 0.22);
  addMesh(atticCap1, corniceStoneMat, 0, atticBaseY + 0.96, 0);

  const atticTier2 = trackGeo(new THREE.BoxGeometry(8.5, 1.56, bodyDepth * 0.74));
  normalizeBoxUvs(atticTier2, 0.2);
  addMesh(atticTier2, sandstoneMat, 0, atticBaseY + 1.82, 0);

  // Side stepped parapet shoulders flanking the upper attic
  for (const side of [-1, 1]) {
    const shoulderGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.82, bodyDepth * 0.66));
    normalizeBoxUvs(shoulderGeo, 0.2);
    addMesh(shoulderGeo, sandstoneMat, side * 4.78, atticBaseY + 1.44, 0);
  }

  // Carved "INDIA" inscription relief panel (front & back of attic tier 2)
  const plaqueGeo = trackGeo(new THREE.BoxGeometry(4.05, 0.96, 0.14));
  for (const zSign of [-1, 1]) {
    const plaque = addMesh(
      plaqueGeo,
      inscriptionMat,
      0,
      atticBaseY + 1.68,
      zSign * (bodyDepth * 0.37 + 0.08),
    );
    if (zSign === -1) plaque.rotation.y = Math.PI;
  }

  const atticCap2 = trackGeo(new THREE.BoxGeometry(8.92, 0.22, bodyDepth * 0.8));
  normalizeBoxUvs(atticCap2, 0.22);
  addMesh(atticCap2, corniceStoneMat, 0, atticBaseY + 2.68, 0);

  // --- 9. Stepped Crown Finial & Low Domed Memorial Bowl ---
  const crownBaseY = atticBaseY + 2.79; // 12.58
  const crownTier = trackGeo(new THREE.BoxGeometry(5.6, 0.42, bodyDepth * 0.56));
  normalizeBoxUvs(crownTier, 0.22);
  addMesh(crownTier, sandstoneMat, 0, crownBaseY + 0.21, 0);

  const domePedestal = trackGeo(new THREE.CylinderGeometry(2.15, 2.38, 0.28, 32));
  addMesh(domePedestal, trimStoneMat, 0, crownBaseY + 0.56, 0);

  const domeCap = trackGeo(
    new THREE.SphereGeometry(2.0, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
  );
  domeCap.scale(1.0, 0.42, 0.82);
  addMesh(domeCap, corniceStoneMat, 0, crownBaseY + 0.62, 0);

  // Subtle top carved memorial finial rim
  const bowlRim = trackGeo(new THREE.TorusGeometry(0.92, 0.09, 10, 32));
  bowlRim.rotateX(Math.PI / 2);
  addMesh(bowlRim, trimStoneMat, 0, crownBaseY + 1.4, 0);

  // Optional GLB drop-in loader (never called or bundled when ASSETS.indiaGateGlb is null)
  let loadedGlbGroup: THREE.Group | null = null;
  let disposed = false;

  const disposeObjectTree = (obj: THREE.Object3D) => {
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry?.dispose();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((mt) => mt?.dispose());
      }
    });
  };

  const loadOptionalGlb = (url: string) => {
    void import('three/examples/jsm/loaders/GLTFLoader.js')
      .then(({ GLTFLoader }) => {
        if (disposed) return;
        const loader = new GLTFLoader();
        loader.load(
          url,
          (gltf) => {
            const model = gltf.scene;
            if (disposed) {
              disposeObjectTree(model);
              return;
            }
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            box.getSize(size);
            const scale = 13.8 / Math.max(size.y, 0.001);
            model.scale.setScalar(scale);
            const center = new THREE.Vector3();
            box.getCenter(center);
            model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
            model.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.castShadow = castShadows;
                child.receiveShadow = true;
              }
            });
            proceduralGroup.visible = false;
            loadedGlbGroup = model;
            root.add(model);
          },
          undefined,
          () => {
            // Keep procedural monument visible seamlessly if optional GLB is unavailable
            proceduralGroup.visible = true;
          },
        );
      })
      .catch(() => {
        // Keep procedural monument visible seamlessly if GLTFLoader fails to load
        proceduralGroup.visible = true;
      });
  };

  return {
    group: root,
    loadOptionalGlb,
    dispose: () => {
      disposed = true;
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      if (loadedGlbGroup) {
        disposeObjectTree(loadedGlbGroup);
        loadedGlbGroup = null;
      }
    },
  };
}
