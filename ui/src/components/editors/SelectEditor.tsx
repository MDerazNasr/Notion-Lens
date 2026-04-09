import type { PropertyOption } from "../../../../src/types/index.js";

type SelectEditorProps = {
  options: PropertyOption[];
  value: string;
  onCommit: (value: string) => Promise<void>;
};

export function SelectEditor({ options, value, onCommit }: SelectEditorProps) {
  return (
    <select
      autoFocus
      className="cell-editor cell-editor__input"
      defaultValue={value}
      onChange={(event) => {
        void onCommit(event.target.value);
      }}
    >
      {options.map((option) => (
        <option key={option.id} value={option.name}>
          {option.name}
        </option>
      ))}
    </select>
  );
}
