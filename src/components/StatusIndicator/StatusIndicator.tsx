import type { PlayerState } from "../../audio/types";
import { statusLabel } from "../../state/playerSelectors";

interface StatusIndicatorProps {
  state: PlayerState;
}

export function StatusIndicator({ state }: StatusIndicatorProps) {
  return (
    <p className="status-label" role="status">
      {statusLabel(state)}
    </p>
  );
}
