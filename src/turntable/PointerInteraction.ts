import { type Camera, type Object3D, Raycaster, Vector2, Vector3 } from "three";
import type { PlayerController } from "../audio/PlayerController";
import { radiusToProgress } from "../utils/stylusMap";
import { VINYL_RADIUS } from "./dimensions";
import { PlatterScratch } from "./PlatterScratch";
import type { TurntableParts } from "./TurntableModel";

export class PointerInteraction {
  private readonly raycaster = new Raycaster();
  private readonly pointer = new Vector2();
  private readonly scratch = new PlatterScratch();
  private readonly world = new Vector3();
  private draggingArm = false;
  private draggingSpeed = false;
  private lastSpeedX = 0;

  private readonly canvas: HTMLCanvasElement;
  private readonly camera: Camera;
  private readonly parts: TurntableParts;
  private readonly controller: PlayerController;

  constructor(
    canvas: HTMLCanvasElement,
    camera: Camera,
    parts: TurntableParts,
    controller: PlayerController,
  ) {
    this.canvas = canvas;
    this.camera = camera;
    this.parts = parts;
    this.controller = controller;
  }

  attach(): void {
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    this.canvas.addEventListener("pointermove", this.onPointerMove);
    this.canvas.addEventListener("pointerup", this.onPointerUp);
    this.canvas.addEventListener("pointercancel", this.onPointerUp);
  }

  detach(): void {
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("pointercancel", this.onPointerUp);
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Some environments reject capture for synthetic pointers.
    }
    const hit = this.hit(event);
    if (!hit) {
      return;
    }
    event.preventDefault();
    if (hit === "speed") {
      this.draggingSpeed = true;
      this.lastSpeedX = event.clientX;
      return;
    }
    if (hit === "tonearm") {
      const state = this.controller.getState();
      if (state.needle === "down" || state.needle === "lowering") {
        this.controller.liftNeedle();
      } else if (state.needle === "raised" || state.needle === "parked") {
        this.draggingArm = state.needle === "raised";
        if (state.needle === "parked") {
          void this.controller.lowerNeedle();
        }
      }
      return;
    }
    if (hit === "platter") {
      const angle = this.platterAngle(event);
      this.scratch.pointerDown(
        angle,
        event.clientX,
        event.clientY,
        event.timeStamp,
      );
    }
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (this.draggingSpeed) {
      const dx = event.clientX - this.lastSpeedX;
      this.lastSpeedX = event.clientX;
      const next = this.controller.getState().targetRate + dx * 0.005;
      this.controller.setPlaybackRate(next);
      return;
    }
    if (this.draggingArm) {
      this.previewSeek(event);
      return;
    }
    if (!this.scratch.active) {
      return;
    }
    const angle = this.platterAngle(event);
    const sample = this.scratch.pointerMove(
      angle,
      event.clientX,
      event.clientY,
      event.timeStamp,
    );
    if (!sample) {
      return;
    }
    const state = this.controller.getState();
    if (state.needle === "down") {
      if (!state.scratching) {
        this.controller.beginScratch();
      }
      this.controller.scratchByAngularDelta(sample.delta, sample.dt);
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    } else {
      try {
        this.canvas.releasePointerCapture(event.pointerId);
      } catch {
        // Capture may not have been acquired.
      }
    }
    if (this.draggingSpeed) {
      this.draggingSpeed = false;
      return;
    }
    if (this.draggingArm) {
      this.previewSeek(event);
      this.draggingArm = false;
      return;
    }
    if (!this.scratch.active) {
      return;
    }
    const dragged = this.scratch.pointerUp();
    if (this.controller.getState().scratching) {
      this.controller.endScratch();
    }
    if (!dragged) {
      const state = this.controller.getState();
      if (state.playback === "empty") {
        return;
      }
      if (state.platter === "stopped") {
        void this.controller.start();
      } else if (state.playback === "playing") {
        this.controller.stop();
      } else {
        void this.controller.start();
      }
    }
  };

  private hit(event: PointerEvent): "platter" | "tonearm" | "speed" | null {
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const objects: Object3D[] = [
      this.parts.hitTonearm,
      this.parts.speedSelector,
      this.parts.hitPlatter,
      this.parts.vinyl,
    ];
    const hits = this.raycaster.intersectObjects(objects, false);
    const first = hits[0];
    if (!first) {
      return null;
    }
    if (first.object === this.parts.hitTonearm) {
      return "tonearm";
    }
    if (first.object === this.parts.speedSelector) {
      return "speed";
    }
    return "platter";
  }

  private platterAngle(event: PointerEvent): number {
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.parts.hitPlatter, false);
    const point = hits[0]?.point ?? this.world;
    this.parts.platter.worldToLocal(this.world.copy(point));
    return Math.atan2(this.world.x, this.world.z);
  }

  private previewSeek(event: PointerEvent): void {
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.parts.hitPlatter, false);
    const point = hits[0]?.point;
    if (!point) {
      return;
    }
    this.parts.platter.worldToLocal(this.world.copy(point));
    const radius = Math.hypot(this.world.x, this.world.z) / VINYL_RADIUS;
    this.controller.seekByProgress(radiusToProgress(radius));
  }

  private setPointer(event: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }
}
