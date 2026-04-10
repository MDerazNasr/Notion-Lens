import { useEffect, useMemo, useState } from "react";
import type { DatabaseRow } from "../../../src/types/index.js";
import type { EditingCell, SortState, TableState } from "../types.js";

export function useTableState(initialRows: DatabaseRow[]): TableState {
  const [localRows, setLocalRows] = useState(initialRows);
  const [sort, setSortState] = useState<SortState>(null);
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [editingCell, setEditingCell] = useState<EditingCell>(null);
  const [savedRowId, setSavedRowId] = useState<string | null>(null);
  const [errorCell, setErrorCell] = useState<EditingCell>(null);
  const rows = useMemo(
    () => sortRows(filterRows(localRows, filters), sort),
    [filters, localRows, sort],
  );

  useEffect(() => {
    setLocalRows(initialRows);
  }, [initialRows]);

  return {
    rows,
    sort,
    filters,
    editingCell,
    selectedRows: [],
    savedRowId,
    errorCell,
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
    clearAllFilters() {
      setFilters({});
    },
    startEditing(rowId: string, propertyName: string) {
      setEditingCell({ rowId, propertyName });
    },
    cancelEditing() {
      setEditingCell(null);
    },
    async commitEdit(rowId, propertyName, nextValue, onCommit) {
      const row = localRows.find((entry) => entry.id === rowId);
      const previousValue = row?.properties[propertyName];

      if (!row || previousValue === undefined) {
        setEditingCell(null);
        return;
      }

      const nextRows = localRows.map((entry) =>
        entry.id === rowId
          ? {
              ...entry,
              properties: {
                ...entry.properties,
                [propertyName]: nextValue,
              },
            }
          : entry,
      );
      const nextViewRowCount = filterRows(nextRows, filters).length;

      setEditingCell(null);
      setErrorCell(null);
      setLocalRows(nextRows);

      try {
        await onCommit({
          rowId,
          propertyName,
          previousValue,
          nextValue,
          viewRowCount: nextViewRowCount,
        });
        setSavedRowId(rowId);
        setTimeout(() => {
          setSavedRowId((current) => (current === rowId ? null : current));
        }, 300);
      } catch {
        setLocalRows((currentRows) =>
          currentRows.map((entry) =>
            entry.id === rowId
              ? {
                  ...entry,
                  properties: {
                    ...entry.properties,
                    [propertyName]: previousValue,
                  },
                }
              : entry,
          ),
        );
        setErrorCell({ rowId, propertyName });
        setTimeout(() => {
          setErrorCell((current) =>
            current?.rowId === rowId && current.propertyName === propertyName
              ? null
              : current,
          );
        }, 500);
      }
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
