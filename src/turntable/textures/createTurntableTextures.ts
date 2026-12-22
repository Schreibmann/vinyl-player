import {
  CanvasTexture,
  ClampToEdgeWrapping,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";

export interface SurfaceMaps {
  map: CanvasTexture;
  roughnessMap: CanvasTexture;
  normalMap: CanvasTexture;
}

export interface TurntableTextures {
  wood: SurfaceMaps;
  metalRadial: SurfaceMaps;
  metalLinear: SurfaceMaps;
  vinyl: SurfaceMaps;
  dispose: () => void;
}

interface AtlasImages {
  woodColor: HTMLImageElement | null;
  woodRoughness: HTMLImageElement | null;
  woodNormal: HTMLImageElement | null;
  metalColor: HTMLImageElement | null;
  metalRoughness: HTMLImageElement | null;
  metalNormal: HTMLImageElement | null;
  vinylColor: HTMLImageElement | null;
  vinylRoughness: HTMLImageElement | null;
  vinylNormal: HTMLImageElement | null;
  label: HTMLImageElement | null;
}

function createCanvas(
  width: number,
  height = width,
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }
  return { canvas, ctx };
}

function toTexture(
  canvas: HTMLCanvasElement,
  options: { color?: boolean; clamp?: boolean },
): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = options.clamp ? ClampToEdgeWrapping : RepeatWrapping;
  texture.wrapT = options.clamp ? ClampToEdgeWrapping : RepeatWrapping;
  texture.anisotropy = 8;
  if (options.color) {
    texture.colorSpace = SRGBColorSpace;
  }
  texture.needsUpdate = true;
  return texture;
}

function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = src;
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

async function loadAtlas(): Promise<AtlasImages> {
  const [
    woodColor,
    woodRoughness,
    woodNormal,
    metalColor,
    metalRoughness,
    metalNormal,
    vinylColor,
    vinylRoughness,
    vinylNormal,
    label,
  ] = await Promise.all([
    loadImage("/textures/wood_basecolor.png"),
    loadImage("/textures/wood_roughness.png"),
    loadImage("/textures/wood_normal.png"),
    loadImage("/textures/metal_basecolor.png"),
    loadImage("/textures/metal_roughness.png"),
    loadImage("/textures/metal_normal.png"),
    loadImage("/textures/vinyl_basecolor.png"),
    loadImage("/textures/vinyl_roughness.png"),
    loadImage("/textures/vinyl_normal.png"),
    loadImage("/textures/label.png"),
  ]);
  return {
    woodColor,
    woodRoughness,
    woodNormal,
    metalColor,
    metalRoughness,
    metalNormal,
    vinylColor,
    vinylRoughness,
    vinylNormal,
    label,
  };
}

function tileImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  size: number,
  tile: number,
): void {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  for (let y = 0; y < size; y += tile) {
    for (let x = 0; x < size; x += tile) {
      ctx.drawImage(image, x, y, tile, tile);
    }
  }
}

