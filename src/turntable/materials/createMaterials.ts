import { MeshPhysicalMaterial, MeshStandardMaterial } from "three";
import type { SurfaceMaps } from "../textures/createTurntableTextures";

export function createWalnutMaterial(maps: SurfaceMaps): MeshStandardMaterial {
  maps.map.repeat.set(1.8, 1.35);
  maps.roughnessMap.repeat.set(1.8, 1.35);
  maps.normalMap.repeat.set(1.8, 1.35);
  return new MeshStandardMaterial({
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    normalMap: maps.normalMap,
    roughness: 0.68,
    metalness: 0.03,
  });
}

export function createRadialMetalMaterial(
  maps: SurfaceMaps,
): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    normalMap: maps.normalMap,
    metalness: 0.94,
    roughness: 0.26,
    clearcoat: 0.18,
    clearcoatRoughness: 0.24,
  });
}

export function createLinearMetalMaterial(
  maps: SurfaceMaps,
): MeshPhysicalMaterial {
  maps.map.repeat.set(2.2, 1.4);
  maps.roughnessMap.repeat.set(2.2, 1.4);
  maps.normalMap.repeat.set(2.2, 1.4);
  return new MeshPhysicalMaterial({
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    normalMap: maps.normalMap,
    metalness: 0.96,
    roughness: 0.22,
    clearcoat: 0.12,
  });
}

export function createVinylMaterial(maps: SurfaceMaps): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    normalMap: maps.normalMap,
    roughness: 0.38,
    metalness: 0.05,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
  });
}

export function createDarkMetalMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: 0x16171a,
    metalness: 0.82,
    roughness: 0.28,
  });
}

export function createHeadshellMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: 0x121316,
    metalness: 0.42,
    roughness: 0.38,
  });
}

export function createCartridgeMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: 0x2c2f36,
    metalness: 0.28,
    roughness: 0.38,
  });
}

export function createCantileverMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: 0xc5c8ce,
    metalness: 0.92,
    roughness: 0.18,
  });
}

export function createStylusMaterial(): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: 0xf2f4f6,
    metalness: 0.08,
    roughness: 0.06,
    clearcoat: 0.8,
    clearcoatRoughness: 0.08,
  });
}

export function createLedMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: 0x4a2208,
    emissive: 0x2a1004,
    emissiveIntensity: 1,
    roughness: 0.22,
    metalness: 0.08,
  });
}
