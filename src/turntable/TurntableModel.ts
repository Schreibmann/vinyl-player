import {
  BoxGeometry,
  type BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  type Material,
  Mesh,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import {
  PLATTER_POSITION,
  PLATTER_RADIUS,
  PLINTH_DEPTH,
  PLINTH_HEIGHT,
  PLINTH_WIDTH,
  TONEARM_LENGTH,
  TONEARM_PARK_ANGLE,
  TONEARM_POSITION,
  VINYL_RADIUS,
  VINYL_SURFACE_Y,
} from "./dimensions";
import {
  createCantileverMaterial,
  createCartridgeMaterial,
  createDarkMetalMaterial,
  createHeadshellMaterial,
  createLedMaterial,
  createLinearMetalMaterial,
  createRadialMetalMaterial,
  createStylusMaterial,
  createVinylMaterial,
  createWalnutMaterial,
} from "./materials/createMaterials";
import type { TurntableTextures } from "./textures/createTurntableTextures";
import { stylusOffsetAtAngle } from "./tonearmKinematics";

export interface TurntableParts {
  root: Group;
  platter: Group;
  vinyl: Mesh;
  tonearm: Group;
  stylus: Mesh;
  motorLed: Mesh;
  speedSelector: Mesh;
  hitPlatter: Mesh;
  hitTonearm: Mesh;
  dispose: () => void;
}

export function createTurntableModel(
  textures: TurntableTextures,
): TurntableParts {
  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  const track = <T extends BufferGeometry>(geometry: T): T => {
    geometries.push(geometry);
    return geometry;
  };
  const trackMaterial = <T extends Material>(material: T): T => {
    materials.push(material);
    return material;
  };

  const walnut = trackMaterial(createWalnutMaterial(textures.wood));
  const radialMetal = trackMaterial(
    createRadialMetalMaterial(textures.metalRadial),
  );
  const linearMetal = trackMaterial(
    createLinearMetalMaterial(textures.metalLinear),
  );
  const darkMetal = trackMaterial(createDarkMetalMaterial());
  const headshellMaterial = trackMaterial(createHeadshellMaterial());
  const vinylMaterial = trackMaterial(createVinylMaterial(textures.vinyl));
  const cartridgeMaterial = trackMaterial(createCartridgeMaterial());
  const cantileverMaterial = trackMaterial(createCantileverMaterial());
  const stylusMaterial = trackMaterial(createStylusMaterial());
  const ledMaterial = trackMaterial(createLedMaterial());

  const root = new Group();

  const plinth = new Mesh(
    track(new BoxGeometry(PLINTH_WIDTH, PLINTH_HEIGHT, PLINTH_DEPTH)),
    walnut,
  );
  plinth.position.y = PLINTH_HEIGHT / 2;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  const topPlate = new Mesh(
    track(new BoxGeometry(PLINTH_WIDTH - 0.04, 0.018, PLINTH_DEPTH - 0.04)),
    walnut,
  );
  topPlate.position.y = PLINTH_HEIGHT + 0.004;
  topPlate.receiveShadow = true;
  root.add(topPlate);

  const screwOffsets: Array<[number, number]> = [
    [-PLINTH_WIDTH / 2 + 0.11, -PLINTH_DEPTH / 2 + 0.11],
    [PLINTH_WIDTH / 2 - 0.11, -PLINTH_DEPTH / 2 + 0.11],
    [-PLINTH_WIDTH / 2 + 0.11, PLINTH_DEPTH / 2 - 0.11],
    [PLINTH_WIDTH / 2 - 0.11, PLINTH_DEPTH / 2 - 0.11],
  ];
  for (const [x, z] of screwOffsets) {
    const screw = new Mesh(
      track(new CylinderGeometry(0.032, 0.032, 0.016, 18)),
      darkMetal,
    );
    screw.position.set(x, PLINTH_HEIGHT + 0.016, z);
    screw.castShadow = true;
    root.add(screw);
  }

  const well = new Mesh(
    track(
      new CylinderGeometry(
        PLATTER_RADIUS + 0.05,
        PLATTER_RADIUS + 0.05,
        0.03,
        80,
      ),
    ),
    darkMetal,
  );
  well.position.set(
    PLATTER_POSITION.x,
    PLINTH_HEIGHT + 0.01,
    PLATTER_POSITION.z,
  );
  well.receiveShadow = true;
  root.add(well);

  const platter = new Group();
  platter.position.set(
    PLATTER_POSITION.x,
    PLATTER_POSITION.y,
    PLATTER_POSITION.z,
  );
  root.add(platter);

  const platterSide = new Mesh(
    track(
      new CylinderGeometry(PLATTER_RADIUS, PLATTER_RADIUS - 0.01, 0.078, 96),
    ),
    linearMetal,
  );
  platterSide.position.y = 0.04;
  platterSide.castShadow = true;
  platterSide.receiveShadow = true;
  platter.add(platterSide);

  const platterTop = new Mesh(
    track(new CircleGeometry(PLATTER_RADIUS - 0.01, 96)),
    radialMetal,
  );
  platterTop.rotation.x = -Math.PI / 2;
  platterTop.position.y = 0.08;
  platterTop.receiveShadow = true;
  platter.add(platterTop);

  const platterRim = new Mesh(
    track(new TorusGeometry(PLATTER_RADIUS - 0.012, 0.026, 14, 96)),
    radialMetal,
  );
  platterRim.rotation.x = Math.PI / 2;
  platterRim.position.y = 0.078;
  platter.add(platterRim);

  const vinylEdge = new Mesh(
    track(new CylinderGeometry(VINYL_RADIUS, VINYL_RADIUS, 0.016, 96)),
    darkMetal,
  );
  vinylEdge.position.y = VINYL_SURFACE_Y - 0.01;
  platter.add(vinylEdge);

  const vinyl = new Mesh(
    track(new CircleGeometry(VINYL_RADIUS, 128)),
    vinylMaterial,
  );
  vinyl.rotation.x = -Math.PI / 2;
  vinyl.position.y = VINYL_SURFACE_Y;
  vinyl.name = "vinyl";
  vinyl.receiveShadow = true;
  platter.add(vinyl);

  const spindle = new Mesh(
    track(new CylinderGeometry(0.016, 0.016, 0.12, 20)),
    darkMetal,
  );
  spindle.position.y = VINYL_SURFACE_Y + 0.05;
  platter.add(spindle);

  const hitPlatter = new Mesh(
    track(
      new CylinderGeometry(
        PLATTER_RADIUS + 0.05,
        PLATTER_RADIUS + 0.05,
        0.24,
        32,
      ),
    ),
    vinylMaterial,
  );
  hitPlatter.visible = false;
  hitPlatter.name = "hit-platter";
  hitPlatter.position.y = 0.08;
  platter.add(hitPlatter);

  const tonearm = new Group();
  tonearm.position.set(
    TONEARM_POSITION.x,
    TONEARM_POSITION.y,
    TONEARM_POSITION.z,
  );
  tonearm.rotation.y = TONEARM_PARK_ANGLE;
  root.add(tonearm);

  const pivotBase = new Mesh(
    track(new CylinderGeometry(0.13, 0.15, 0.08, 32)),
    darkMetal,
  );
  pivotBase.position.y = -0.08;
  tonearm.add(pivotBase);

  const pivot = new Mesh(
    track(new CylinderGeometry(0.095, 0.11, 0.16, 32)),
    darkMetal,
  );
  tonearm.add(pivot);

  const pivotCollar = new Mesh(
    track(new TorusGeometry(0.1, 0.012, 10, 32)),
    linearMetal,
  );
  pivotCollar.rotation.x = Math.PI / 2;
  pivotCollar.position.y = 0.02;
  tonearm.add(pivotCollar);

  const pivotCap = new Mesh(
    track(new CylinderGeometry(0.07, 0.07, 0.045, 28)),
    darkMetal,
  );
  pivotCap.position.y = 0.1;
  tonearm.add(pivotCap);

  const rearStub = new Mesh(
    track(new CylinderGeometry(0.014, 0.014, 0.28, 16)),
    linearMetal,
  );
  rearStub.rotation.z = Math.PI / 2;
  rearStub.position.set(0.16, 0.048, 0);
  tonearm.add(rearStub);

  const counterweight = new Mesh(
    track(new CylinderGeometry(0.078, 0.078, 0.2, 28)),
    linearMetal,
  );
  counterweight.rotation.z = Math.PI / 2;
  counterweight.position.set(0.34, 0.048, 0);
  counterweight.castShadow = true;
  tonearm.add(counterweight);

  const weightBand = new Mesh(
    track(new CylinderGeometry(0.082, 0.082, 0.03, 28)),
    darkMetal,
  );
  weightBand.rotation.z = Math.PI / 2;
  weightBand.position.set(0.34, 0.048, 0);
  tonearm.add(weightBand);

  const tubeLength = TONEARM_LENGTH - 0.24;
  const tube = new Mesh(
    track(new CylinderGeometry(0.015, 0.015, tubeLength, 18)),
    linearMetal,
  );
  tube.rotation.z = Math.PI / 2;
  tube.position.set(-tubeLength / 2 - 0.04, 0.048, 0);
  tube.castShadow = true;
  tonearm.add(tube);

  const headshell = new Mesh(
    track(new BoxGeometry(0.2, 0.032, 0.086)),
    headshellMaterial,
  );
  headshell.position.set(-TONEARM_LENGTH + 0.1, 0.028, 0);
  headshell.castShadow = true;
  tonearm.add(headshell);

  const screwA = new Mesh(
    track(new CylinderGeometry(0.01, 0.01, 0.012, 10)),
    linearMetal,
  );
  screwA.position.set(-TONEARM_LENGTH + 0.14, 0.048, 0.02);
  tonearm.add(screwA);
  const screwB = screwA.clone();
  screwB.position.z = -0.02;
  tonearm.add(screwB);

  const cartridge = new Mesh(
    track(new BoxGeometry(0.12, 0.046, 0.058)),
    cartridgeMaterial,
  );
  cartridge.position.set(-TONEARM_LENGTH + 0.12, -0.02, 0);
  cartridge.castShadow = true;
  tonearm.add(cartridge);

  const cartridgeNose = new Mesh(
    track(new BoxGeometry(0.046, 0.028, 0.04)),
    cartridgeMaterial,
  );
  cartridgeNose.position.set(-TONEARM_LENGTH + 0.05, -0.03, 0);
  tonearm.add(cartridgeNose);

  const cantileverStart = new Vector3(-TONEARM_LENGTH + 0.034, -0.034, 0);
  const cantileverEnd = new Vector3(-TONEARM_LENGTH - 0.004, -0.068, 0);
  const cantileverDirection = cantileverEnd.clone().sub(cantileverStart);
  const cantilever = new Mesh(
    track(new CylinderGeometry(0.007, 0.005, cantileverDirection.length(), 12)),
    cantileverMaterial,
  );
  cantilever.position
    .copy(cantileverStart)
    .add(cantileverEnd)
    .multiplyScalar(0.5);
  cantilever.quaternion.copy(
    new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      cantileverDirection.clone().normalize(),
    ),
  );
  tonearm.add(cantilever);

  const stylus = new Mesh(
    track(new ConeGeometry(0.009, 0.022, 12)),
    stylusMaterial,
  );
  stylus.position.set(-TONEARM_LENGTH - 0.006, -0.076, 0);
  stylus.rotation.x = Math.PI;
  stylus.name = "stylus";
  tonearm.add(stylus);

  const fingerLift = new Mesh(
    track(new CylinderGeometry(0.004, 0.004, 0.07, 8)),
    linearMetal,
  );
  fingerLift.rotation.x = Math.PI / 2;
  fingerLift.position.set(-TONEARM_LENGTH + 0.16, 0.04, 0.055);
  tonearm.add(fingerLift);

  const hitTonearm = new Mesh(
    track(new BoxGeometry(TONEARM_LENGTH + 0.4, 0.28, 0.28)),
    darkMetal,
  );
  hitTonearm.visible = false;
  hitTonearm.position.set(-TONEARM_LENGTH / 2 + 0.12, 0.05, 0);
  hitTonearm.name = "hit-tonearm";
  tonearm.add(hitTonearm);

  const park = stylusOffsetAtAngle(TONEARM_PARK_ANGLE);
  const armRest = new Mesh(
    track(new CylinderGeometry(0.028, 0.034, 0.11, 14)),
    darkMetal,
  );
  armRest.position.set(park.x + 0.04, PLINTH_HEIGHT + 0.07, park.z);
  root.add(armRest);

  const restClip = new Mesh(
    track(new BoxGeometry(0.05, 0.03, 0.07)),
    darkMetal,
  );
  restClip.position.set(park.x + 0.04, PLINTH_HEIGHT + 0.13, park.z);
  root.add(restClip);

  const ledBezel = new Mesh(
    track(new CylinderGeometry(0.042, 0.042, 0.018, 22)),
    linearMetal,
  );
  ledBezel.position.set(1.62, PLINTH_HEIGHT + 0.016, -1.18);
  root.add(ledBezel);

  const motorLed = new Mesh(
    track(new SphereGeometry(0.03, 18, 18)),
    ledMaterial,
  );
  motorLed.position.set(1.62, PLINTH_HEIGHT + 0.03, -1.18);
  motorLed.name = "motor-led";
  root.add(motorLed);

  const speedSelector = new Mesh(
    track(new CylinderGeometry(0.088, 0.088, 0.04, 32)),
    radialMetal,
  );
  speedSelector.position.set(1.62, PLINTH_HEIGHT + 0.028, -0.88);
  speedSelector.name = "speed-selector";
  speedSelector.castShadow = true;
  root.add(speedSelector);

  const knobCap = new Mesh(
    track(new CylinderGeometry(0.062, 0.062, 0.012, 28)),
    linearMetal,
  );
  knobCap.position.set(1.62, PLINTH_HEIGHT + 0.052, -0.88);
  root.add(knobCap);

  return {
    root,
    platter,
    vinyl,
    tonearm,
    stylus,
    motorLed,
    speedSelector,
    hitPlatter,
    hitTonearm,
    dispose: () => {
      textures.dispose();
      for (const geometry of geometries) {
        geometry.dispose();
      }
      for (const material of materials) {
        material.dispose();
      }
    },
  };
}
