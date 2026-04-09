import type { DatabaseRow, PropertySchema } from "../../src/types/index.js";

export type SortDirection = "ascending" | "descending";

export type SortState = {
  propertyName: string;
  direction: SortDirection;
} | null;

export type UiBootstrapData = {
  databaseId?: string;
  rows: DatabaseRow[];
  schema: PropertySchema[];
  isLoading?: boolean;
  maxRows?: number;
};

export type EditingCell = {
  rowId: string;
  propertyName: string;
} | null;

export type TableState = {
  rows: DatabaseRow[];
  sort: SortState;
  filters: Record<string, string[]>;
  editingCell: EditingCell;
  selectedRows: string[];
  savedRowId: string | null;
  errorCell: EditingCell;
  setSort: (propertyName: string) => void;
  setFilter: (propertyName: string, values: string[]) => void;
  clearFilter: (propertyName: string) => void;
  startEditing: (rowId: string, propertyName: string) => void;
  cancelEditing: () => void;
  commitEdit: (
    rowId: string,
    propertyName: string,
    nextValue: DatabaseRow["properties"][string],
    onCommit: (args: {
      rowId: string;
      propertyName: string;
      previousValue: DatabaseRow["properties"][string];
      nextValue: DatabaseRow["properties"][string];
    }) => Promise<void>,
  ) => Promise<void>;
};
