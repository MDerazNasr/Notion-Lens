import type { PropertySchema } from "../../src/types/index.js";
import { AppLayout } from "./components/AppLayout.js";
import { FilterBar } from "./components/FilterBar.js";
import { PageHeader } from "./components/PageHeader.js";
import { Table } from "./components/Table.js";
import { useMCPBridge } from "./hooks/useMCPBridge.js";
import { useTableState } from "./hooks/useTableState.js";
import { useTheme } from "./hooks/useTheme.js";
import type { UiBootstrapData } from "./types.js";

type AppProps = {
  bootstrap: UiBootstrapData;
};

export function App({ bootstrap }: AppProps) {
  const tableState = useTableState(bootstrap.rows);
  const bridge = useMCPBridge();
  useTheme(bridge.hostContext);
  const hasActiveFilters = Object.values(tableState.filters).some((values) => values.length > 0);
  const isEmptyDatabase = bootstrap.rows.length === 0 && !hasActiveFilters;
  const pageTitle = bootstrap.databaseTitle ?? "Database View";
  const sidebarItems = buildSidebarItems(bootstrap, tableState);

  return (
    <AppLayout
      header={
        <PageHeader
          breadcrumbs={["Workspace", "Notion Lens", pageTitle]}
          title={pageTitle}
          iconEmoji={bootstrap.iconEmoji}
          subtitle={`${tableState.rows.length} visible ${pluralize("entry", tableState.rows.length)}`}
          shareUrl={bootstrap.notionUrl}
        />
      }
      sidebarTitle="Notion Lens"
      sidebarSubtitle={pageTitle}
      sidebarItems={sidebarItems}
      sidebarFooterHref={bootstrap.notionUrl}
    >
      <main className="app-shell">
        {bootstrap.truncated ? (
          <div className="table-banner" role="status">
            Showing first 200 rows. Use a filter to narrow results.
          </div>
        ) : null}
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
            tableState.commitEdit(
              rowId,
              propertyName,
              nextValue,
              async ({ nextValue, previousValue, viewRowCount }) => {
                const property = bootstrap.schema.find((entry) => entry.name === propertyName);
                const result = await bridge.callServerTool("update_row", {
                  database_id: bootstrap.databaseId ?? "demo-database",
                  row_id: rowId,
                  property_id: property?.id ?? propertyName,
                  previous_value: previousValue,
                  view_row_count: viewRowCount,
                  value: nextValue,
                });
                const contextSummary = readContextSummary(result);

                if (contextSummary) {
                  try {
                    await bridge.updateModelContext({
                      content: [
                        {
                          type: "text",
                          text: contextSummary,
                        },
                      ],
                      structuredContent: {
                        contextSummary,
                      },
                    });
                  } catch {}
                }
              },
            )
          }
          isLoading={bootstrap.isLoading}
          emptyState={
            isEmptyDatabase
              ? {
                  message: "This database has no rows.",
                  ctaHref: bootstrap.notionUrl ?? buildDatabaseUrl(bootstrap.databaseId),
                  ctaLabel: "Open in Notion",
                }
              : {
                  message: "No results match your filters.",
                }
          }
        />
      </main>
    </AppLayout>
  );
}

function buildSidebarItems(
  bootstrap: UiBootstrapData,
  tableState: ReturnType<typeof useTableState>,
) {
  const statusProperty = bootstrap.schema.find(
    (property) =>
      (property.type === "status" || property.type === "select") &&
      property.options &&
      property.options.length > 0,
  );
  const totalFilterCount = Object.keys(tableState.filters).length;
  const items = [
    {
      id: "all",
      label: "All entries",
      count: bootstrap.rows.length,
      active: totalFilterCount === 0,
      onClick: () => tableState.clearAllFilters(),
    },
  ];

  if (!statusProperty?.options) {
    return items;
  }

  return [
    ...items,
    ...statusProperty.options.slice(0, 6).map((option) => ({
      id: option.id,
      label: option.name,
      count: countRowsByOption(bootstrap, statusProperty, option.name),
      active:
        totalFilterCount === 1 &&
        (tableState.filters[statusProperty.name] ?? []).length === 1 &&
        tableState.filters[statusProperty.name]?.[0] === option.name,
      onClick: () => {
        tableState.clearAllFilters();
        tableState.setFilter(statusProperty.name, [option.name]);
      },
    })),
  ];
}

function countRowsByOption(
  bootstrap: UiBootstrapData,
  property: PropertySchema,
  optionName: string,
) {
  return bootstrap.rows.filter((row) => row.properties[property.name] === optionName).length;
}

function pluralize(label: string, count: number) {
  return count === 1 ? label : `${label}s`;
}

function readContextSummary(result: unknown): string | null {
  if (!result || typeof result !== "object") {
    return null;
  }

  const structuredContent =
    "structuredContent" in result &&
    result.structuredContent &&
    typeof result.structuredContent === "object"
      ? result.structuredContent
      : null;

  if (
    structuredContent &&
    "contextSummary" in structuredContent &&
    typeof structuredContent.contextSummary === "string"
  ) {
    return structuredContent.contextSummary;
  }

  const content =
    "content" in result && Array.isArray(result.content) ? result.content : null;
  const firstContent = content?.[0];

  return firstContent &&
    typeof firstContent === "object" &&
    "type" in firstContent &&
    firstContent.type === "text" &&
    "text" in firstContent &&
    typeof firstContent.text === "string"
    ? firstContent.text
    : null;
}

function buildDatabaseUrl(databaseId?: string): string {
  if (!databaseId) {
    return "https://www.notion.so";
  }

  return `https://www.notion.so/${databaseId.replaceAll("-", "")}`;
}
