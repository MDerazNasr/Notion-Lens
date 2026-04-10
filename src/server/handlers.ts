import { RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createSchemaAnalyser, type CellEditorConfig, type SchemaAnalyser } from "../notion/analyser.js";
import { createNotionClient, type NotionClient } from "../notion/client.js";
import { buildPropertyPatch } from "../notion/patch.js";
import type { DatabaseRow, FilterParam, PropertySchema, RowPropertyValue } from "../types/index.js";

const DIST_DIR = path.resolve(process.cwd(), "dist");
export const NOTION_API_ORIGIN = "https://api.notion.com";
export const TABLE_RESOURCE_URI = "ui://notion-lens/table";

type ShowDatabaseArgs = {
  database_id: string;
  filter?: Record<string, unknown> | undefined;
};

type UpdateRowArgs = {
  database_id: string;
  row_id: string;
  property_id: string;
  previous_value?: unknown | undefined;
  view_row_count?: number | undefined;
  value: unknown;
};

type UiBootstrapData = {
  databaseId: string;
  databaseTitle: string;
  iconEmoji: string | null;
  notionUrl: string;
  rows: DatabaseRow[];
  schema: PropertySchema[];
  editorConfigs: CellEditorConfig[];
  truncated: boolean;
};

type AppServices = {
  notionClient: Pick<
    NotionClient,
    "queryDatabase" | "fetchSchema" | "fetchDatabaseMeta" | "updatePageProperties"
  >;
  schemaAnalyser: Pick<SchemaAnalyser, "analyse">;
};

const appState: {
  bootstrap: UiBootstrapData | null;
} = {
  bootstrap: null,
};

let appServices: AppServices = {
  notionClient: undefined as unknown as AppServices["notionClient"],
  schemaAnalyser: undefined as unknown as AppServices["schemaAnalyser"],
};

export function configureAppEnvironment(options?: {
  services?: Partial<AppServices>;
  bootstrap?: UiBootstrapData | null;
}): void {
  appServices = {
    notionClient: options?.services?.notionClient ?? createNotionClient(),
    schemaAnalyser: options?.services?.schemaAnalyser ?? createSchemaAnalyser(),
  };
  appState.bootstrap = options?.bootstrap ?? null;
}

export async function loadUiHtml(
  distDir: string = DIST_DIR,
): Promise<string> {
  try {
    return await readFile(path.join(distDir, "ui.html"), "utf8");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    throw new Error(`Failed to load dist/ui.html: ${message}`);
  }
}

export function renderMarkdownTable(
  args: ShowDatabaseArgs,
  rows: DatabaseRow[] = buildFallbackRows(),
): string {
  const filterText = formatFilter(args.filter);
  const previewRows = rows.slice(0, 3);

  return [
    `Tasks database preview for \`${args.database_id}\`.`,
    "",
    filterText,
    "",
    "| Task | Status | Due date |",
    "| --- | --- | --- |",
    ...previewRows.map((row) => {
      const status = typeof row.properties.Status === "string" ? row.properties.Status : "";
      const dueDate =
        row.properties["Due Date"] &&
        typeof row.properties["Due Date"] === "object" &&
        "start" in row.properties["Due Date"]
          ? row.properties["Due Date"].start ?? ""
          : "";

      return `| ${row.title} | ${status} | ${dueDate} |`;
    }),
  ].join("\n");
}

export async function handleShowDatabase(args: ShowDatabaseArgs) {
  const services = getAppServices();
  const rows = await services.notionClient.queryDatabase(
    args.database_id,
    args.filter as FilterParam | undefined,
  );
  const schema = await services.notionClient.fetchSchema(args.database_id);
  const databaseMeta = await services.notionClient.fetchDatabaseMeta(args.database_id);
  const editorConfigs = await services.schemaAnalyser.analyse(args.database_id, schema);

  appState.bootstrap = {
    databaseId: args.database_id,
    databaseTitle: databaseMeta.title,
    iconEmoji: databaseMeta.iconEmoji,
    notionUrl: buildDatabaseUrl(args.database_id),
    rows,
    schema,
    editorConfigs,
    truncated: rows.length >= 200,
  };

  return {
    content: [
      {
        type: "text" as const,
        text: renderMarkdownTable(args, rows),
      },
    ],
    structuredContent: {
      rowCount: rows.length,
      editorConfigCount: editorConfigs.length,
      truncated: rows.length >= 200,
    },
  };
}

