import { APIErrorCode, APIResponseError } from "@notionhq/client";
import { describe, expect, it, vi } from "vitest";
import { NotionClient } from "./client.js";

function createApiError(code: APIErrorCode, status: number, message: string) {
  return new APIResponseError({
    code,
    status,
    message,
    headers: new Headers(),
    rawBodyText: JSON.stringify({ code, message }),
    additional_data: undefined,
    request_id: "req_123",
  });
}

describe("NotionClient", () => {
  it("paginates query results until all rows are collected", async () => {
    const notion = {
      databases: {
        retrieve: vi.fn().mockResolvedValue({
          object: "database",
          id: "db_123",
          title: [],
          description: [],
          parent: { type: "page_id", page_id: "page_1" },
          is_inline: false,
          in_trash: false,
          archived: false,
          is_locked: false,
          created_time: "2026-04-08T00:00:00.000Z",
          last_edited_time: "2026-04-08T00:00:00.000Z",
          data_sources: [{ id: "ds_123", name: "Tasks" }],
          icon: null,
          cover: null,
          url: "https://notion.so/db_123",
          public_url: null,
        }),
      },
      dataSources: {
        query: vi
          .fn()
          .mockResolvedValueOnce({
            object: "list",
            type: "page_or_data_source",
            page_or_data_source: {},
            has_more: true,
            next_cursor: "cursor_2",
            results: [createPage("page_1", "Task one"), createPage("page_2", "Task two")],
          })
          .mockResolvedValueOnce({
            object: "list",
            type: "page_or_data_source",
            page_or_data_source: {},
            has_more: false,
            next_cursor: null,
            results: [createPage("page_3", "Task three")],
          }),
        retrieve: vi.fn(),
      },
    };
    const client = new NotionClient({
      notion,
      authToken: "token",
    });

    const rows = await client.queryDatabase("db_123");

    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.title)).toEqual(["Task one", "Task two", "Task three"]);
    expect(notion.dataSources.query).toHaveBeenNthCalledWith(1, {
      data_source_id: "ds_123",
      filter: undefined,
      sorts: undefined,
      start_cursor: undefined,
      page_size: 100,
    });
    expect(notion.dataSources.query).toHaveBeenNthCalledWith(2, {
      data_source_id: "ds_123",
      filter: undefined,
      sorts: undefined,
      start_cursor: "cursor_2",
      page_size: 100,
    });
  });

  it("stops collecting rows at MAX_ROWS", async () => {
    const notion = {
      databases: {
        retrieve: vi.fn().mockResolvedValue(createDatabase("ds_123")),
      },
      dataSources: {
        query: vi.fn().mockResolvedValue({
          object: "list",
          type: "page_or_data_source",
          page_or_data_source: {},
          has_more: false,
          next_cursor: null,
          results: [
            createPage("page_1", "Task one"),
            createPage("page_2", "Task two"),
            createPage("page_3", "Task three"),
          ],
        }),
        retrieve: vi.fn(),
      },
    };
    const client = new NotionClient({
      notion,
      authToken: "token",
      maxRows: 2,
    });

    const rows = await client.queryDatabase("db_123");

    expect(rows).toHaveLength(2);
    expect(rows[0]?.title).toBe("Task one");
    expect(rows[1]?.title).toBe("Task two");
    expect(notion.dataSources.query).toHaveBeenCalledOnce();
  });

  it("returns typed property schemas", async () => {
    const notion = {
      databases: {
        retrieve: vi.fn().mockResolvedValue(createDatabase("ds_123")),
      },
      dataSources: {
        query: vi.fn(),
        retrieve: vi.fn().mockResolvedValue({
          object: "data_source",
          id: "ds_123",
          title: [],
          description: [],
          parent: { type: "database_id", database_id: "db_123" },
          database_parent: { type: "page_id", page_id: "page_1" },
          is_inline: false,
          in_trash: false,
          archived: false,
          created_time: "2026-04-08T00:00:00.000Z",
          last_edited_time: "2026-04-08T00:00:00.000Z",
          created_by: { object: "user", id: "user_1" },
          last_edited_by: { object: "user", id: "user_1" },
          properties: {
            Name: {
              id: "title",
              name: "Name",
              description: null,
              type: "title",
              title: {},
            },
            Status: {
              id: "status",
              name: "Status",
              description: null,
              type: "status",
              status: {
                options: [
                  { id: "done", name: "Done", color: "green", description: null },
                ],
                groups: [
                  {
                    id: "complete",
                    name: "Complete",
                    color: "green",
                    option_ids: ["done"],
                  },
                ],
              },
            },
          },
          icon: null,
          cover: null,
          url: "https://notion.so/ds_123",
          public_url: null,
        }),
      },
    };
    const client = new NotionClient({
      notion,
      authToken: "token",
    });

    const schema = await client.fetchSchema("db_123");

    expect(schema).toEqual([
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
          { id: "done", name: "Done", color: "green", description: null },
        ],
        groups: [
          {
            id: "complete",
            name: "Complete",
            color: "green",
            optionIds: ["done"],
          },
        ],
      },
    ]);
  });

  it("maps authentication errors to a readable message", async () => {
    const notion = {
      databases: {
        retrieve: vi.fn().mockRejectedValue(
          createApiError(APIErrorCode.Unauthorized, 401, "unauthorized"),
        ),
      },
      dataSources: {
        query: vi.fn(),
        retrieve: vi.fn(),
      },
    };
    const client = new NotionClient({
      notion,
      authToken: "token",
    });

    await expect(client.queryDatabase("db_123")).rejects.toThrow(
      "Notion authentication failed. Check NOTION_TOKEN and integration access.",
    );
  });

  it("maps missing databases to a readable message", async () => {
    const notion = {
      databases: {
        retrieve: vi.fn().mockRejectedValue(
          createApiError(APIErrorCode.ObjectNotFound, 404, "not found"),
        ),
      },
      dataSources: {
        query: vi.fn(),
        retrieve: vi.fn(),
      },
    };
    const client = new NotionClient({
      notion,
      authToken: "token",
    });

    await expect(client.fetchSchema("db_123")).rejects.toThrow(
      "Notion database not found or not shared with the integration.",
    );
  });

  it("retries rate limits up to three times before succeeding", async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    const notion = {
      databases: {
        retrieve: vi
          .fn()
          .mockRejectedValueOnce(
            createApiError(APIErrorCode.RateLimited, 429, "slow down"),
          )
          .mockRejectedValueOnce(
            createApiError(APIErrorCode.RateLimited, 429, "slow down"),
          )
          .mockResolvedValue(createDatabase("ds_123")),
      },
      dataSources: {
        query: vi.fn().mockResolvedValue({
          object: "list",
          type: "page_or_data_source",
          page_or_data_source: {},
          has_more: false,
          next_cursor: null,
          results: [],
        }),
        retrieve: vi.fn(),
      },
    };
    const client = new NotionClient({
      notion,
      authToken: "token",
      sleep,
    });

    const rows = await client.queryDatabase("db_123");

    expect(rows).toEqual([]);
    expect(notion.databases.retrieve).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenNthCalledWith(1, 500);
    expect(sleep).toHaveBeenNthCalledWith(2, 1000);
  });

  it("stops retrying after the third rate limit backoff", async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    const notion = {
      databases: {
        retrieve: vi
          .fn()
          .mockRejectedValue(
            createApiError(APIErrorCode.RateLimited, 429, "slow down"),
          ),
      },
      dataSources: {
        query: vi.fn(),
        retrieve: vi.fn(),
      },
    };
    const client = new NotionClient({
      notion,
      authToken: "token",
      sleep,
    });

    await expect(client.queryDatabase("db_123")).rejects.toMatchObject({
      code: APIErrorCode.RateLimited,
    });
    expect(notion.databases.retrieve).toHaveBeenCalledTimes(4);
    expect(sleep).toHaveBeenCalledTimes(3);
  });
});

