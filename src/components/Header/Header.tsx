interface HeaderProps {
  fileName: string | null;
  onChooseFile: () => void;
}

export function Header({ fileName, onChooseFile }: HeaderProps) {
  return (
    <header className="app-header">
      <div>
        <h1>Vinyl Player</h1>
        <p className="privacy-note">Audio stays on this device</p>
      </div>
      <button type="button" className="primary-button" onClick={onChooseFile}>
        {fileName ? "Replace track" : "Choose audio file"}
      </button>
    </header>
  );
}
