import { useEffect, useState } from "react";
import type { PlayerController } from "../audio/PlayerController";

export function useAudioLevel(controller: PlayerController): number {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    let frame = 0;
    const data = new Uint8Array(128);
    let last = 0;
    const tick = (now: number) => {
      if (now - last >= 80) {
        last = now;
        const analyser = controller.getEngine().getAnalyser();
        if (analyser) {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (const value of data) {
            const centered = (value - 128) / 128;
            sum += centered * centered;
          }
          setLevel(Math.sqrt(sum / data.length));
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [controller]);

  return level;
}
