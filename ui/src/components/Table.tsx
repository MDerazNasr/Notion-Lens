import type { DatabaseRow, PropertySchema } from "../../../src/types/index.js";
import type { SortState } from "../types.js";
import { SortHeader } from "./SortHeader.js";

type TableProps = {
  rows: DatabaseRow[];
  schema: PropertySchema[];
  sort: SortState;
  onToggleSort: (propertyName: string) => void;
  isLoading?: boolean;
};

export function Table({
  rows,
  schema,
  sort,
  onToggleSort,
  isLoading = false,
}: TableProps) {
  if (isLoading) {
    return (
      <div className="table-shell">
        <div className="table-loading" aria-label="Loading rows">
          {Array.from({ length: 5 }).map((_, index) => (
            <div className="table-loading__row" key={`loading-${index}`}>
              <div className="table-loading__cell" />
              <div className="table-loading__cell" />
              <div className="table-loading__cell" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="table-shell table-shell--empty">
        <p className="table-empty">No results match your filters.</p>
      </div>
    );
  }

  const visibleSchema = schema.filter((property) => property.name !== "Name");

  return (
    <div className="table-shell">
      <table className="table-grid">
        <thead>
          <tr>
            <th>
              <SortHeader
                label="Name"
                sort={sort?.propertyName === "Name" ? sort : null}
                onToggle={() => onToggleSort("Name")}
              />
            </th>
            {visibleSchema.map((property) => (
              <th key={property.id}>
                <SortHeader
                  label={property.name}
                  sort={sort?.propertyName === property.name ? sort : null}
                  onToggle={() => onToggleSort(property.name)}
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="table-cell table-cell--title">{row.title}</td>
              {visibleSchema.map((property) => (
                <td className="table-cell" key={`${row.id}-${property.id}`}>
                  {formatCellValue(row.properties[property.name])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatCellValue(value: DatabaseRow["properties"][string]) {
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
