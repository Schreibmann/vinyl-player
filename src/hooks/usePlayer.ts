import { useEffect, useState } from "react";
import type { PlayerController } from "../audio/PlayerController";
import type { PlayerState } from "../audio/types";

export function usePlayer(
  controller: PlayerController | null,
): PlayerState | null {
  const [state, setState] = useState<PlayerState | null>(
    controller ? controller.getState() : null,
  );

  useEffect(() => {
    if (!controller) {
      setState(null);
      return;
    }
    return controller.subscribe(setState);
  }, [controller]);

  return state;
}
