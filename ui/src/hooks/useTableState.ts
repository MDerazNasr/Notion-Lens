import { useMemo, useState } from "react";
import type { DatabaseRow } from "../../../src/types/index.js";
import type { SortState, TableState } from "../types.js";

export function useTableState(initialRows: DatabaseRow[]): TableState {
  const [sort, setSortState] = useState<SortState>(null);
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const rows = useMemo(
    () => sortRows(filterRows(initialRows, filters), sort),
    [filters, initialRows, sort],
  );

  return {
    rows,
    sort,
    filters,
    setSort(propertyName: string) {
      setSortState((currentSort) => getNextSortState(currentSort, propertyName));
    },
    setFilter(propertyName: string, values: string[]) {
      setFilters((currentFilters) => ({
        ...currentFilters,
        [propertyName]: values,
      }));
    },
    clearFilter(propertyName: string) {
      setFilters((currentFilters) => {
        const nextFilters = { ...currentFilters };
        delete nextFilters[propertyName];
        return nextFilters;
      });
    },
  };
}

export function getNextSortState(
  currentSort: SortState,
  propertyName: string,
): SortState {
  if (!currentSort || currentSort.propertyName !== propertyName) {
    return {
      propertyName,
      direction: "ascending",
    };
  }

  if (currentSort.direction === "ascending") {
    return {
      propertyName,
      direction: "descending",
    };
  }

  return null;
}

export function filterRows(
  rows: DatabaseRow[],
  filters: Record<string, string[]>,
): DatabaseRow[] {
  const entries = Object.entries(filters).filter(([, values]) => values.length > 0);

  if (entries.length === 0) {
    return rows;
  }

  return rows.filter((row) =>
    entries.every(([propertyName, values]) =>
      doesRowMatchFilter(row.properties[propertyName], values),
    ),
  );
}

function sortRows(rows: DatabaseRow[], sort: SortState): DatabaseRow[] {
  if (!sort) {
    return rows;
  }

  return [...rows].sort((leftRow, rightRow) => {
    const leftValue = stringifySortValue(leftRow, sort.propertyName);
    const rightValue = stringifySortValue(rightRow, sort.propertyName);
    const direction = sort.direction === "ascending" ? 1 : -1;

    return leftValue.localeCompare(rightValue, undefined, {
      numeric: true,
      sensitivity: "base",
    }) * direction;
  });
}

function stringifySortValue(row: DatabaseRow, propertyName: string): string {
  if (propertyName === "Name" || propertyName === "title") {
    return row.title;
  }

  const value = row.properties[propertyName];

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number") {
    return String(value);
  }

  if (typeof value === "boolean") {
    return value ? "1" : "0";
  }

  if (Array.isArray(value)) {
    return value.join(", ");
  }

  if (value && typeof value === "object" && "start" in value) {
    return value.start ?? "";
  }

  return "";
}

function doesRowMatchFilter(
  value: DatabaseRow["properties"][string],
  values: string[],
): boolean {
  if (typeof value === "string") {
    return values.includes(value);
  }

  if (Array.isArray(value)) {
    return value.some((entry) => values.includes(entry));
  }

  return false;
}