export async function handleUpdateRow(args: UpdateRowArgs) {
  const services = getAppServices();
  const bootstrap = appState.bootstrap;

  if (!bootstrap || bootstrap.databaseId !== args.database_id) {
    throw new Error("No loaded database state is available for updates.");
  }

  const property = bootstrap.schema.find((entry) => entry.id === args.property_id);
  const row = bootstrap.rows.find((entry) => entry.id === args.row_id);

  if (!row) {
    throw new Error(`Row \`${args.row_id}\` was not found in the loaded database.`);
  }

  if (!property) {
    throw new Error(`Property \`${args.property_id}\` was not found in the loaded schema.`);
  }

  const nextValue = args.value as RowPropertyValue;
  const patch = buildPropertyPatch(property, nextValue);

  await services.notionClient.updatePageProperties(args.row_id, {
    [args.property_id]: patch,
  });

  appState.bootstrap = {
    ...bootstrap,
    rows: bootstrap.rows.map((row) =>
      row.id === args.row_id
        ? {
            ...row,
            title:
              property.type === "title" && typeof nextValue === "string"
                ? nextValue
                : row.title,
            properties: {
              ...row.properties,
              [property.name]: nextValue,
            },
          }
        : row,
    ),
  };

  const pageTitle =
    appState.bootstrap.rows.find((row) => row.id === args.row_id)?.title ?? "Untitled";
  const contextSummary = buildContextSummary({
    pageTitle,
    previousValue: args.previous_value ?? row.properties[property.name],
    propertyName: property.name,
    nextValue,
    rowCount: args.view_row_count ?? appState.bootstrap.rows.length,
  });

  return {
    content: [
      {
        type: "text" as const,
        text: contextSummary,
      },
    ],
    structuredContent: {
      ok: true,
      contextSummary,
      propertyId: args.property_id,
      propertyName: property.name,
      rowId: args.row_id,
      value: nextValue,
    },
  };
}

export async function readTableResource() {
  const html = await loadUiHtml();
  const bootstrapScript = `<script>window.__NOTION_LENS_BOOTSTRAP__=${JSON.stringify(
    appState.bootstrap ?? {
      databaseId: "demo-database",
      databaseTitle: "Roadmap",
      iconEmoji: "📝",
      notionUrl: buildDatabaseUrl("demo-database"),
      rows: buildFallbackRows(),
      schema: buildFallbackSchema(),
      editorConfigs: [],
      truncated: false,
    },
  )};</script>`;

  return {
    contents: [
      {
        uri: TABLE_RESOURCE_URI,
        mimeType: RESOURCE_MIME_TYPE,
        text: injectBootstrap(html, bootstrapScript),
        _meta: {
          ui: {
            csp: {
              connectDomains: [NOTION_API_ORIGIN],
            },
          },
        },
      },
    ],
  };
}

function injectBootstrap(html: string, bootstrapScript: string): string {
  return html.replace("</head>", `${bootstrapScript}</head>`);
}

function formatFilter(filter?: Record<string, unknown>): string {
  if (!filter || Object.keys(filter).length === 0) {
    return "Filters: none";
  }

  return `Filters: \`${JSON.stringify(filter)}\``;
}

function buildContextSummary(args: {
  pageTitle: string;
  propertyName: string;
  previousValue: unknown;
  nextValue: RowPropertyValue;
  rowCount: number;
}) {
  return `User updated ${args.propertyName} on ${args.pageTitle} from ${stringifyValue(
    args.previousValue,
  )} to ${stringifyValue(args.nextValue)}. Database now has ${args.rowCount} rows matching current filters.`;
}

function buildDatabaseUrl(databaseId: string): string {
  return `https://www.notion.so/${databaseId.replaceAll("-", "")}`;
}

function stringifyValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.join(", ");
  }

  if (value && typeof value === "object" && "start" in value) {
    return String(value.start ?? "");
  }

  if (value === null || value === undefined) {
    return "empty";
  }

  return JSON.stringify(value);
}

function buildFallbackSchema(): PropertySchema[] {
  return [
    {
      id: "title",
      name: "Name",
      type: "title",
      description: null,
    },
    {
      id: "status",
      name: "Status",
      type: "status",
      description: null,
      options: [
        { id: "done", name: "Done", color: "#1f7a4a", description: null },
        { id: "progress", name: "In Progress", color: "#977422", description: null },
        { id: "none", name: "Not Started", color: "#787774", description: null },
      ],
      groups: [],
    },
    {
      id: "due_date",
      name: "Due Date",
      type: "date",
      description: null,
    },
  ];
}

function buildFallbackRows(): DatabaseRow[] {
  return [
    {
      id: "row_1",
      url: "https://notion.so/row_1",
      title: "API refactor",
      createdTime: "2026-04-09T00:00:00.000Z",
      lastEditedTime: "2026-04-09T00:00:00.000Z",
      properties: {
        Status: "In Progress",
        "Due Date": {
          start: "2026-04-10",
          end: null,
          timeZone: null,
        },
      },
      raw: {} as never,
    },
    {
      id: "row_2",
      url: "https://notion.so/row_2",
      title: "Landing page polish",
      createdTime: "2026-04-09T00:00:00.000Z",
      lastEditedTime: "2026-04-09T00:00:00.000Z",
      properties: {
        Status: "Not Started",
        "Due Date": {
          start: "2026-04-12",
          end: null,
          timeZone: null,
        },
      },
      raw: {} as never,
    },
    {
      id: "row_3",
      url: "https://notion.so/row_3",
      title: "Release notes",
      createdTime: "2026-04-09T00:00:00.000Z",
      lastEditedTime: "2026-04-09T00:00:00.000Z",
      properties: {
        Status: "Done",
        "Due Date": {
          start: "2026-04-05",
          end: null,
          timeZone: null,
        },
      },
      raw: {} as never,
    },
  ];
}

function getAppServices(): AppServices {
  if (!appServices.notionClient || !appServices.schemaAnalyser) {
    appServices = {
      notionClient: createNotionClient(),
      schemaAnalyser: createSchemaAnalyser(),
    };
  }

  return appServices;
}
