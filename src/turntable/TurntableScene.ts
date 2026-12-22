import {
  ACESFilmicToneMapping,
  AmbientLight,
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  Sphere,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import type { PlayerController } from "../audio/PlayerController";
import { angularVelocityFromRpm } from "../utils/rpmMap";
import { PointerInteraction } from "./PointerInteraction";
import { TonearmController } from "./TonearmController";
import { createTurntableModel, type TurntableParts } from "./TurntableModel";
import {
  createTurntableTextures,
  type TurntableTextures,
} from "./textures/createTurntableTextures";

export class TurntableScene {
  private renderer: WebGLRenderer | null = null;
  private readonly scene = new Scene();
  private camera: PerspectiveCamera | null = null;
  private parts: TurntableParts | null = null;
  private tonearm: TonearmController | null = null;
  private pointer: PointerInteraction | null = null;
  private lastTime = 0;
  private disposed = false;
  private lowQuality = false;
  private ready = false;
  private readonly viewDirection = new Vector3(0.22, 0.4, 1).normalize();
  private readonly bounds = new Box3();
  private readonly boundsSphere = new Sphere();
  private readonly boundsCenter = new Vector3();

  private readonly canvas: HTMLCanvasElement;
  private readonly controller: PlayerController;

  constructor(canvas: HTMLCanvasElement, controller: PlayerController) {
    this.canvas = canvas;
    this.controller = controller;
  }

  async init(): Promise<void> {
    const renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
    });
    renderer.setClearColor(new Color("#14110e"));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    this.renderer = renderer;

    const camera = new PerspectiveCamera(34, 1, 0.1, 40);
    this.camera = camera;

    this.scene.background = new Color("#14110e");
    this.scene.add(new AmbientLight(0xf0e2cc, 0.16));
    this.scene.add(new HemisphereLight(0xf4e6d0, 0x1a140f, 0.4));
    const key = new DirectionalLight(0xffe4be, 1.42);
    key.position.set(2.6, 4.8, 2.6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 14;
    key.shadow.camera.left = -3.2;
    key.shadow.camera.right = 3.2;
    key.shadow.camera.top = 3.2;
    key.shadow.camera.bottom = -3.2;
    key.shadow.bias = -0.0004;
    this.scene.add(key);
    const fill = new DirectionalLight(0xb7c6d4, 0.38);
    fill.position.set(-2.6, 2.4, 1.6);
    this.scene.add(fill);
    const rim = new DirectionalLight(0xffd2a0, 0.45);
    rim.position.set(-1.2, 1.8, -2.4);
    this.scene.add(rim);

    const floor = new Mesh(
      new PlaneGeometry(12, 12),
      new ShadowMaterial({ opacity: 0.38 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.001;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const textures: TurntableTextures = await createTurntableTextures();
    if (this.disposed) {
      textures.dispose();
      renderer.dispose();
      return;
    }

    this.parts = createTurntableModel(textures);
    this.scene.add(this.parts.root);
    this.tonearm = new TonearmController(this.parts.tonearm);
    this.pointer = new PointerInteraction(
      this.canvas,
      camera,
      this.parts,
      this.controller,
    );
    this.pointer.attach();
    this.ready = true;
    this.resize();
  }

  setLowQuality(lowQuality: boolean): void {
    this.lowQuality = lowQuality;
    if (this.renderer) {
      this.renderer.shadowMap.enabled = !lowQuality;
    }
    this.resize();
  }

  start(): void {
    this.lastTime = performance.now();
    this.renderer?.setAnimationLoop((time) => {
      this.frame(time);
    });
  }

  resize(): void {
    if (!this.renderer || !this.camera) {
      return;
    }
    const width = this.canvas.clientWidth || 1;
    const height = this.canvas.clientHeight || 1;
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      this.lowQuality ? 1 : 1.75,
    );
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.fitCamera();
  }

  private fitCamera(): void {
    if (!this.camera || !this.parts) {
      return;
    }
    this.parts.root.updateMatrixWorld(true);
    this.bounds.setFromObject(this.parts.root);
    this.bounds.getBoundingSphere(this.boundsSphere);
    this.bounds.getCenter(this.boundsCenter);
    const corners = this.boundsCorners();
    let low = this.boundsSphere.radius * 0.7;
    let high = this.boundsSphere.radius * 5;
    for (let i = 0; i < 18; i += 1) {
      const mid = (low + high) / 2;
      this.placeCamera(mid);
      if (this.cornersFit(corners, 0.93)) {
        high = mid;
      } else {
        low = mid;
      }
    }
    this.placeCamera(high);
  }

  private placeCamera(distance: number): void {
    if (!this.camera) {
      return;
    }
    this.camera.position
      .copy(this.boundsCenter)
      .addScaledVector(this.viewDirection, distance);
    this.camera.near = Math.max(0.1, distance - this.boundsSphere.radius * 2.2);
    this.camera.far = distance + this.boundsSphere.radius * 4;
    this.camera.lookAt(
      this.boundsCenter.x,
      this.boundsCenter.y - 0.03,
      this.boundsCenter.z,
    );
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }

  private boundsCorners(): Vector3[] {
    const { min, max } = this.bounds;
    return [
      new Vector3(min.x, min.y, min.z),
      new Vector3(min.x, min.y, max.z),
      new Vector3(min.x, max.y, min.z),
      new Vector3(min.x, max.y, max.z),
      new Vector3(max.x, min.y, min.z),
      new Vector3(max.x, min.y, max.z),
      new Vector3(max.x, max.y, min.z),
      new Vector3(max.x, max.y, max.z),
    ];
  }

  private cornersFit(corners: Vector3[], limit: number): boolean {
    if (!this.camera) {
      return false;
    }
    for (const corner of corners) {
      const projected = corner.clone().project(this.camera);
      if (
        Math.abs(projected.x) > limit ||
        Math.abs(projected.y) > limit ||
        projected.z < -1 ||
        projected.z > 1
      ) {
        return false;
      }
    }
    return true;
  }

  dispose(): void {
    this.disposed = true;
    this.ready = false;
    this.renderer?.setAnimationLoop(null);
    this.pointer?.detach();
    this.parts?.dispose();
    this.renderer?.dispose();
  }

  private frame(time: number): void {
    if (
      this.disposed ||
      !this.ready ||
      !this.renderer ||
      !this.camera ||
      !this.parts ||
      !this.tonearm
    ) {
      return;
    }
    const dt = Math.min(0.05, (time - this.lastTime) / 1000);
    this.lastTime = time;
    const state = this.controller.getState();
    const omega = angularVelocityFromRpm(state.currentRpm);
    this.parts.platter.rotation.y += omega * dt;
    const progress =
      state.duration > 0 ? state.currentTime / state.duration : 0;
    this.tonearm.update(state.needle, progress, dt);
    const led = this.parts.motorLed.material;
    if (led instanceof MeshStandardMaterial) {
      const lit = state.platter !== "stopped";
      led.emissive.set(lit ? 0xff8a1a : 0x2a1004);
      led.emissiveIntensity = lit ? 1.8 : 0.4;
    }
    this.renderer.render(this.scene, this.camera);
  }
}
