import { useEffect, useRef, useState } from "react";
import type { PlayerController } from "../audio/PlayerController";
import { FallbackDeck } from "../components/FallbackDeck/FallbackDeck";
import { TurntableScene } from "./TurntableScene";

interface TurntableCanvasProps {
  controller: PlayerController;
  lowQuality: boolean;
}

export function TurntableCanvas({
  controller,
  lowQuality,
}: TurntableCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    let cancelled = false;
    let scene: TurntableScene | null = null;
    const startScene = async () => {
      try {
        scene = new TurntableScene(canvas, controller);
        scene.setLowQuality(lowQuality);
        await scene.init();
        if (cancelled) {
          scene.dispose();
          return;
        }
        scene.start();
      } catch {
        if (!cancelled) {
          setWebglFailed(true);
        }
      }
    };
    void startScene();

    const onResize = () => {
      scene?.resize();
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setWebglFailed(true);
    };
    window.addEventListener("resize", onResize);
    canvas.addEventListener("webglcontextlost", onContextLost);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      scene?.dispose();
    };
  }, [controller, lowQuality]);

  if (webglFailed) {
    return <FallbackDeck controller={controller} />;
  }

  return (
    <canvas
      ref={canvasRef}
      className="turntable-canvas"
      aria-label="Turntable"
    />
  );
}