function writeNormalMap(
  ctx: CanvasRenderingContext2D,
  height: Float32Array,
  size: number,
  strength: number,
): void {
  const data = ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const left = height[y * size + Math.max(0, x - 1)] ?? 0;
      const right = height[y * size + Math.min(size - 1, x + 1)] ?? 0;
      const up = height[Math.max(0, y - 1) * size + x] ?? 0;
      const down = height[Math.min(size - 1, y + 1) * size + x] ?? 0;
      const dx = (left - right) * strength;
      const dy = (up - down) * strength;
      const length = Math.hypot(dx, dy, 1);
      const pixel = (y * size + x) * 4;
      data.data[pixel] = Math.round(((dx / length) * 0.5 + 0.5) * 255);
      data.data[pixel + 1] = Math.round(((dy / length) * 0.5 + 0.5) * 255);
      data.data[pixel + 2] = Math.round(((1 / length) * 0.5 + 0.5) * 255);
      data.data[pixel + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
}

function createWoodMaps(atlas: AtlasImages): {
  map: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
  normal: HTMLCanvasElement;
} {
  const size = 1024;
  const color = createCanvas(size);
  const rough = createCanvas(size);
  const normal = createCanvas(size);
  const height = new Float32Array(size * size);

  if (atlas.woodColor) {
    tileImage(color.ctx, atlas.woodColor, size, 512);
  }
  if (atlas.woodRoughness) {
    tileImage(rough.ctx, atlas.woodRoughness, size, 512);
  } else {
    rough.ctx.fillStyle = "#9a9a9a";
    rough.ctx.fillRect(0, 0, size, size);
  }
  if (atlas.woodNormal) {
    tileImage(normal.ctx, atlas.woodNormal, size, 512);
  }

  const colorData = color.ctx.getImageData(0, 0, size, size);
  const roughData = rough.ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const pixel = i * 4;
      const grain =
        Math.sin(y * 0.11 + Math.sin(x * 0.013) * 2.2) * 0.5 +
        Math.sin(y * 0.037 + x * 0.004) * 0.22;
      const pore = hash(x * 0.37, y * 0.41) > 0.972 ? -0.16 : 0;
      const shade = 0.5 + grain * 0.18 + pore;
      height[i] = shade;
      if (!atlas.woodColor) {
        colorData.data[pixel] = Math.round(64 + shade * 70);
        colorData.data[pixel + 1] = Math.round(34 + shade * 36);
        colorData.data[pixel + 2] = Math.round(14 + shade * 16);
        colorData.data[pixel + 3] = 255;
      } else {
        colorData.data[pixel] = Math.round(
          (colorData.data[pixel] ?? 0) * (0.74 + shade * 0.18),
        );
        colorData.data[pixel + 1] = Math.round(
          (colorData.data[pixel + 1] ?? 0) * (0.74 + shade * 0.18),
        );
        colorData.data[pixel + 2] = Math.round(
          (colorData.data[pixel + 2] ?? 0) * (0.74 + shade * 0.18),
        );
      }
      if (!atlas.woodRoughness) {
        const roughValue = Math.round(148 + (1 - shade) * 62);
        roughData.data[pixel] = roughValue;
        roughData.data[pixel + 1] = roughValue;
        roughData.data[pixel + 2] = roughValue;
        roughData.data[pixel + 3] = 255;
      }
    }
  }
  color.ctx.putImageData(colorData, 0, 0);
  rough.ctx.putImageData(roughData, 0, 0);
  if (!atlas.woodNormal) {
    writeNormalMap(normal.ctx, height, size, 2.6);
  }
  return { map: color.canvas, roughness: rough.canvas, normal: normal.canvas };
}

function drawScaled(
  image: HTMLImageElement | null,
  size: number,
  fallback: string,
): HTMLCanvasElement {
  const target = createCanvas(size);
  target.ctx.imageSmoothingEnabled = true;
  target.ctx.imageSmoothingQuality = "high";
  if (image) {
    target.ctx.drawImage(image, 0, 0, size, size);
  } else {
    target.ctx.fillStyle = fallback;
    target.ctx.fillRect(0, 0, size, size);
  }
  return target.canvas;
}

