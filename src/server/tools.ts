import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const DIST_DIR = path.resolve(process.cwd(), "dist");
export const TABLE_RESOURCE_URI = "ui://notion-lens/table";

const showDatabaseInputSchema = {
  database_id: z.string().min(1),
  filter: z.record(z.string(), z.unknown()).optional(),
};

type ShowDatabaseArgs = {
  database_id: string;
  filter?: Record<string, unknown>;
};

export async function loadUiHtml(
  distDir: string = DIST_DIR,
): Promise<string> {
  return readFile(path.join(distDir, "ui.html"), "utf8");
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

function formatFilter(filter?: Record<string, unknown>): string {
  if (!filter || Object.keys(filter).length === 0) {
    return "Filters: none";
  }

  return `Filters: \`${JSON.stringify(filter)}\``;
}

export function registerTools(server: McpServer): void {
  registerAppTool(
    server,
    "show_database",
    {
      title: "Show database",
      description: "Show a Notion database with an interactive table when supported.",
      inputSchema: showDatabaseInputSchema,
      _meta: {
        ui: {
          resourceUri: TABLE_RESOURCE_URI,
        },
      },
    },
    async ({ database_id, filter }) => {
      const markdown = renderMarkdownTable(
        filter ? { database_id, filter } : { database_id },
      );

      return {
        content: [
          {
            type: "text",
            text: markdown,
          },
        ],
      };
    },
  );
}

export function registerResources(server: McpServer): void {
  registerAppResource(
    server,
    "notion-lens-table",
    TABLE_RESOURCE_URI,
    {
      title: "Notion Lens table",
      description: "Interactive table shell for Notion Lens.",
      mimeType: RESOURCE_MIME_TYPE,
    },
    async () => {
      const html = await loadUiHtml();

      return {
        contents: [
          {
            uri: TABLE_RESOURCE_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: html,
          },
        ],
      };
    },
  );
}
