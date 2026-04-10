import {
  CompatibilityCallToolResultSchema,
  type CallToolResult,
} from "@modelcontextprotocol/sdk/types.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createServer } from "./index.js";
import { configureAppEnvironment } from "./handlers.js";
import {
  handleShowDatabase,
  loadUiHtml,
  NOTION_API_ORIGIN,
  renderMarkdownTable,
} from "./handlers.js";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  configureAppEnvironment({
    services: {
      notionClient: {
        queryDatabase: async () => [],
        fetchSchema: async () => [],
        fetchDatabaseMeta: async () => ({
          title: "Roadmap",
          iconEmoji: "📝",
        }),
        updatePageProperties: async () => ({ id: "page_1" } as never),
      },
      schemaAnalyser: {
        analyse: async () => [],
      },
    },
    bootstrap: null,
  });
});

describe("renderMarkdownTable", () => {
  it("renders the fallback table without filters", () => {
    const markdown = renderMarkdownTable({ database_id: "db_123" });

    expect(markdown).toContain("Tasks database preview for `db_123`.");
    expect(markdown).toContain("Filters: none");
    expect(markdown).toContain("| API refactor | In Progress | 2026-04-10 |");
  });

  it("renders active filters when they are provided", () => {
    const markdown = renderMarkdownTable({
      database_id: "db_456",
      filter: { status: "In Progress" },
    });

    expect(markdown).toContain('Filters: `{"status":"In Progress"}`');
  });
});

describe("loadUiHtml", () => {
  it("reads the bundled UI shell", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "notion-lens-"));
    tempDirs.push(dir);

    await writeFile(path.join(dir, "ui.html"), "<html>table shell</html>", "utf8");

    await expect(loadUiHtml(dir)).resolves.toBe("<html>table shell</html>");
  });

  it("fails when the bundled UI is missing", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "notion-lens-"));
    tempDirs.push(dir);

    await expect(loadUiHtml(dir)).rejects.toThrow(
      /Failed to load dist\/ui\.html/,
    );
  });
});