function createMetalRadialMaps(atlas: AtlasImages): {
  map: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
  normal: HTMLCanvasElement;
} {
  const size = 1024;
  if (atlas.metalColor && atlas.metalRoughness && atlas.metalNormal) {
    return {
      map: drawScaled(atlas.metalColor, size, "#b7b3ad"),
      roughness: drawScaled(atlas.metalRoughness, size, "#6a6a6a"),
      normal: drawScaled(atlas.metalNormal, size, "#8080ff"),
    };
  }

  const color = createCanvas(size);
  const rough = createCanvas(size);
  const normal = createCanvas(size);
  const colorData = color.ctx.createImageData(size, size);
  const roughData = rough.ctx.createImageData(size, size);
  const normalData = normal.ctx.createImageData(size, size);
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const angle = Math.atan2(dy, dx);
      const brush = Math.sin(angle * 96 + hash(x, y) * 1.6) * 0.5 + 0.5;
      const value = Math.round(148 + brush * 78);
      const pixel = (y * size + x) * 4;
      colorData.data[pixel] = value;
      colorData.data[pixel + 1] = value - 2;
      colorData.data[pixel + 2] = value - 6;
      colorData.data[pixel + 3] = 255;
      const roughValue = Math.round(64 + (1 - brush) * 48);
      roughData.data[pixel] = roughValue;
      roughData.data[pixel + 1] = roughValue;
      roughData.data[pixel + 2] = roughValue;
      roughData.data[pixel + 3] = 255;
      normalData.data[pixel] = Math.round(128 + Math.cos(angle) * brush * 16);
      normalData.data[pixel + 1] = Math.round(
        128 + Math.sin(angle) * brush * 16,
      );
      normalData.data[pixel + 2] = 255;
      normalData.data[pixel + 3] = 255;
    }
  }
  color.ctx.putImageData(colorData, 0, 0);
  rough.ctx.putImageData(roughData, 0, 0);
  normal.ctx.putImageData(normalData, 0, 0);
  return { map: color.canvas, roughness: rough.canvas, normal: normal.canvas };
}

function createMetalLinearMaps(): {
  map: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
  normal: HTMLCanvasElement;
} {
  const size = 1024;
  const color = createCanvas(size);
  const rough = createCanvas(size);
  const normal = createCanvas(size);
  const colorData = color.ctx.createImageData(size, size);
  const roughData = rough.ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const brush = Math.sin(y * 1.7 + hash(x * 0.2, y) * 0.8) * 0.5 + 0.5;
      const scratch = hash(x * 0.9, y * 0.05) > 0.985 ? 0.2 : 0;
      const shade = 0.62 + brush * 0.28 + scratch;
      const i = y * size + x;
      height[i] = shade;
      const pixel = i * 4;
      const value = Math.round(140 + shade * 90);
      colorData.data[pixel] = value;
      colorData.data[pixel + 1] = value - 1;
      colorData.data[pixel + 2] = value - 4;
      colorData.data[pixel + 3] = 255;
      const roughValue = Math.round(58 + (1 - brush) * 40);
      roughData.data[pixel] = roughValue;
      roughData.data[pixel + 1] = roughValue;
      roughData.data[pixel + 2] = roughValue;
      roughData.data[pixel + 3] = 255;
    }
  }
  color.ctx.putImageData(colorData, 0, 0);
  rough.ctx.putImageData(roughData, 0, 0);
  writeNormalMap(normal.ctx, height, size, 1.8);
  return { map: color.canvas, roughness: rough.canvas, normal: normal.canvas };
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  atlasLabel: HTMLImageElement | null,
  cx: number,
  cy: number,
  radius: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  const gradient = ctx.createRadialGradient(
    cx,
    cy,
    radius * 0.12,
    cx,
    cy,
    radius,
  );
  gradient.addColorStop(0, "#d2ae78");
  gradient.addColorStop(0.72, "#c19962");
  gradient.addColorStop(1, "#a67d4c");
  ctx.fillStyle = gradient;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  if (atlasLabel) {
    ctx.globalAlpha = 0.18;
    const side = Math.min(atlasLabel.width, atlasLabel.height);
    const sx = (atlasLabel.width - side) / 2;
    const sy = (atlasLabel.height - side) / 2;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      atlasLabel,
      sx,
      sy,
      side,
      side,
      cx - radius,
      cy - radius,
      radius * 2,
      radius * 2,
    );
    ctx.globalAlpha = 1;
  }

  for (let i = 0; i < 1800; i += 1) {
    const px = cx + (hash(i, 2.2) - 0.5) * radius * 2;
    const py = cy + (hash(i, 7.4) - 0.5) * radius * 2;
    ctx.fillStyle = `rgba(90,58,28,${0.03 + hash(i, 1.1) * 0.05})`;
    ctx.fillRect(px, py, 1.4, 1.4);
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(92, 58, 28, 0.7)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#2a1b10";
  ctx.textAlign = "center";
  ctx.font = "700 42px Georgia, serif";
  ctx.fillText("STEREO  33⅓ RPM", cx, cy - radius * 0.58);
  ctx.font = "italic 700 96px Georgia, serif";
  ctx.fillText("Retro Sounds", cx, cy - 4);
  ctx.font = "700 32px Georgia, serif";
  ctx.fillText("SIDE A", cx + radius * 0.4, cy + 26);
  ctx.font = "22px Georgia, serif";
  ctx.fillText("RS-1022", cx + radius * 0.4, cy + 52);
  ctx.font = "700 36px Georgia, serif";
  ctx.fillText("LONG PLAYING", cx, cy + radius * 0.5);
  ctx.font = "18px Georgia, serif";
  ctx.fillText("ALL RIGHTS RESERVED  ·  MADE IN STUDIO", cx, cy + radius * 0.7);

  ctx.beginPath();
  ctx.fillStyle = "#140e0a";
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();
}

