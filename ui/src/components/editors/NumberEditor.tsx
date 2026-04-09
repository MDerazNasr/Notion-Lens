import { useEffect, useState } from "react";

type NumberEditorProps = {
  value: number | null;
  onCancel: () => void;
  onCommit: (value: number | null) => Promise<void>;
};

export function NumberEditor({ value, onCancel, onCommit }: NumberEditorProps) {
  const [draft, setDraft] = useState(value === null ? "" : String(value));

  useEffect(() => {
    setDraft(value === null ? "" : String(value));
  }, [value]);

  return (
    <input
      autoFocus
      className="cell-editor cell-editor__input"
      type="number"
      value={draft}
      onBlur={() => {
        void onCommit(draft === "" ? null : Number(draft));
      }}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          void onCommit(draft === "" ? null : Number(draft));
        }

        if (event.key === "Escape") {
          onCancel();
        }
      }}
    />
  );
}
