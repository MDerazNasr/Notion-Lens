import { useEffect, useState } from "react";

type TextEditorProps = {
  value: string;
  onCancel: () => void;
  onCommit: (value: string) => Promise<void>;
};

export function TextEditor({ value, onCancel, onCommit }: TextEditorProps) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <input
      autoFocus
      className="cell-editor cell-editor__input"
      value={draft}
      onBlur={() => {
        void onCommit(draft);
      }}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          void onCommit(draft);
        }

        if (event.key === "Escape") {
          onCancel();
        }
      }}
    />
  );
}