function createVinylMaps(atlas: AtlasImages): {
  map: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
  normal: HTMLCanvasElement;
} {
  const size = 2048;
  const color = createCanvas(size);
  const rough = createCanvas(size);
  const normal = createCanvas(size);
  const cx = size / 2;
  const cy = size / 2;
  const outer = size * 0.492;
  const labelR = size * 0.188;

  color.ctx.fillStyle = "#050505";
  color.ctx.fillRect(0, 0, size, size);

  if (atlas.vinylColor) {
    color.ctx.save();
    color.ctx.beginPath();
    color.ctx.arc(cx, cy, outer, 0, Math.PI * 2);
    color.ctx.clip();
    color.ctx.globalAlpha = 0.28;
    tileImage(color.ctx, atlas.vinylColor, size, 220);
    color.ctx.restore();
    color.ctx.fillStyle = "#050505";
    color.ctx.beginPath();
    color.ctx.arc(cx, cy, labelR + 6, 0, Math.PI * 2);
    color.ctx.fill();
  }

  for (let radius = labelR + 10; radius < outer; radius += 1.05) {
    const groove = 0.5 + Math.sin(radius * 1.85) * 0.5;
    const light = 14 + groove * 34;
    color.ctx.beginPath();
    color.ctx.strokeStyle = `rgba(${light},${light},${light + 2},0.62)`;
    color.ctx.lineWidth = 0.7;
    color.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    color.ctx.stroke();
  }

  const shine = color.ctx.createRadialGradient(
    cx - 210,
    cy - 240,
    30,
    cx,
    cy,
    outer,
  );
  shine.addColorStop(0, "rgba(255,255,255,0.08)");
  shine.addColorStop(0.28, "rgba(255,255,255,0.025)");
  shine.addColorStop(1, "rgba(0,0,0,0.18)");
  color.ctx.fillStyle = shine;
  color.ctx.beginPath();
  color.ctx.arc(cx, cy, outer, 0, Math.PI * 2);
  color.ctx.fill();

  const band = color.ctx.createLinearGradient(cx - outer, cy, cx + outer, cy);
  band.addColorStop(0, "rgba(255,255,255,0)");
  band.addColorStop(0.42, "rgba(255,255,255,0.07)");
  band.addColorStop(0.5, "rgba(255,255,255,0.16)");
  band.addColorStop(0.58, "rgba(255,255,255,0.07)");
  band.addColorStop(1, "rgba(255,255,255,0)");
  color.ctx.fillStyle = band;
  color.ctx.beginPath();
  color.ctx.arc(cx, cy, outer, 0, Math.PI * 2);
  color.ctx.fill();

  for (let i = 0; i < 420; i += 1) {
    const angle = hash(i, 3.1) * Math.PI * 2;
    const radius = labelR + 20 + hash(i, 8.8) * (outer - labelR - 40);
    color.ctx.fillStyle = `rgba(220,220,220,${0.08 + hash(i, 4.4) * 0.16})`;
    color.ctx.fillRect(
      cx + Math.cos(angle) * radius,
      cy + Math.sin(angle) * radius,
      1.2,
      1.2,
    );
  }

  drawLabel(color.ctx, atlas.label, cx, cy, labelR);

  const roughData = rough.ctx.createImageData(size, size);
  const normalData = normal.ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const radius = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const pixel = (y * size + x) * 4;
      if (radius < labelR) {
        normalData.data[pixel] = 128;
        normalData.data[pixel + 1] = 128;
        normalData.data[pixel + 2] = 255;
        normalData.data[pixel + 3] = 255;
        roughData.data[pixel] = 168;
        roughData.data[pixel + 1] = 168;
        roughData.data[pixel + 2] = 168;
        roughData.data[pixel + 3] = 255;
        continue;
      }
      const groove = Math.sin(radius * 1.85);
      const scratch = atlas.vinylNormal
        ? (hash(x * 0.08, y * 0.08) - 0.5) * 8
        : 0;
      normalData.data[pixel] = Math.round(
        128 + Math.cos(angle) * groove * 42 + scratch,
      );
      normalData.data[pixel + 1] = Math.round(
        128 + Math.sin(angle) * groove * 42 + scratch,
      );
      normalData.data[pixel + 2] = 255;
      normalData.data[pixel + 3] = 255;
      const roughValue = radius > outer - 16 ? 78 : 42 + Math.abs(groove) * 28;
      roughData.data[pixel] = roughValue;
      roughData.data[pixel + 1] = roughValue;
      roughData.data[pixel + 2] = roughValue;
      roughData.data[pixel + 3] = 255;
    }
  }
  rough.ctx.putImageData(roughData, 0, 0);
  normal.ctx.putImageData(normalData, 0, 0);

  if (atlas.vinylRoughness) {
    rough.ctx.save();
    rough.ctx.beginPath();
    rough.ctx.arc(cx, cy, outer, 0, Math.PI * 2);
    rough.ctx.clip();
    rough.ctx.globalAlpha = 0.22;
    tileImage(rough.ctx, atlas.vinylRoughness, size, 240);
    rough.ctx.restore();
  }

  return { map: color.canvas, roughness: rough.canvas, normal: normal.canvas };
}

