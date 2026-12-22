interface KeyboardHelpProps {
  open: boolean;
  onClose: () => void;
}

export function KeyboardHelp({ open, onClose }: KeyboardHelpProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="help-popover"
      role="dialog"
      aria-labelledby="keyboard-help-title"
    >
      <h2 id="keyboard-help-title">Keyboard</h2>
      <ul>
        <li>Space: play or lift the needle</li>
        <li>S: stop</li>
        <li>Left / Right: seek</li>
        <li>Up / Down: volume</li>
        <li>R: cycle platter speed</li>
        <li>1–5: vinyl presets</li>
      </ul>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  );
}
