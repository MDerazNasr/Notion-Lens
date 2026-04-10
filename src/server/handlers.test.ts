import { afterEach, describe, expect, it, vi } from "vitest";
import {
  configureAppEnvironment,
  handleShowDatabase,
  handleUpdateRow,
  readTableResource,
} from "./handlers.js";

afterEach(() => {
  configureAppEnvironment({
    services: {
      notionClient: {
        queryDatabase: vi.fn(),
        fetchSchema: vi.fn(),
        fetchDatabaseMeta: vi.fn(),
        updatePageProperties: vi.fn(),
      },
      schemaAnalyser: {
        analyse: vi.fn(),
      },
    },
    bootstrap: null,
  });
});

describe("handlers", () => {
  it("loads real bootstrap data for the ui resource", async () => {
    configureAppEnvironment({
      services: {
        notionClient: {
          queryDatabase: vi.fn().mockResolvedValue([
            {
              id: "row_1",
              url: "https://notion.so/row_1",
              title: "API refactor",
              createdTime: "2026-04-09T00:00:00.000Z",
              lastEditedTime: "2026-04-09T00:00:00.000Z",
              properties: {
                Status: "In Progress",
              },
              raw: {} as never,
            },
          ]),
          fetchDatabaseMeta: vi.fn().mockResolvedValue({
            title: "Problem Tracker",
            iconEmoji: "🪲",
          }),
          fetchSchema: vi.fn().mockResolvedValue([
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
              options: [],
              groups: [],
            },
          ]),
          updatePageProperties: vi.fn(),
        },
        schemaAnalyser: {
          analyse: vi.fn().mockResolvedValue([
            {
              propertyId: "status",
              name: "Status",
              propertyType: "status",
              editor: "StatusEditor",
              readOnly: false,
            },
          ]),
        },
      },
    });

    await handleShowDatabase({
      database_id: "db_123",
    });
    const resource = await readTableResource();
    const text = resource.contents[0] && "text" in resource.contents[0]
      ? resource.contents[0].text
      : "";

    expect(text).toContain("\"databaseId\":\"db_123\"");
    expect(text).toContain("\"title\":\"API refactor\"");
  });

  it("patches a row and returns a context summary", async () => {
    const updatePageProperties = vi.fn().mockResolvedValue({});

    configureAppEnvironment({
      services: {
        notionClient: {
          queryDatabase: vi.fn(),
          fetchSchema: vi.fn(),
          fetchDatabaseMeta: vi.fn(),
          updatePageProperties,
        },
        schemaAnalyser: {
          analyse: vi.fn(),
        },
      },
      bootstrap: {
        databaseId: "db_123",
        databaseTitle: "Problem Tracker",
        iconEmoji: "🪲",
        notionUrl: "https://www.notion.so/db123",
        rows: [
          {
            id: "row_1",
            url: "https://notion.so/row_1",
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

    const result = await handleUpdateRow({
      database_id: "db_123",
      row_id: "row_1",
      property_id: "status",
      previous_value: "In Progress",
      view_row_count: 1,
      value: "Done",
    });
    const text = result.content[0]?.type === "text" ? result.content[0].text : "";

    expect(updatePageProperties).toHaveBeenCalledWith("row_1", {
      status: {
        status: { name: "Done" },
      },
    });
    expect(text).toContain(
      "User updated Status on API refactor from In Progress to Done. Database now has 1 rows matching current filters.",
    );
  });
});
