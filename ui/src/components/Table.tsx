import type { DatabaseRow, PropertySchema } from "../../../src/types/index.js";
import type { EditingCell, SortState } from "../types.js";
import { SortHeader } from "./SortHeader.js";
import { TableRow } from "./TableRow.js";

type TableProps = {
  rows: DatabaseRow[];
  schema: PropertySchema[];
  sort: SortState;
  editingCell: EditingCell;
  savedRowId: string | null;
  errorCell: EditingCell;
  onToggleSort: (propertyName: string) => void;
  onStartEditing: (rowId: string, propertyName: string) => void;
  onCancelEditing: () => void;
  onCommitEdit: (
    rowId: string,
    propertyName: string,
    nextValue: DatabaseRow["properties"][string],
  ) => Promise<void>;
  isLoading?: boolean;
};

export function Table({
  rows,
  schema,
  sort,
  editingCell,
  savedRowId,
  errorCell,
  onToggleSort,
  onStartEditing,
  onCancelEditing,
  onCommitEdit,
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
            <TableRow
              key={row.id}
              row={row}
              schema={schema}
              editingCell={editingCell}
              saved={savedRowId === row.id}
              errorCell={errorCell}
              onStartEditing={onStartEditing}
              onCancelEditing={onCancelEditing}
              onCommitEdit={onCommitEdit}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
