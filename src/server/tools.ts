import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  handleShowDatabase,
  handleUpdateRow,
  NOTION_API_ORIGIN,
  readTableResource,
  TABLE_RESOURCE_URI,
} from "./handlers.js";

const showDatabaseInputSchema = {
  database_id: z.string().min(1),
  filter: z.record(z.string(), z.unknown()).optional(),
};

const updateRowInputSchema = {
  database_id: z.string().min(1),
  row_id: z.string().min(1),
  property_id: z.string().min(1),
  previous_value: z.unknown().optional(),
  view_row_count: z.number().int().nonnegative().optional(),
  value: z.unknown(),
};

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
    async ({ database_id, filter }) =>
      handleShowDatabase(filter ? { database_id, filter } : { database_id }),
  );

  server.registerTool(
    "update_row",
    {
      title: "Update row",
      description: "Update a Notion database row.",
      inputSchema: updateRowInputSchema,
    },
    handleUpdateRow,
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
      _meta: {
        ui: {
          csp: {
            connectDomains: [NOTION_API_ORIGIN],
          },
        },
      },
    },
    readTableResource,
  );
}
