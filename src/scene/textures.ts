import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/**
 * Generates seamless ceramic swimming pool mosaic tiles (color + subtle bump/roughness)
 */
export function createPoolTileTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);
  const [rCanvas, rCtx] = createCanvas(size, size);

  // Grout background
  ctx.fillStyle = '#c4e3f0';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#b8b8b8'; // rougher grout
  rCtx.fillRect(0, 0, size, size);

  const tiles = 8;
  const step = size / tiles;
  const gap = 3;

  const palette = [
    '#2da4cf',
    '#2396c4',
    '#38aed6',
    '#1e8bb8',
    '#41b6dc',
    '#2a9cc7',
  ];

  // Deterministic pseudo-random for consistent visual quality
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const col = palette[Math.floor(rand() * palette.length)];
      const tx = x * step + gap * 0.5;
      const ty = y * step + gap * 0.5;
      const tw = step - gap;
      const th = step - gap;

      ctx.fillStyle = col;
      ctx.fillRect(tx, ty, tw, th);

      // Subtle ceramic sheen gradient per tile
      const grad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
      grad.addColorStop(0, 'rgba(255,255,255,0.16)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
      grad.addColorStop(1, 'rgba(7,68,108,0.12)');
      ctx.fillStyle = grad;
      ctx.fillRect(tx, ty, tw, th);

      // Smooth glazed tile in roughness map (darker = smoother)
      const rVal = 45 + Math.floor(rand() * 20);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(tx, ty, tw, th);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

/**
 * Generates non-slip light architectural limestone/ceramic pool deck tiles
 */
export function createDeckTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);

  ctx.fillStyle = '#c8d3dc';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;
  const gap = 4;

  let seed = 109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const shade = 228 + Math.floor(rand() * 14);
      const tx = x * step + gap * 0.5;
      const ty = y * step + gap * 0.5;
      const tw = step - gap;
      const th = step - gap;

      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 8})`;
      ctx.fillRect(tx, ty, tw, th);

      // Fine non-slip speckles
      for (let i = 0; i < 45; i++) {
        const sx = tx + rand() * tw;
        const sy = ty + rand() * th;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(148,163,184,0.16)' : 'rgba(255,255,255,0.28)';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates architectural wood acoustic ceiling slat texture
 */
export function createWoodSlatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);

  ctx.fillStyle = '#3b2b20';
  ctx.fillRect(0, 0, size, size);

  const slats = 10;
  const step = size / slats;

  for (let i = 0; i < slats; i++) {
    const x = i * step + 4;
    const w = step - 8;
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#c69362');
    grad.addColorStop(0.5, '#d7a876');
    grad.addColorStop(1, '#b5804f');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, w, size);

    // Subtle wood grain lines
    ctx.strokeStyle = 'rgba(92, 54, 24, 0.14)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gx = x + (g + 0.5) * (w / 6);
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + Math.sin(i + g) * 3, size);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates crisp pool depth marker ceramic plaques (e.g., "0.65m", "2.00m")
 */
export function createDepthMarkerTexture(
  depthText: string,
  zoneSubtext: string,
  isDeep: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 200);

  // White ceramic plaque base
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 200);

  // Top & bottom color safety band
  const accent = isDeep ? '#dc2626' : '#0284c7';
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 178, 512, 22);

  // Border outline
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 194);

  // Depth numeric value
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 88px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(depthText, 256, 86);

  // Zone label
  ctx.fillStyle = isDeep ? '#b91c1c' : '#0369a1';
  ctx.font = 'bold 34px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(zoneSubtext, 256, 148);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates the indoor swimming pool wall banner for Thể Thao Học Đường Cá Voi Xanh
 */
export function createPoolBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 256);

  // Clean ocean-blue architectural sign background
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#073b66');
  grad.addColorStop(0.5, '#0369a1');
  grad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle decorative wave curves
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
  ctx.lineWidth = 5;
  for (let row = 0; row < 2; row++) {
    ctx.beginPath();
    const baseY = 200 + row * 24;
    for (let x = 0; x <= 1024; x += 16) {
      const y = baseY + Math.sin(x * 0.015 + row * 1.6) * 10;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Stylized whale emblem on left
  ctx.save();
  ctx.translate(128, 128);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(0, 8, 54, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail
  ctx.beginPath();
  ctx.moveTo(-42, 4);
  ctx.quadraticCurveTo(-74, -22, -80, -34);
  ctx.quadraticCurveTo(-62, -26, -54, -8);
  ctx.quadraticCurveTo(-68, 10, -76, 18);
  ctx.quadraticCurveTo(-56, 20, -40, 14);
  ctx.fill();
  // White belly
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.ellipse(12, 22, 34, 14, 0, 0, Math.PI);
  ctx.fill();
  // Eye
  ctx.fillStyle = '#082f49';
  ctx.beginPath();
  ctx.arc(28, 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(30, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  // Water spout
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -26);
  ctx.quadraticCurveTo(6, -52, -12, -56);
  ctx.moveTo(6, -26);
  ctx.quadraticCurveTo(6, -52, 24, -56);
  ctx.stroke();
  ctx.restore();

  // Brand title text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('THỂ THAO HỌC ĐƯỜNG CÁ VOI XANH', 216, 104);

  // Subtitle
  ctx.fillStyle = '#bae6fd';
  ctx.font = '500 26px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('BỂ BƠI BỐN MÙA · ĐÀO TẠO KỸ NĂNG BƠI SINH TỒN & PHÒNG CHỐNG ĐUỐI NƯỚC', 216, 158);

  // Outer sleek silver trim
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 1016, 248);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a soft radial shadow texture for underwater/deck contact grounding
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(6, 36, 62, 0.55)');
  grad.addColorStop(0.55, 'rgba(6, 36, 62, 0.22)');
  grad.addColorStop(1, 'rgba(6, 36, 62, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}
