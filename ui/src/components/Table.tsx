import type { DatabaseRow, PropertySchema } from "../../../src/types/index.js";
import type { EditingCell, SortState } from "../types.js";
import { PropertyIcon } from "./PropertyIcon.js";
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
  emptyState: {
    message: string;
    ctaHref?: string;
    ctaLabel?: string;
  };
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
  emptyState,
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
        <div className="table-empty-state">
          <p className="table-empty">{emptyState.message}</p>
          {emptyState.ctaHref && emptyState.ctaLabel ? (
            <a
              className="table-empty__link"
              href={emptyState.ctaHref}
              rel="noreferrer"
              target="_blank"
            >
              {emptyState.ctaLabel}
            </a>
          ) : null}
        </div>
      </div>
    );
  }

  const visibleSchema = schema.filter((property) => property.name !== "Name");

  return (
    <div className="table-shell">
      <table className="table-grid">
        <thead>
          <tr>
            <th className="table-column table-column--sticky table-column--title">
              <SortHeader
                icon={<PropertyIcon type="title" />}
                label="Name"
                sort={sort?.propertyName === "Name" ? sort : null}
                onToggle={() => onToggleSort("Name")}
              />
            </th>
            {visibleSchema.map((property) => (
              <th
                className={`table-column table-column--${getColumnClassName(property.type)}`}
                key={property.id}
              >
                <SortHeader
                  icon={<PropertyIcon type={property.type} />}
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

function getColumnClassName(type: PropertySchema["type"]) {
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
