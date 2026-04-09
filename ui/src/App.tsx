import { FilterBar } from "./components/FilterBar.js";
import { Table } from "./components/Table.js";
import { useMCPBridge } from "./hooks/useMCPBridge.js";
import { useTableState } from "./hooks/useTableState.js";
import type { UiBootstrapData } from "./types.js";

type AppProps = {
  bootstrap: UiBootstrapData;
};

export function App({ bootstrap }: AppProps) {
  const tableState = useTableState(bootstrap.rows);
  const bridge = useMCPBridge();

  return (
    <main className="app-shell">
      <FilterBar
        schema={bootstrap.schema}
        filters={tableState.filters}
        onFilterChange={tableState.setFilter}
        onFilterClear={tableState.clearFilter}
      />
      <Table
        rows={tableState.rows}
        schema={bootstrap.schema}
        sort={tableState.sort}
        editingCell={tableState.editingCell}
        savedRowId={tableState.savedRowId}
        errorCell={tableState.errorCell}
        onToggleSort={tableState.setSort}
        onStartEditing={tableState.startEditing}
        onCancelEditing={tableState.cancelEditing}
        onCommitEdit={(rowId, propertyName, nextValue) =>
          tableState.commitEdit(rowId, propertyName, nextValue, async ({ nextValue, previousValue }) => {
            const property = bootstrap.schema.find((entry) => entry.name === propertyName);

            await bridge.callServerTool("update_row", {
              database_id: bootstrap.databaseId ?? "demo-database",
              row_id: rowId,
              property_id: property?.id ?? propertyName,
              previous_value: previousValue,
              value: nextValue,
            });
          })
        }
        isLoading={bootstrap.isLoading}
      />
    </main>
  );
}
