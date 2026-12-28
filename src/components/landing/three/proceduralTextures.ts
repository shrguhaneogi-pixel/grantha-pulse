import * as THREE from 'three';

/** Deterministic PRNG for reproducible procedural stone, marble & leather grain. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ProceduralTextureSet {
  sandstoneMap: THREE.CanvasTexture;
  sandstoneBump: THREE.CanvasTexture;
  sandstoneRoughness: THREE.CanvasTexture;
  redStoneMap: THREE.CanvasTexture;
  redStoneBump: THREE.CanvasTexture;
  medallionMap: THREE.CanvasTexture;
  medallionBump: THREE.CanvasTexture;
  inscriptionMap: THREE.CanvasTexture;
  inscriptionBump: THREE.CanvasTexture;
  marbleMap: THREE.CanvasTexture;
  marbleBump: THREE.CanvasTexture;
  marbleRoughness: THREE.CanvasTexture;
  bookCoverMap: THREE.CanvasTexture;
  bookCoverBump: THREE.CanvasTexture;
  bookCoverRoughness: THREE.CanvasTexture;
  bookCoverEmissive: THREE.CanvasTexture;
  bookSpineMap: THREE.CanvasTexture;
  bookSpineBump: THREE.CanvasTexture;
  bookSpineEmissive: THREE.CanvasTexture;
  bookPagesMap: THREE.CanvasTexture;
  bookPagesBump: THREE.CanvasTexture;
  dustSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

function createSandstoneTextures(
  anisotropy: number,
  basePalette: [number, number, number][],
  mortarRgb: [number, number, number],
  seed: number,
  rows: number,
  cols: number,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture; roughness: THREE.CanvasTexture } {
  const size = 512;
  const rand = mulberry32(seed);
  const [cCol, xCol] = makeCanvas(size, size);
  const [cBmp, xBmp] = makeCanvas(size, size);
  const [cRgh, xRgh] = makeCanvas(size, size);

  xCol.fillStyle = `rgb(${mortarRgb[0]},${mortarRgb[1]},${mortarRgb[2]})`;
  xCol.fillRect(0, 0, size, size);
  xBmp.fillStyle = 'rgb(70,70,70)';
  xBmp.fillRect(0, 0, size, size);
  xRgh.fillStyle = 'rgb(232,232,232)';
  xRgh.fillRect(0, 0, size, size);

  const rowH = size / rows;
  const joint = 2.2;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (size / (cols * 2)) + (rand() - 0.5) * 8;
    const baseW = size / cols;
    // Draw extra wrapped blocks to ensure clean horizontal tiling
    for (let c = -1; c <= cols + 1; c++) {
      const x = c * baseW + offset;
      const y = r * rowH;
      const w = baseW - joint;
      const h = rowH - joint;

      const pal = basePalette[Math.floor(rand() * basePalette.length)];
      const shift = Math.floor((rand() - 0.5) * 20);
      const red = Math.min(255, Math.max(0, pal[0] + shift));
      const grn = Math.min(255, Math.max(0, pal[1] + Math.floor(shift * 0.85)));
      const blu = Math.min(255, Math.max(0, pal[2] + Math.floor(shift * 0.65)));

      xCol.fillStyle = `rgb(${red},${grn},${blu})`;
      xCol.fillRect(x, y, w, h);

      // Subtle top bevel & lower darkening per carved ashlar block
      const grad = xCol.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, 'rgba(255,244,220,0.12)');
      grad.addColorStop(0.55, 'rgba(255,244,220,0.0)');
      grad.addColorStop(1, 'rgba(65,38,20,0.14)');
      xCol.fillStyle = grad;
      xCol.fillRect(x, y, w, h);

      const bv = 152 + Math.floor((rand() - 0.5) * 34);
      xBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      xBmp.fillRect(x, y, w, h);

      // Roughness variation: weathered Agra sandstone matte range 0.78 - 0.93
      const rv = 198 + Math.floor((rand() - 0.5) * 34);
      xRgh.fillStyle = `rgb(${rv},${rv},${rv})`;
      xRgh.fillRect(x, y, w, h);
    }
  }

  // Sedimentary fine grain & weathering flecks
  for (let i = 0; i < 4200; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pw = 1 + rand() * 3.5;
    const ph = 1 + rand() * 1.4;
    const dark = rand() > 0.45;
    xCol.fillStyle = dark ? 'rgba(84,48,24,0.08)' : 'rgba(255,240,210,0.07)';
    xCol.fillRect(px, py, pw, ph);
    xBmp.fillStyle = dark ? 'rgba(95,95,95,0.18)' : 'rgba(218,218,218,0.14)';
    xBmp.fillRect(px, py, pw, ph);
  }

  // Subtle horizontal sedimentary banding streaks
  for (let i = 0; i < 65; i++) {
    const py = rand() * size;
    const ph = 1.5 + rand() * 4;
    xCol.fillStyle =
      rand() > 0.5 ? 'rgba(138,88,52,0.045)' : 'rgba(255,232,196,0.04)';
    xCol.fillRect(0, py, size, ph);
  }

  const map = configureTexture(cCol, true, anisotropy, 2, 2);
  const bump = configureTexture(cBmp, false, anisotropy, 2, 2);
  const roughness = configureTexture(cRgh, false, anisotropy, 2, 2);
  return { map, bump, roughness };
}

function createMedallionTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const [cCol, xCol] = makeCanvas(size, size);
  const [cBmp, xBmp] = makeCanvas(size, size);

  xCol.fillStyle = '#cfac82';
  xCol.fillRect(0, 0, size, size);
  xBmp.fillStyle = '#8a8a8a';
  xBmp.fillRect(0, 0, size, size);

  // Outer carved recess ring
  const drawRing = (r: number, lw: number, col: string, bmp: string) => {
    xCol.strokeStyle = col;
    xCol.lineWidth = lw;
    xCol.beginPath();
    xCol.arc(cx, cy, r, 0, Math.PI * 2);
    xCol.stroke();
    xBmp.strokeStyle = bmp;
    xBmp.lineWidth = lw;
    xBmp.beginPath();
    xBmp.arc(cx, cy, r, 0, Math.PI * 2);
    xBmp.stroke();
  };

  drawRing(116, 10, '#a07d56', '#3d3d3d');
  drawRing(104, 14, '#e0c29a', '#dadada');
  drawRing(86, 6, '#9c7850', '#484848');
  drawRing(68, 5, '#c6a277', '#b4b4b4');

  // Subtle carved sunburst petals
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    xCol.save();
    xCol.translate(cx, cy);
    xCol.rotate(a);
    xCol.fillStyle = i % 2 === 0 ? '#dfc095' : '#b99368';
    xCol.beginPath();
    xCol.moveTo(0, -18);
    xCol.quadraticCurveTo(9, -46, 0, -82);
    xCol.quadraticCurveTo(-9, -46, 0, -18);
    xCol.fill();
    xCol.restore();

    xBmp.save();
    xBmp.translate(cx, cy);
    xBmp.rotate(a);
    xBmp.fillStyle = i % 2 === 0 ? '#e4e4e4' : '#a8a8a8';
    xBmp.beginPath();
    xBmp.moveTo(0, -18);
    xBmp.quadraticCurveTo(9, -46, 0, -82);
    xBmp.quadraticCurveTo(-9, -46, 0, -18);
    xBmp.fill();
    xBmp.restore();
  }

  // Central rosette boss
  const grad = xCol.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 24);
  grad.addColorStop(0, '#ead0aa');
  grad.addColorStop(1, '#a9855e');
  xCol.fillStyle = grad;
  xCol.beginPath();
  xCol.arc(cx, cy, 22, 0, Math.PI * 2);
  xCol.fill();

  const bGrad = xBmp.createRadialGradient(cx, cy, 2, cx, cy, 24);
  bGrad.addColorStop(0, '#ffffff');
  bGrad.addColorStop(1, '#707070');
  xBmp.fillStyle = bGrad;
  xBmp.beginPath();
  xBmp.arc(cx, cy, 22, 0, Math.PI * 2);
  xBmp.fill();

  return {
    map: configureTexture(cCol, true, anisotropy),
    bump: configureTexture(cBmp, false, anisotropy),
  };
}

function createInscriptionTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 256;
  const rand = mulberry32(991);
  const [cCol, xCol] = makeCanvas(w, h);
  const [cBmp, xBmp] = makeCanvas(w, h);

  // Warm carved frieze stone backing
  xCol.fillStyle = '#d3b289';
  xCol.fillRect(0, 0, w, h);
  xBmp.fillStyle = '#a0a0a0';
  xBmp.fillRect(0, 0, w, h);

  // Ashlar joint lines across frieze
  xCol.strokeStyle = 'rgba(110,74,42,0.28)';
  xCol.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    const gx = (w / 8) * i;
    xCol.beginPath();
    xCol.moveTo(gx, 0);
    xCol.lineTo(gx, h);
    xCol.stroke();
  }
  for (let j = 1; j < 4; j++) {
    const gy = (h / 4) * j;
    xCol.beginPath();
    xCol.moveTo(0, gy);
    xCol.lineTo(w, gy);
    xCol.stroke();
  }

  for (let i = 0; i < 1800; i++) {
    const px = rand() * w;
    const py = rand() * h;
    xCol.fillStyle = rand() > 0.5 ? 'rgba(92,58,30,0.08)' : 'rgba(255,244,220,0.08)';
    xCol.fillRect(px, py, 2.5, 1.5);
  }

  // Carved Roman incised border
  xCol.strokeStyle = '#99734c';
  xCol.lineWidth = 6;
  xCol.strokeRect(18, 18, w - 36, h - 36);
  xBmp.strokeStyle = '#404040';
  xBmp.lineWidth = 7;
  xBmp.strokeRect(18, 18, w - 36, h - 36);

  // Subtle carved relief inscription (architectural landmark texture detail)
  const label = 'I N D I A';
  xCol.font = '600 108px "Cormorant Garamond", Georgia, serif';
  xCol.textAlign = 'center';
  xCol.textBaseline = 'middle';
  // Shadow recess
  xCol.fillStyle = 'rgba(72,44,22,0.52)';
  xCol.fillText(label, w / 2 - 2, h / 2 - 2);
  // Lit lip
  xCol.fillStyle = 'rgba(246,228,196,0.45)';
  xCol.fillText(label, w / 2 + 2, h / 2 + 3);
  // Main incised groove
  xCol.fillStyle = '#8b6540';
  xCol.fillText(label, w / 2, h / 2);

  xBmp.font = '600 108px "Cormorant Garamond", Georgia, serif';
  xBmp.textAlign = 'center';
  xBmp.textBaseline = 'middle';
  xBmp.fillStyle = '#242424';
  xBmp.fillText(label, w / 2, h / 2);

  return {
    map: configureTexture(cCol, true, anisotropy),
    bump: configureTexture(cBmp, false, anisotropy),
  };
}

function createDarkMarbleTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = mulberry32(4217);
  const [cCol, xCol] = makeCanvas(size, size);
  const [cBmp, xBmp] = makeCanvas(size, size);
  const [cRgh, xRgh] = makeCanvas(size, size);

  // Deep obsidian-charcoal marble base matching load_c306119f.gif
  const bg = xCol.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#181614');
  bg.addColorStop(0.45, '#25211d');
  bg.addColorStop(1, '#141210');
  xCol.fillStyle = bg;
  xCol.fillRect(0, 0, size, size);

  xBmp.fillStyle = '#909090';
  xBmp.fillRect(0, 0, size, size);

  // Polished dark marble: low roughness (0.14 - 0.30)
  xRgh.fillStyle = '#383838';
  xRgh.fillRect(0, 0, size, size);

  // Soft cloudy mineral mottling
  for (let i = 0; i < 42; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 40 + rand() * 95;
    const g = xCol.createRadialGradient(px, py, 2, px, py, r);
    g.addColorStop(0, 'rgba(68,62,56,0.14)');
    g.addColorStop(1, 'rgba(20,18,16,0)');
    xCol.fillStyle = g;
    xCol.fillRect(px - r, py - r, r * 2, r * 2);
  }

  // Flowing pale ivory & warm bronze mineral veins
  const drawVein = (
    startX: number,
    startY: number,
    angle: number,
    width: number,
    alpha: number,
    color: string,
  ) => {
    let x = startX;
    let y = startY;
    let a = angle;
    xCol.beginPath();
    xCol.moveTo(x, y);
    xBmp.beginPath();
    xBmp.moveTo(x, y);
    xRgh.beginPath();
    xRgh.moveTo(x, y);

    const steps = 42;
    for (let s = 0; s < steps; s++) {
      a += (rand() - 0.5) * 0.48;
      x += Math.cos(a) * (10 + rand() * 10);
      y += Math.sin(a) * (10 + rand() * 10);
      xCol.lineTo(x, y);
      xBmp.lineTo(x, y);
      xRgh.lineTo(x, y);
    }

    xCol.strokeStyle = color.replace('ALPHA', alpha.toFixed(3));
    xCol.lineWidth = width;
    xCol.lineCap = 'round';
    xCol.lineJoin = 'round';
    xCol.stroke();

    xBmp.strokeStyle = 'rgba(195,195,195,0.22)';
    xBmp.lineWidth = width * 0.9;
    xBmp.stroke();

    xRgh.strokeStyle = 'rgba(120,120,120,0.45)';
    xRgh.lineWidth = width * 1.1;
    xRgh.stroke();
  };

  for (let i = 0; i < 16; i++) {
    drawVein(
      rand() * size,
      rand() * size,
      (rand() - 0.5) * Math.PI,
      0.7 + rand() * 2.1,
      0.16 + rand() * 0.28,
      'rgba(218,210,196,ALPHA)',
    );
  }
  for (let i = 0; i < 10; i++) {
    drawVein(
      rand() * size,
      rand() * size,
      rand() * Math.PI * 2,
      0.5 + rand() * 1.3,
      0.12 + rand() * 0.18,
      'rgba(186,148,108,ALPHA)',
    );
  }

  return {
    map: configureTexture(cCol, true, anisotropy, 1, 1),
    bump: configureTexture(cBmp, false, anisotropy, 1, 1),
    roughness: configureTexture(cRgh, false, anisotropy, 1, 1),
  };
}

function drawCornerFiligree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: number,
  sy: number,
  color: string,
  lineWidth = 2.6,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Inner L-brace scroll
  ctx.beginPath();
  ctx.moveTo(8, 128);
  ctx.quadraticCurveTo(14, 72, 46, 46);
  ctx.quadraticCurveTo(72, 14, 128, 8);
  ctx.stroke();

  // Secondary parallel arabesque curve
  ctx.beginPath();
  ctx.moveTo(16, 98);
  ctx.bezierCurveTo(22, 58, 58, 22, 98, 16);
  ctx.stroke();

  // Diagonal floral spear toward center
  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.lineTo(84, 84);
  ctx.stroke();

  // Twin side tendrils & teardrop leaves
  const leaves: [number, number, number, number][] = [
    [38, 38, 0.78, 16],
    [58, 24, 0.35, 13],
    [24, 58, 1.22, 13],
    [76, 18, 0.18, 11],
    [18, 76, 1.38, 11],
    [68, 68, 0.78, 12],
  ];
  for (const [lx, ly, rot, len] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0);
    ctx.quadraticCurveTo(len * 0.45, len * 0.42, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  // Tiny decorative spirals
  ctx.beginPath();
  ctx.arc(32, 90, 6, 0, Math.PI * 1.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(90, 32, 6, -Math.PI * 0.6, Math.PI * 1.0);
  ctx.stroke();

  ctx.restore();
}

function drawPulseEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  span: number,
  color: string,
  lineWidth: number,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // ECG / GranthaPulse calligraphic waveform matching load_c306119f.gif
  const pts: [number, number][] = [
    [-0.5, 0],
    [-0.27, 0],
    [-0.2, -0.055],
    [-0.14, 0.04],
    [-0.085, -0.22],
    [-0.015, 0.25],
    [0.055, -0.34],
    [0.125, 0.16],
    [0.185, -0.06],
    [0.24, 0.025],
    [0.29, 0],
    [0.5, 0],
  ];

  ctx.beginPath();
  pts.forEach(([nx, ny], idx) => {
    const px = cx + nx * span;
    const py = cy + ny * span * 0.85;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();
}

function createBookCoverTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 1408;
  const rand = mulberry32(7331);
  const [cCol, xCol] = makeCanvas(w, h);
  const [cBmp, xBmp] = makeCanvas(w, h);
  const [cRgh, xRgh] = makeCanvas(w, h);
  const [cEmi, xEmi] = makeCanvas(w, h);

  // Rich terracotta-vermilion leather cover (#A64B2A) with warm studio vignette
  const grad = xCol.createRadialGradient(w * 0.42, h * 0.36, 80, w * 0.5, h * 0.5, h * 0.68);
  grad.addColorStop(0, '#ba5b37');
  grad.addColorStop(0.55, '#a64b2a');
  grad.addColorStop(1, '#7a3119');
  xCol.fillStyle = grad;
  xCol.fillRect(0, 0, w, h);

  xBmp.fillStyle = '#888888';
  xBmp.fillRect(0, 0, w, h);
  xRgh.fillStyle = '#c8c8c8'; // matte pebbled leather ~0.78 roughness
  xRgh.fillRect(0, 0, w, h);
  xEmi.fillStyle = '#000000';
  xEmi.fillRect(0, 0, w, h);

  // Pebbled fine leather grain
  for (let i = 0; i < 18000; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const pr = 0.8 + rand() * 1.9;
    const bright = rand() > 0.5;
    xCol.fillStyle = bright ? 'rgba(225,140,95,0.065)' : 'rgba(52,18,8,0.08)';
    xCol.fillRect(px, py, pr, pr);
    xBmp.fillStyle = bright ? 'rgba(175,175,175,0.22)' : 'rgba(85,85,85,0.22)';
    xBmp.fillRect(px, py, pr, pr);
  }

  // Spine hinge crease shadow along left edge
  const crease = xCol.createLinearGradient(0, 0, 92, 0);
  crease.addColorStop(0, 'rgba(42,14,6,0.48)');
  crease.addColorStop(0.45, 'rgba(42,14,6,0.16)');
  crease.addColorStop(0.58, 'rgba(255,190,145,0.08)');
  crease.addColorStop(1, 'rgba(0,0,0,0)');
  xCol.fillStyle = crease;
  xCol.fillRect(0, 0, 92, h);

  // Gold foil double border frame
  const gold = '#e5bd6c';
  const goldDark = '#b88a3a';
  const padO = 58;
  const padI = 74;

  // Outer thick gold rule + inner delicate rule
  xCol.strokeStyle = goldDark;
  xCol.lineWidth = 10;
  xCol.strokeRect(padO, padO, w - padO * 2, h - padO * 2);
  xCol.strokeStyle = gold;
  xCol.lineWidth = 6;
  xCol.strokeRect(padO, padO, w - padO * 2, h - padO * 2);
  xCol.lineWidth = 2.6;
  xCol.strokeRect(padI, padI, w - padI * 2, h - padI * 2);

  // Metallic smooth roughness & embossed bump for gold border
  xBmp.strokeStyle = '#ececec';
  xBmp.lineWidth = 8;
  xBmp.strokeRect(padO, padO, w - padO * 2, h - padO * 2);
  xBmp.lineWidth = 3;
  xBmp.strokeRect(padI, padI, w - padI * 2, h - padI * 2);

  xRgh.strokeStyle = '#363636';
  xRgh.lineWidth = 10;
  xRgh.strokeRect(padO, padO, w - padO * 2, h - padO * 2);
  xRgh.lineWidth = 4;
  xRgh.strokeRect(padI, padI, w - padI * 2, h - padI * 2);

  // Ornate gold corner filigree on all 4 corners
  const cX = padI + 6;
  const cY = padI + 6;
  const corners: [number, number, number, number][] = [
    [cX, cY, 1, 1],
    [w - cX, cY, -1, 1],
    [cX, h - cY, 1, -1],
    [w - cX, h - cY, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    drawCornerFiligree(xCol, cx, cy, sx, sy, gold, 3.0);
    drawCornerFiligree(xBmp, cx, cy, sx, sy, '#f4f4f4', 3.4);
    drawCornerFiligree(xRgh, cx, cy, sx, sy, '#343434', 3.6);
    drawCornerFiligree(xEmi, cx, cy, sx, sy, '#4a3210', 2.6);
  }

  // Soft gold foil shimmer on border in emissive map
  xEmi.strokeStyle = '#3a270d';
  xEmi.lineWidth = 3;
  xEmi.strokeRect(padO, padO, w - padO * 2, h - padO * 2);

  // Centered luminous gold pulse / waveform emblem
  const pulseSpan = w * 0.56;
  // Soft warm glow halo behind the waveform in emissive map
  xEmi.save();
  xEmi.shadowColor = '#ffb954';
  xEmi.shadowBlur = 40;
  drawPulseEmblem(xEmi, w / 2, h / 2, pulseSpan, '#ffe194', 18);
  xEmi.restore();
  drawPulseEmblem(xEmi, w / 2, h / 2, pulseSpan, '#fff2c4', 10);

  // Embossed base color & bump for waveform
  drawPulseEmblem(xCol, w / 2 + 2, h / 2 + 3, pulseSpan, 'rgba(65,24,8,0.45)', 18);
  drawPulseEmblem(xCol, w / 2, h / 2, pulseSpan, '#f2ca70', 14);
  drawPulseEmblem(xCol, w / 2, h / 2, pulseSpan, '#ffebb0', 6);
  drawPulseEmblem(xBmp, w / 2, h / 2, pulseSpan, '#ffffff', 16);
  drawPulseEmblem(xRgh, w / 2, h / 2, pulseSpan, '#202020', 18);

  return {
    map: configureTexture(cCol, true, anisotropy),
    bump: configureTexture(cBmp, false, anisotropy),
    roughness: configureTexture(cRgh, false, anisotropy),
    emissive: configureTexture(cEmi, true, anisotropy),
  };
}

function createBookSpineTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const w = 256;
  const h = 1024;
  const [cCol, xCol] = makeCanvas(w, h);
  const [cBmp, xBmp] = makeCanvas(w, h);
  const [cEmi, xEmi] = makeCanvas(w, h);

  const g = xCol.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#722c15');
  g.addColorStop(0.5, '#a84c2b');
  g.addColorStop(1, '#6c2913');
  xCol.fillStyle = g;
  xCol.fillRect(0, 0, w, h);

  xBmp.fillStyle = '#808080';
  xBmp.fillRect(0, 0, w, h);
  xEmi.fillStyle = '#000000';
  xEmi.fillRect(0, 0, w, h);

  // Raised gold cord bands matching load_c306119f.gif
  const bands = [0.13, 0.24, 0.76, 0.87];
  for (const b of bands) {
    const y = b * h;
    xCol.fillStyle = '#e5bd6c';
    xCol.fillRect(16, y - 5, w - 32, 10);
    xCol.fillStyle = '#7f3318';
    xCol.fillRect(16, y + 6, w - 32, 6);
    xBmp.fillStyle = '#f2f2f2';
    xBmp.fillRect(16, y - 7, w - 32, 14);
    xEmi.fillStyle = '#3b270d';
    xEmi.fillRect(16, y - 4, w - 32, 8);
  }

  // Delicate center spine pulse stamp
  drawPulseEmblem(xCol, w / 2, h * 0.5, 165, '#ebc474', 5);
  drawPulseEmblem(xEmi, w / 2, h * 0.5, 165, '#a87830', 5);
  drawPulseEmblem(xBmp, w / 2, h * 0.5, 165, '#ececec', 6);

  return {
    map: configureTexture(cCol, true, anisotropy),
    bump: configureTexture(cBmp, false, anisotropy),
    emissive: configureTexture(cEmi, true, anisotropy),
  };
}

function createBookPagesTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const rand = mulberry32(551);
  const [cCol, xCol] = makeCanvas(w, h);
  const [cBmp, xBmp] = makeCanvas(w, h);

  // Warm archival cream paper edges
  xCol.fillStyle = '#e4d5ba';
  xCol.fillRect(0, 0, w, h);
  xBmp.fillStyle = '#808080';
  xBmp.fillRect(0, 0, w, h);

  // Crisp stacked page striations
  for (let i = 0; i < h; i += 2) {
    const shade = 210 + Math.floor((rand() - 0.5) * 32);
    const warm = Math.floor(shade * 0.92);
    const blue = Math.floor(shade * 0.78);
    xCol.fillStyle = `rgb(${shade},${warm},${blue})`;
    xCol.fillRect(0, i, w, 1.5);
    const bv = 90 + Math.floor(rand() * 140);
    xBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
    xBmp.fillRect(0, i, w, 1.5);
  }

  // Slight gilded edge warmth at outer lip
  const edge = xCol.createLinearGradient(0, 0, w, 0);
  edge.addColorStop(0, 'rgba(110,80,48,0.28)');
  edge.addColorStop(0.18, 'rgba(0,0,0,0)');
  edge.addColorStop(0.82, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(110,80,48,0.28)');
  xCol.fillStyle = edge;
  xCol.fillRect(0, 0, w, h);

  return {
    map: configureTexture(cCol, true, anisotropy),
    bump: configureTexture(cBmp, false, anisotropy),
  };
}

function createSoftRadialSprite(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.32, midRgba);
  g.addColorStop(0.68, midRgba.replace(/[\d.]+\)$/, '0.08)'));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextureSet(anisotropy: number): ProceduralTextureSet {
  const sandstone = createSandstoneTextures(
    anisotropy,
    [
      [216, 182, 138],
      [208, 172, 128],
      [224, 192, 148],
      [198, 160, 118],
      [212, 176, 132],
    ],
    [136, 98, 66],
    1024,
    10,
    5,
  );

  const redStone = createSandstoneTextures(
    anisotropy,
    [
      [158, 96, 68],
      [146, 88, 62],
      [168, 106, 76],
      [138, 82, 58],
    ],
    [92, 54, 38],
    2048,
    6,
    4,
  );
  redStone.map.repeat.set(3, 1);
  redStone.bump.repeat.set(3, 1);

  const medallion = createMedallionTextures(anisotropy);
  const inscription = createInscriptionTextures(anisotropy);
  const marble = createDarkMarbleTextures(anisotropy);
  const cover = createBookCoverTextures(anisotropy);
  const spine = createBookSpineTextures(anisotropy);
  const pages = createBookPagesTextures(anisotropy);

  const dustSprite = createSoftRadialSprite(
    'rgba(255, 240, 198, 1.0)',
    'rgba(238, 186, 102, 0.52)',
  );
  const contactShadow = createSoftRadialSprite(
    'rgba(18, 10, 6, 0.58)',
    'rgba(22, 12, 6, 0.24)',
  );

  const allTextures: THREE.CanvasTexture[] = [
    sandstone.map,
    sandstone.bump,
    sandstone.roughness,
    redStone.map,
    redStone.bump,
    redStone.roughness,
    medallion.map,
    medallion.bump,
    inscription.map,
    inscription.bump,
    marble.map,
    marble.bump,
    marble.roughness,
    cover.map,
    cover.bump,
    cover.roughness,
    cover.emissive,
    spine.map,
    spine.bump,
    spine.emissive,
    pages.map,
    pages.bump,
    dustSprite,
    contactShadow,
  ];

  return {
    sandstoneMap: sandstone.map,
    sandstoneBump: sandstone.bump,
    sandstoneRoughness: sandstone.roughness,
    redStoneMap: redStone.map,
    redStoneBump: redStone.bump,
    medallionMap: medallion.map,
    medallionBump: medallion.bump,
    inscriptionMap: inscription.map,
    inscriptionBump: inscription.bump,
    marbleMap: marble.map,
    marbleBump: marble.bump,
    marbleRoughness: marble.roughness,
    bookCoverMap: cover.map,
    bookCoverBump: cover.bump,
    bookCoverRoughness: cover.roughness,
    bookCoverEmissive: cover.emissive,
    bookSpineMap: spine.map,
    bookSpineBump: spine.bump,
    bookSpineEmissive: spine.emissive,
    bookPagesMap: pages.map,
    bookPagesBump: pages.bump,
    dustSprite,
    contactShadow,
    dispose: () => {
      for (const tex of allTextures) {
        tex.dispose();
      }
    },
  };
}