describe("createServer", () => {
  it("registers the app tool and returns markdown fallback content", async () => {
    configureAppEnvironment({
      services: {
        notionClient: {
          queryDatabase: async () => [
            {
              id: "row_1",
              url: "https://notion.so/row_1",
              title: "API refactor",
              createdTime: "2026-04-09T00:00:00.000Z",
              lastEditedTime: "2026-04-09T00:00:00.000Z",
              properties: {
                Status: "In Progress",
                "Due Date": { start: "2026-04-09", end: null, timeZone: null },
              },
              raw: {} as never,
            },
          ],
          fetchDatabaseMeta: async () => ({
            title: "Tasks",
            iconEmoji: "🗂️",
          }),
          fetchSchema: async () => [],
          updatePageProperties: async () => ({ id: "page_1" } as never),
        },
        schemaAnalyser: {
          analyse: async () => [],
        },
      },
    });
    const server = createServer();
    const client = new Client({
      name: "notion-lens-test-client",
      version: "1.0.0",
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    const tools = await client.listTools();
    const showDatabaseTool = tools.tools.find((tool) => tool.name === "show_database");

    expect(showDatabaseTool).toBeDefined();
    expect(showDatabaseTool?._meta?.["ui/resourceUri"]).toBe("ui://notion-lens/table");
    expect(tools.tools.some((tool) => tool.name === "update_row")).toBe(true);

    const result = (await client.callTool({
      name: "show_database",
      arguments: {
        database_id: "tasks_db",
      },
    }, CompatibilityCallToolResultSchema)) as CallToolResult;

    const firstContent = result.content[0];

    expect(firstContent?.type).toBe("text");
    expect(firstContent?.type === "text" ? firstContent.text : "").toContain(
      "Tasks database preview for `tasks_db`.",
    );

    await Promise.all([client.close(), server.close()]);
  });

  it("serves the registered UI resource", async () => {
    configureAppEnvironment({
      services: {
        notionClient: {
          queryDatabase: async () => [
            {
              id: "row_1",
              url: "https://notion.so/row_1",
              title: "API refactor",
              createdTime: "2026-04-09T00:00:00.000Z",
              lastEditedTime: "2026-04-09T00:00:00.000Z",
              properties: {
                Status: "In Progress",
                "Due Date": { start: "2026-04-09", end: null, timeZone: null },
              },
              raw: {} as never,
            },
          ],
          fetchDatabaseMeta: async () => ({
            title: "Tasks",
            iconEmoji: "🗂️",
          }),
          fetchSchema: async () => [
            {
              id: "title",
              name: "Name",
              type: "title",
              description: null,
            },
          ],
          updatePageProperties: async () => ({ id: "page_1" } as never),
        },
        schemaAnalyser: {
          analyse: async () => [],
        },
      },
    });
    await handleShowDatabase({
      database_id: "tasks_db",
    });
    const server = createServer();
    const client = new Client({
      name: "notion-lens-test-client",
      version: "1.0.0",
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    const resources = await client.listResources();
    const tableResource = resources.resources.find(
      (resource) => resource.uri === "ui://notion-lens/table",
    );
    const resourceMeta = tableResource?._meta as
      | { ui?: { csp?: { connectDomains?: string[] } } }
      | undefined;

    expect(tableResource).toBeDefined();
    expect(resourceMeta?.ui?.csp?.connectDomains).toEqual([
      NOTION_API_ORIGIN,
    ]);

    const result = await client.readResource({
      uri: "ui://notion-lens/table",
    });
    const firstContent = result.contents[0];

    expect(firstContent?.mimeType).toBe("text/html;profile=mcp-app");
    expect(firstContent && "text" in firstContent ? firstContent.text : "").toContain(
      "<div id=\"app\"></div>",
    );

    await Promise.all([client.close(), server.close()]);
  });

  it("returns a context summary for update_row", async () => {
    configureAppEnvironment({
      services: {
        notionClient: {
          queryDatabase: async () => [],
          fetchSchema: async () => [],
          fetchDatabaseMeta: async () => ({
            title: "Tasks",
            iconEmoji: "🗂️",
          }),
          updatePageProperties: async () => ({ id: "page_1" } as never),
        },
        schemaAnalyser: {
          analyse: async () => [],
        },
      },
      bootstrap: {
        databaseId: "tasks_db",
        databaseTitle: "Tasks",
        iconEmoji: "🗂️",
        notionUrl: "https://www.notion.so/tasksdb",
        rows: [
          {
            id: "row_123",
            url: "https://notion.so/row_123",
            title: "API refactor",
            createdTime: "2026-04-09T00:00:00.000Z",
            lastEditedTime: "2026-04-09T00:00:00.000Z",
            properties: {
              Status: "In Progress",
            },
            raw: {} as never,
          },
        ],
        schema: [
          {
            id: "status",
            name: "Status",
            type: "status",
            description: null,
          },
        ],
        editorConfigs: [],
        truncated: false,
      },
    });
    const server = createServer();
    const client = new Client({
      name: "notion-lens-test-client",
      version: "1.0.0",
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    const result = (await client.callTool({
      name: "update_row",
      arguments: {
        database_id: "tasks_db",
        row_id: "row_123",
        property_id: "status",
        previous_value: "In Progress",
        view_row_count: 1,
        value: "Done",
      },
    }, CompatibilityCallToolResultSchema)) as CallToolResult;
    const firstContent = result.content[0];

    expect(firstContent?.type).toBe("text");
    expect(firstContent?.type === "text" ? firstContent.text : "").toContain(
      "User updated Status on API refactor from In Progress to Done. Database now has 1 rows matching current filters.",
    );

    await Promise.all([client.close(), server.close()]);
  });
});
