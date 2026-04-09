import { RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import path from "node:path";
import { readFile } from "node:fs/promises";

const DIST_DIR = path.resolve(process.cwd(), "dist");
export const NOTION_API_ORIGIN = "https://api.notion.com";
export const TABLE_RESOURCE_URI = "ui://notion-lens/table";

type ShowDatabaseArgs = {
  database_id: string;
  filter?: Record<string, unknown>;
};

type UpdateRowArgs = {
  database_id: string;
  row_id: string;
  property_id: string;
  value: unknown;
};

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

export function renderMarkdownTable(args: ShowDatabaseArgs): string {
  const filterText = formatFilter(args.filter);

  return [
    `Tasks database preview for \`${args.database_id}\`.`,
    "",
    filterText,
    "",
    "| Task | Status | Due date |",
    "| --- | --- | --- |",
    "| API refactor | In Progress | 2026-04-09 |",
    "| Landing page polish | Not Started | 2026-04-12 |",
    "| Release notes | Done | 2026-04-05 |",
  ].join("\n");
}

export async function handleShowDatabase(args: ShowDatabaseArgs) {
  const markdown = renderMarkdownTable(args);

  return {
    content: [
      {
        type: "text" as const,
        text: markdown,
      },
    ],
  };
}

export async function handleUpdateRow(args: UpdateRowArgs) {
  return {
    content: [
      {
        type: "text" as const,
        text: `Queued update for row \`${args.row_id}\` property \`${args.property_id}\` in database \`${args.database_id}\`.`,
      },
    ],
    structuredContent: {
      ok: true,
      property_id: args.property_id,
      row_id: args.row_id,
      value: args.value,
    },
  };
}

export async function readTableResource() {
  const html = await loadUiHtml();

  return {
    contents: [
      {
        uri: TABLE_RESOURCE_URI,
        mimeType: RESOURCE_MIME_TYPE,
        text: html,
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

function formatFilter(filter?: Record<string, unknown>): string {
  if (!filter || Object.keys(filter).length === 0) {
    return "Filters: none";
  }

  return `Filters: \`${JSON.stringify(filter)}\``;
}