function packMaps(
  source: {
    map: HTMLCanvasElement;
    roughness: HTMLCanvasElement;
    normal: HTMLCanvasElement;
  },
  clamp: boolean,
): SurfaceMaps {
  return {
    map: toTexture(source.map, { color: true, clamp }),
    roughnessMap: toTexture(source.roughness, { clamp }),
    normalMap: toTexture(source.normal, { clamp }),
  };
}

export async function createTurntableTextures(): Promise<TurntableTextures> {
  const atlas = await loadAtlas();
  const wood = packMaps(createWoodMaps(atlas), false);
  const metalRadial = packMaps(createMetalRadialMaps(atlas), true);
  const metalLinear = packMaps(createMetalLinearMaps(), false);
  const vinyl = packMaps(createVinylMaps(atlas), true);
  const textures: Texture[] = [
    wood.map,
    wood.roughnessMap,
    wood.normalMap,
    metalRadial.map,
    metalRadial.roughnessMap,
    metalRadial.normalMap,
    metalLinear.map,
    metalLinear.roughnessMap,
    metalLinear.normalMap,
    vinyl.map,
    vinyl.roughnessMap,
    vinyl.normalMap,
  ];

  return {
    wood,
    metalRadial,
    metalLinear,
    vinyl,
    dispose: () => {
      for (const texture of textures) {
        texture.dispose();
      }
    },
  };
}
