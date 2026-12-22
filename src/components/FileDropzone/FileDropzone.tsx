import { type DragEvent, type ReactNode, useState } from "react";

interface FileDropzoneProps {
  onFile: (file: File) => void;
  children: ReactNode;
}

export function FileDropzone({ onFile, children }: FileDropzoneProps) {
  const [active, setActive] = useState(false);

  const takeFile = (file: File | undefined) => {
    if (file) {
      onFile(file);
    }
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setActive(false);
    takeFile(event.dataTransfer.files[0]);
  };

  return (
    <section
      className={active ? "dropzone dropzone-active" : "dropzone"}
      aria-label="Audio file drop area"
      onDragOver={(event) => {
        event.preventDefault();
        setActive(true);
      }}
      onDragLeave={() => {
        setActive(false);
      }}
      onDrop={onDrop}
    >
      {children}
    </section>
  );
}
