import { FilterBar } from "./components/FilterBar.js";
import { Table } from "./components/Table.js";
import { useTableState } from "./hooks/useTableState.js";
import type { UiBootstrapData } from "./types.js";

type AppProps = {
  bootstrap: UiBootstrapData;
};

export function App({ bootstrap }: AppProps) {
  const tableState = useTableState(bootstrap.rows);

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
        onToggleSort={tableState.setSort}
        isLoading={bootstrap.isLoading}
      />
    </main>
  );
}
