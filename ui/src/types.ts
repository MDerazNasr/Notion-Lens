import type { DatabaseRow, PropertySchema } from "../../src/types/index.js";

export type SortDirection = "ascending" | "descending";

export type SortState = {
  propertyName: string;
  direction: SortDirection;
} | null;

export type UiBootstrapData = {
  rows: DatabaseRow[];
  schema: PropertySchema[];
  isLoading?: boolean;
  maxRows?: number;
};

export type TableState = {
  rows: DatabaseRow[];
  sort: SortState;
  filters: Record<string, string[]>;
  setSort: (propertyName: string) => void;
  setFilter: (propertyName: string, values: string[]) => void;
  clearFilter: (propertyName: string) => void;
};
