import * as THREE from 'three';
import type { ProceduralTextureSet } from './proceduralTextures';

export interface SanctuaryBuildResult {
  group: THREE.Group;
  bookPivot: THREE.Group;
  bookHitProxy: THREE.Mesh;
  hoverRing: THREE.Mesh;
  coverMaterial: THREE.MeshStandardMaterial;
  spineMaterial: THREE.MeshStandardMaterial;
  shaftMaterial: THREE.ShaderMaterial;
  dustPoints: THREE.Points;
  floorMaterial: THREE.MeshStandardMaterial;
  chamberBackdropMat: THREE.MeshBasicMaterial;
  update: (elapsed: number, hoverMix: number, lightMix: number, sanctuaryMix: number) => void;
  dispose: () => void;
}

export const SANCTUARY_Z = -22.0;

/**
 * Build the quiet architectural sanctuary chamber positioned behind India Gate:
 * - Dark veined marble neoclassical pedestal (matching load_c306119f.gif)
 * - Floating tilted terracotta-vermilion GranthaPulse book with embossed gold pulse emblem
 * - Top-down additive volumetric amber light cone (soft vertical + radial fade shader)
 * - Drifting golden dust motes with circular alpha sprite
 */
export function buildSanctuary(
  textures: ProceduralTextureSet,
  castShadows: boolean,
): SanctuaryBuildResult {
  const group = new THREE.Group();
  group.name = 'SanctuaryChamber';
  group.position.set(0, 0, SANCTUARY_Z);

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

  // --- 1. Subtle Architectural Sanctuary Floor & Quiet Curved Backdrop ---
  const floorGeo = trackGeo(new THREE.CylinderGeometry(11.5, 11.5, 0.16, 64));
  const floorMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a130e,
      roughness: 0.78,
      metalness: 0.06,
      envMapIntensity: 0.16,
      transparent: true,
      opacity: 0.0,
    }),
  );
  const floor = new THREE.Mesh(floorGeo, floorMaterial);
  floor.position.y = -0.08;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle curved sanctuary alcove backdrop (deep atmospheric wall behind pedestal)
  const backdropGeo = trackGeo(
    new THREE.CylinderGeometry(12.2, 12.2, 16, 48, 1, true, Math.PI * 0.52, Math.PI * 0.96),
  );
  const chamberBackdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x110b08,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.0,
    }),
  );
  const backdrop = new THREE.Mesh(backdropGeo, chamberBackdropMat);
  backdrop.position.set(0, 6.2, -1.0);
  group.add(backdrop);

  // Soft contact shadow directly under marble pedestal
  const pedShadowGeo = trackGeo(new THREE.PlaneGeometry(4.4, 4.4));
  pedShadowGeo.rotateX(-Math.PI / 2);
  const pedShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
  const pedShadow = new THREE.Mesh(pedShadowGeo, pedShadowMat);
  pedShadow.position.y = 0.015;
  group.add(pedShadow);

  // --- 2. Dark Veined Marble Pedestal (matching load_c306119f.gif silhouette) ---
  const marbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.marbleMap,
      bumpMap: textures.marbleBump,
      bumpScale: 0.02,
      roughnessMap: textures.marbleRoughness,
      roughness: 0.24,
      metalness: 0.14,
      envMapIntensity: 1.15,
    }),
  );

  const marbleTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26221e,
      map: textures.marbleMap,
      roughness: 0.18,
      metalness: 0.22,
      envMapIntensity: 1.25,
    }),
  );

  const pedestal = new THREE.Group();
  pedestal.name = 'MarblePedestal';
  group.add(pedestal);

  // Stepped square plinth foot
  const foot1 = trackGeo(new THREE.BoxGeometry(2.15, 0.18, 2.15));
  const foot1Mesh = new THREE.Mesh(foot1, marbleMat);
  foot1Mesh.position.y = 0.09;
  foot1Mesh.castShadow = castShadows;
  foot1Mesh.receiveShadow = true;
  pedestal.add(foot1Mesh);

  const foot2 = trackGeo(new THREE.BoxGeometry(1.72, 0.16, 1.72));
  const foot2Mesh = new THREE.Mesh(foot2, marbleTrimMat);
  foot2Mesh.position.y = 0.26;
  foot2Mesh.castShadow = castShadows;
  foot2Mesh.receiveShadow = true;
  pedestal.add(foot2Mesh);

  // Concave swept neoclassical pedestal shaft (LatheGeometry matching GIF neck curve)
  const shaftProfile = [
    new THREE.Vector2(0.0, 0.34),
    new THREE.Vector2(0.76, 0.34),
    new THREE.Vector2(0.74, 0.44),
    new THREE.Vector2(0.62, 0.62),
    new THREE.Vector2(0.56, 0.92),
    new THREE.Vector2(0.59, 1.18),
    new THREE.Vector2(0.72, 1.38),
    new THREE.Vector2(0.92, 1.52),
    new THREE.Vector2(0.96, 1.58),
    new THREE.Vector2(0.0, 1.58),
  ];
  const pedShaftGeo = trackGeo(new THREE.LatheGeometry(shaftProfile, 48));
  pedShaftGeo.computeVertexNormals();
  const pedShaft = new THREE.Mesh(pedShaftGeo, marbleMat);
  pedShaft.castShadow = castShadows;
  pedShaft.receiveShadow = true;
  pedestal.add(pedShaft);

  // Subtle recessed dark-brass collar band on capital neck
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0a254,
      roughness: 0.28,
      metalness: 0.88,
      envMapIntensity: 1.2,
    }),
  );
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.016, 10, 48));
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, brassMat);
  collar.position.y = 1.24;
  pedestal.add(collar);

  // Beveled dark veined marble capital slab (top surface at y = 1.72)
  const capShape = new THREE.Shape();
  const cw = 1.02;
  const cr = 0.04;
  capShape.moveTo(-cw + cr, -cw);
  capShape.lineTo(cw - cr, -cw);
  capShape.quadraticCurveTo(cw, -cw, cw, -cw + cr);
  capShape.lineTo(cw, cw - cr);
  capShape.quadraticCurveTo(cw, cw, cw - cr, cw);
  capShape.lineTo(-cw + cr, cw);
  capShape.quadraticCurveTo(-cw, cw, -cw, cw - cr);
  capShape.lineTo(-cw, -cw + cr);
  capShape.quadraticCurveTo(-cw, -cw, -cw + cr, -cw);

  const capGeo = trackGeo(
    new THREE.ExtrudeGeometry(capShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    }),
  );
  capGeo.rotateX(Math.PI / 2);
  const capMesh = new THREE.Mesh(capGeo, marbleTrimMat);
  capMesh.position.y = 1.72;
  capMesh.castShadow = castShadows;
  capMesh.receiveShadow = true;
  pedestal.add(capMesh);

  // --- 3. Floating Pointer Ring Feedback directly above capital (fades in on hover) ---
  const ringGeo = trackGeo(new THREE.RingGeometry(0.95, 1.01, 64));
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe6b664,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const hoverRing = new THREE.Mesh(ringGeo, ringMat);
  hoverRing.position.y = 1.76;
  group.add(hoverRing);

  // Soft cast shadow ellipse on top of marble capital beneath floating book
  const bookShadowGeo = trackGeo(new THREE.PlaneGeometry(1.9, 1.9));
  bookShadowGeo.rotateX(-Math.PI / 2);
  const bookShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  const bookShadow = new THREE.Mesh(bookShadowGeo, bookShadowMat);
  bookShadow.position.y = 1.755;
  group.add(bookShadow);

  // --- 4. Floating GranthaPulse Book (Composite multi-part group matching load_c306119f.gif) ---
  const bookPivot = new THREE.Group();
  bookPivot.name = 'GranthaPulseBook';
  bookPivot.position.set(0, 2.42, 0);
  // Dynamic sculptural tilt showcasing front cover, raised gold spine & cream page block
  bookPivot.rotation.set(0.48, -0.34, 0.14);
  group.add(bookPivot);

  const bookW = 1.48;
  const bookH = 2.02;
  const bookThick = 0.28;
  const boardThick = 0.044;

  const leatherEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8f3a1f,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  const coverMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4e4d4,
      map: textures.bookCoverMap,
      bumpMap: textures.bookCoverBump,
      bumpScale: 0.022,
      roughnessMap: textures.bookCoverRoughness,
      roughness: 0.9,
      metalness: 0.28,
      emissive: new THREE.Color(0xffbe5a),
      emissiveMap: textures.bookCoverEmissive,
      emissiveIntensity: 0.82,
      envMapIntensity: 0.45,
    }),
  );

  const spineMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.bookSpineMap,
      bumpMap: textures.bookSpineBump,
      bumpScale: 0.024,
      roughness: 0.74,
      metalness: 0.2,
      emissive: new THREE.Color(0xe6a84c),
      emissiveMap: textures.bookSpineEmissive,
      emissiveIntensity: 0.3,
    }),
  );

  const pageEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.bookPagesMap,
      bumpMap: textures.bookPagesBump,
      bumpScale: 0.014,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );

  // Inner book mesh oriented so front cover faces +Y/-Z angled toward the arriving camera
  const bookBody = new THREE.Group();
  // Rotate so front cover is on top facing upward and slightly toward camera (+Z)
  bookBody.rotation.set(-Math.PI / 2, 0, 0);
  bookPivot.add(bookBody);

  // Front board (multi-material: leather edges + embossed gold front face)
  const frontBoardGeo = trackGeo(new THREE.BoxGeometry(bookW, bookH, boardThick));
  const frontBoard = new THREE.Mesh(frontBoardGeo, [
    leatherEdgeMat,
    leatherEdgeMat,
    leatherEdgeMat,
    leatherEdgeMat,
    coverMaterial,
    leatherEdgeMat,
  ]);
  frontBoard.position.z = bookThick / 2 - boardThick / 2;
  frontBoard.castShadow = castShadows;
  frontBoard.receiveShadow = true;
  bookBody.add(frontBoard);

  // Back board
  const backBoardGeo = trackGeo(new THREE.BoxGeometry(bookW, bookH, boardThick));
  const backBoard = new THREE.Mesh(backBoardGeo, leatherEdgeMat);
  backBoard.position.z = -bookThick / 2 + boardThick / 2;
  backBoard.castShadow = castShadows;
  backBoard.receiveShadow = true;
  bookBody.add(backBoard);

  // Recessed cream page block
  const pageBlockGeo = trackGeo(
    new THREE.BoxGeometry(bookW - 0.08, bookH - 0.1, bookThick - boardThick * 2 + 0.008),
  );
  const pageBlock = new THREE.Mesh(pageBlockGeo, pageEdgeMat);
  pageBlock.position.set(0.02, 0, 0);
  pageBlock.receiveShadow = true;
  bookBody.add(pageBlock);

  // Rounded terracotta leather spine along -X edge
  const spineGeo = trackGeo(
    new THREE.CylinderGeometry(bookThick / 2, bookThick / 2, bookH + 0.01, 20, 1, false, 0, Math.PI),
  );
  // Orient curved outer arc toward -X
  spineGeo.rotateZ(Math.PI);
  spineGeo.rotateY(Math.PI / 2);
  const spineMesh = new THREE.Mesh(spineGeo, spineMaterial);
  spineMesh.position.set(-bookW / 2 + 0.01, 0, 0);
  spineMesh.castShadow = castShadows;
  bookBody.add(spineMesh);

  // Subtle brass corner protector caps on the outer (+X) corners of the front cover
  const cornerCapGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.11, boardThick + 0.012));
  for (const ySign of [-1, 1]) {
    const cap = new THREE.Mesh(cornerCapGeo, brassMat);
    cap.position.set(bookW / 2 - 0.04, ySign * (bookH / 2 - 0.04), bookThick / 2 - boardThick / 2);
    bookBody.add(cap);
  }

  // Simplified invisible hit proxy box slightly larger than book for effortless hover/click
  const hitProxyGeo = trackGeo(new THREE.BoxGeometry(bookW * 1.24, bookH * 1.2, bookThick * 2.2));
  const hitProxyMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
  const bookHitProxy = new THREE.Mesh(hitProxyGeo, hitProxyMat);
  bookHitProxy.name = 'GranthaPulseBookHitProxy';
  bookBody.add(bookHitProxy);

  // --- 5. Volumetric Top-Down Amber Light Cone (AdditiveBlending ShaderMaterial) ---
  const shaftGeo = trackGeo(new THREE.CylinderGeometry(0.95, 4.9, 10.6, 48, 1, true));
  const shaftMaterial = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0xf5ba6a) },
        uIntensity: { value: 0.24 },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          // Smooth radial edge fade so cone never shows hard cylinder silhouettes
          float edgeFade = pow(abs(dot(vNormalView, viewDir)), 1.65);
          // Soft vertical attenuation from skylight source down to pedestal floor
          float vertFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
          float shimmer = 0.94 + 0.06 * sin(uTime * 0.8 + vUv.y * 5.0);
          float alpha = edgeFade * vertFade * uIntensity * shimmer;
          gl_FragColor = vec4(uColor * alpha * 1.4, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  const lightShaft = new THREE.Mesh(shaftGeo, shaftMaterial);
  lightShaft.position.set(0, 5.2, 0.15);
  group.add(lightShaft);

  // --- 6. Floating Golden Dust Motes inside the Light Shaft ---
  const dustCount = 140;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount * 3);
  let s = 88123;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < dustCount; i++) {
    const r = Math.sqrt(rand()) * 4.4;
    const angle = rand() * Math.PI * 2;
    const y = 0.5 + rand() * 7.8;
    dustPositions[i * 3] = Math.cos(angle) * r;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = Math.sin(angle) * r;
    dustSeeds[i * 3] = y;
    dustSeeds[i * 3 + 1] = rand() * Math.PI * 2;
    dustSeeds[i * 3 + 2] = 0.25 + rand() * 0.55;
  }

  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: textures.dustSprite,
      color: 0xffd78c,
      size: 0.11,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  const darkChamberCol = new THREE.Color(0x110a07);
  const lightChamberCol = new THREE.Color(0x7c5d46);
  const darkFloorCol = new THREE.Color(0x140e0a);
  const lightFloorCol = new THREE.Color(0x523e2e);

  const update = (elapsed: number, hoverMix: number, lightMix: number, sanctuaryMix: number) => {
    // Gentle weightless levitation + magnetic hover lift
    const idleBob = Math.sin(elapsed * 1.15) * 0.085;
    bookPivot.position.y = 2.42 + idleBob + hoverMix * 0.24;
    bookPivot.rotation.x = 0.48 + Math.sin(elapsed * 0.72) * 0.045 - hoverMix * 0.1;
    bookPivot.rotation.y = -0.34 + Math.sin(elapsed * 0.5) * 0.07 + hoverMix * 0.08;
    bookPivot.rotation.z = 0.14 + Math.cos(elapsed * 0.65) * 0.025;

    // Breathing gold waveform emission + brighter hover glow
    const pulse = 0.72 + 0.22 * Math.sin(elapsed * 2.1);
    coverMaterial.emissiveIntensity = pulse + hoverMix * 1.25;
    spineMaterial.emissiveIntensity = 0.3 + hoverMix * 0.48;

    // Soft hover ring feedback expanding around marble capital
    const ringScale = 0.96 + hoverMix * 0.16 + Math.sin(elapsed * 2.2) * 0.02 * hoverMix;
    hoverRing.scale.set(ringScale, ringScale, 1);
    ringMat.opacity = hoverMix * 0.62;

    // Book shadow gently softens as book lifts
    bookShadowMat.opacity = 0.52 - idleBob * 0.6 - hoverMix * 0.14;
    const shScale = 1 + hoverMix * 0.16;
    bookShadow.scale.set(shScale, shScale, 1);

    // Volumetric shaft warms & intensifies cleanly inside sanctuary
    shaftMaterial.uniforms.uTime.value = elapsed;
    const targetIntensity =
      (0.24 + (1 - lightMix) * 0.1 + hoverMix * 0.08) * (0.0 + 1.0 * sanctuaryMix);
    shaftMaterial.uniforms.uIntensity.value = targetIntensity;

    // Smooth fade-in of sanctuary chamber floor & alcove wall only as camera enters
    floorMaterial.opacity = sanctuaryMix;
    floorMaterial.color.copy(darkFloorCol).lerp(lightFloorCol, lightMix);
    chamberBackdropMat.opacity = sanctuaryMix * THREE.MathUtils.lerp(0.95, 0.88, lightMix);
    chamberBackdropMat.color.copy(darkChamberCol).lerp(lightChamberCol, lightMix);
    pedShadowMat.opacity = 0.58 * sanctuaryMix;

    // Drift golden dust motes lazily
    const posAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < dustCount; i++) {
      const baseY = dustSeeds[i * 3];
      const phase = dustSeeds[i * 3 + 1];
      const speed = dustSeeds[i * 3 + 2];
      const driftY = baseY + ((elapsed * speed * 0.22 + phase) % 1.4) - 0.7;
      posAttr.setY(i, driftY);
    }
    posAttr.needsUpdate = true;
    dustMat.opacity = sanctuaryMix * THREE.MathUtils.lerp(0.92, 0.78, lightMix);
  };

  return {
    group,
    bookPivot,
    bookHitProxy,
    hoverRing,
    coverMaterial,
    spineMaterial,
    shaftMaterial,
    dustPoints,
    floorMaterial,
    chamberBackdropMat,
    update,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
