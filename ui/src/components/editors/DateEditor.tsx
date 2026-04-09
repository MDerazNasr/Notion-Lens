type DateEditorProps = {
  value: string;
  onCommit: (value: { start: string | null; end: string | null; timeZone: string | null }) => Promise<void>;
};

export function DateEditor({ value, onCommit }: DateEditorProps) {
  return (
    <input
      autoFocus
      className="cell-editor cell-editor__input"
      defaultValue={value}
      type="date"
      onChange={(event) => {
        void onCommit({
          start: event.target.value || null,
          end: null,
          timeZone: null,
        });
      }}
    />
  );
}
