import type { DatabaseRow, PropertySchema } from "../../../src/types/index.js";
import type { EditingCell } from "../types.js";
import { CheckboxEditor } from "./editors/CheckboxEditor.js";
import { DateEditor } from "./editors/DateEditor.js";
import { NumberEditor } from "./editors/NumberEditor.js";
import { SelectEditor } from "./editors/SelectEditor.js";
import { StatusEditor } from "./editors/StatusEditor.js";
import { TextEditor } from "./editors/TextEditor.js";

type TableRowProps = {
  row: DatabaseRow;
  schema: PropertySchema[];
  editingCell: EditingCell;
  saved: boolean;
  errorCell: EditingCell;
  onStartEditing: (rowId: string, propertyName: string) => void;
  onCancelEditing: () => void;
  onCommitEdit: (
    rowId: string,
    propertyName: string,
    nextValue: DatabaseRow["properties"][string],
  ) => Promise<void>;
};

export function TableRow({
  row,
  schema,
  editingCell,
  saved,
  errorCell,
  onStartEditing,
  onCancelEditing,
  onCommitEdit,
}: TableRowProps) {
  const visibleSchema = schema.filter((property) => property.name !== "Name");
  const rowClassName = saved ? "table-row table-row--saved" : "table-row";

  return (
    <tr className={rowClassName}>
      <td className="table-cell table-cell--sticky table-cell--title">
        <a className="table-title-link" href={row.url} rel="noreferrer" target="_blank">
          {row.title}
        </a>
      </td>
      {visibleSchema.map((property) => {
        const isEditing =
          editingCell?.rowId === row.id && editingCell.propertyName === property.name;
        const hasError =
          errorCell?.rowId === row.id && errorCell.propertyName === property.name;
        const editable = isEditableProperty(property.type);
        const cellClassName = hasError
          ? `table-cell table-cell--${getCellClassName(property.type)} table-cell--error`
          : editable
            ? `table-cell table-cell--${getCellClassName(property.type)} table-cell--editable`
            : `table-cell table-cell--${getCellClassName(property.type)} table-cell--readonly`;

        return (
          <td
            className={cellClassName}
            key={`${row.id}-${property.id}`}
            onClick={() => {
              if (editable) {
                onStartEditing(row.id, property.name);
              }
            }}
          >
            {isEditing ? (
              <CellEditor
                property={property}
                value={row.properties[property.name]}
                onCancel={onCancelEditing}
                onCommit={(nextValue) => onCommitEdit(row.id, property.name, nextValue)}
              />
            ) : (
              renderCellValue(property, row.properties[property.name])
            )}
          </td>
        );
      })}
    </tr>
  );
}

function getCellClassName(type: PropertySchema["type"]) {
  if (type === "title" || type === "rich_text" || type === "url") {
    return "text";
  }

  if (type === "multi_select" || type === "select" || type === "status") {
    return "tag";
  }

  if (type === "number" || type === "date") {
    return "compact";
  }

  return "default";
}

function CellEditor({
  property,
  value,
  onCancel,
  onCommit,
}: {
  property: PropertySchema;
  value: DatabaseRow["properties"][string];
  onCancel: () => void;
  onCommit: (nextValue: DatabaseRow["properties"][string]) => Promise<void>;
}) {
  switch (property.type) {
    case "title":
    case "rich_text":
      return (
        <TextEditor
          value={typeof value === "string" ? value : ""}
          onCancel={onCancel}
          onCommit={onCommit}
        />
      );
    case "select":
      return (
        <SelectEditor
          options={property.options ?? []}
          value={typeof value === "string" ? value : ""}
          onCommit={onCommit}
        />
      );
    case "status":
      return (
        <StatusEditor
          value={typeof value === "string" ? value : ""}
          onCommit={onCommit}
        />
      );
    case "date":
      return (
        <DateEditor
          value={value && typeof value === "object" && "start" in value ? value.start ?? "" : ""}
          onCommit={onCommit}
        />
      );
    case "checkbox":
      return (
        <CheckboxEditor
          checked={typeof value === "boolean" ? value : false}
          onCommit={onCommit}
        />
      );
    case "number":
      return (
        <NumberEditor
          value={typeof value === "number" ? value : null}
          onCancel={onCancel}
          onCommit={onCommit}
        />
      );
    default:
      return renderCellValue(property, value);
  }
}

function renderCellValue(
  property: PropertySchema,
  value: DatabaseRow["properties"][string],
) {
  if ((property.type === "select" || property.type === "status") && typeof value === "string") {
    return <span className={getPillClassName(value)}>{value}</span>;
  }

  if (property.type === "multi_select" && Array.isArray(value)) {
    return (
      <span className="table-tag-list">
        {value.map((entry) => (
          <span className="table-tag" key={entry}>
            {entry}
          </span>
        ))}
      </span>
    );
  }

  if (property.type === "url" && typeof value === "string" && value !== "") {
    return (
      <a className="table-url-link" href={value} rel="noreferrer" target="_blank">
        {trimUrl(value)}
      </a>
    );
  }

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    return value.join(", ");
  }

  if (value && typeof value === "object" && "start" in value) {
    return value.start ?? "";
  }

  if (value && typeof value === "object" && "type" in value) {
    if (Array.isArray(value.value)) {
      return value.value
        .map((item) =>
          typeof item === "string"
            ? item
            : item && typeof item === "object" && "name" in item
              ? String(item.name)
              : "",
        )
        .join(", ");
    }

    return JSON.stringify(value.value);
  }

  return "";
}

function getPillClassName(value: string) {
  if (value === "Done" || value === "Completed" || value === "Easy") {
    return "status-pill status-pill--done";
  }

  if (value === "In Progress" || value === "Medium") {
    return "status-pill status-pill--progress";
  }

  if (value === "Hard" || value === "Need Review") {
    return "status-pill status-pill--alert";
  }

  return "status-pill status-pill--none";
}

function trimUrl(value: string) {
  return value.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function isEditableProperty(propertyType: PropertySchema["type"]) {
  return ["title", "rich_text", "number", "select", "status", "date", "checkbox"].includes(
    propertyType,
  );
}
