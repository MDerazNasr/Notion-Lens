type CheckboxEditorProps = {
  checked: boolean;
  onCommit: (value: boolean) => Promise<void>;
};

export function CheckboxEditor({ checked, onCommit }: CheckboxEditorProps) {
  return (
    <label className="checkbox-editor">
      <input
        autoFocus
        checked={checked}
        className="checkbox-editor__input"
        type="checkbox"
        onChange={(event) => {
          void onCommit(event.target.checked);
        }}
      />
    </label>
  );
}