function createDatabase(dataSourceId: string) {
  return {
    object: "database" as const,
    id: "db_123",
    title: [],
    description: [],
    parent: { type: "page_id" as const, page_id: "page_1" },
    is_inline: false,
    in_trash: false,
    archived: false,
    is_locked: false,
    created_time: "2026-04-08T00:00:00.000Z",
    last_edited_time: "2026-04-08T00:00:00.000Z",
    data_sources: [{ id: dataSourceId, name: "Tasks" }],
    icon: null,
    cover: null,
    url: "https://notion.so/db_123",
    public_url: null,
  };
}

function createPage(id: string, title: string) {
  return {
    object: "page" as const,
    id,
    created_time: "2026-04-08T00:00:00.000Z",
    last_edited_time: "2026-04-08T00:00:00.000Z",
    in_trash: false,
    archived: false,
    is_archived: false,
    is_locked: false,
    url: `https://notion.so/${id}`,
    public_url: null,
    parent: { type: "data_source_id" as const, data_source_id: "ds_123" },
    icon: null,
    cover: null,
    created_by: { object: "user" as const, id: "user_1" },
    last_edited_by: { object: "user" as const, id: "user_1" },
    properties: {
      Name: {
        id: "title",
        type: "title" as const,
        title: [
          {
            type: "text" as const,
            plain_text: title,
            href: null,
            annotations: {
              bold: false,
              italic: false,
              strikethrough: false,
              underline: false,
              code: false,
              color: "default" as const,
            },
            text: {
              content: title,
              link: null,
            },
          },
        ],
      },
      Status: {
        id: "status",
        type: "status" as const,
        status: {
          id: "in_progress",
          name: "In Progress",
          color: "yellow",
        },
      },
      Done: {
        id: "done",
        type: "checkbox" as const,
        checkbox: false,
      },
    },
  };
}
