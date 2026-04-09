type StatusEditorProps = {
  value: string;
  onCommit: (value: string) => Promise<void>;
};

const STATUS_OPTIONS = ["Done", "In Progress", "Not Started"] as const;

export function StatusEditor({ value, onCommit }: StatusEditorProps) {
  return (
    <div className="status-editor">
      {STATUS_OPTIONS.map((option) => {
        const className =
          option === value ? `status-pill status-pill--${toStatusClass(option)} status-pill--active` : `status-pill status-pill--${toStatusClass(option)}`;

        return (
          <button
            className={className}
            key={option}
            type="button"
            onClick={() => {
              void onCommit(option);
            }}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

function toStatusClass(value: string) {
  if (value === "Done") {
    return "done";
  }

  if (value === "In Progress") {
    return "progress";
  }

  return "none";
}
