import { type PointerEvent, useRef } from "react";
import type { PlayerController } from "../../audio/PlayerController";
import { usePlayer } from "../../hooks/usePlayer";
import { shortestAngleDelta } from "../../utils/angularVelocity";

interface FallbackDeckProps {
  controller: PlayerController;
}

export function FallbackDeck({ controller }: FallbackDeckProps) {
  const state = usePlayer(controller);
  const lastAngle = useRef(0);
  const lastTime = useRef(0);
  const dragging = useRef(false);

  if (!state) {
    return null;
  }

  const angleFromEvent = (event: PointerEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    return Math.atan2(x, y);
  };

  return (
    <div className="fallback-deck">
      <p>
        3D view is unavailable. Use the platter below or the transport controls.
      </p>
      <button
        type="button"
        className="fallback-platter"
        aria-label="Fallback platter"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          dragging.current = true;
          lastAngle.current = angleFromEvent(event);
          lastTime.current = event.timeStamp;
        }}
        onPointerMove={(event) => {
          if (!dragging.current || state.needle !== "down") {
            return;
          }
          const angle = angleFromEvent(event);
          const delta = shortestAngleDelta(lastAngle.current, angle);
          const dt = Math.max(
            0.001,
            (event.timeStamp - lastTime.current) / 1000,
          );
          lastAngle.current = angle;
          lastTime.current = event.timeStamp;
          if (!controller.getState().scratching) {
            controller.beginScratch();
          }
          controller.scratchByAngularDelta(delta, dt);
        }}
        onPointerUp={() => {
          dragging.current = false;
          if (controller.getState().scratching) {
            controller.endScratch();
          }
        }}
      >
        <span
          className="fallback-platter-disc"
          style={{
            transform: `rotate(${state.currentTime * state.currentRate * 120}deg)`,
          }}
        />
      </button>
    </div>
  );
}
