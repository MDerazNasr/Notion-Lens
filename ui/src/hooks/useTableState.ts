import { useMemo, useState } from "react";
import type { DatabaseRow } from "../../../src/types/index.js";
import type { SortState, TableState } from "../types.js";

export function useTableState(initialRows: DatabaseRow[]): TableState {
  const [sort, setSortState] = useState<SortState>(null);
  const rows = useMemo(() => sortRows(initialRows, sort), [initialRows, sort]);

  return {
    rows,
    sort,
    setSort(propertyName: string) {
      setSortState((currentSort) => getNextSortState(currentSort, propertyName));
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
