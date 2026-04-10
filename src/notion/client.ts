import {
  APIErrorCode,
  Client as NotionSdkClient,
  isFullDataSource,
  isFullDatabase,
  isFullPage,
  isNotionClientError,
  type GetDataSourceResponse,
  type GetDatabaseResponse,
  type PageObjectResponse,
  type QueryDataSourceResponse,
} from "@notionhq/client";
import type {
  DatabaseRow,
  FilterParam,
  PropertySchema,
  RowPropertyValue,
  SortParam,
} from "../types/index.js";
import { mapDataSourceToPropertySchemas } from "./schema.js";

const DEFAULT_MAX_ROWS = 200;
const DEFAULT_PAGE_SIZE = 100;
const DEFAULT_NOTION_VERSION = "2026-03-11";
const RATE_LIMIT_RETRIES = 3;

type NotionSdk = {
  databases: {
    retrieve(args: { database_id: string }): Promise<GetDatabaseResponse>;
  };
  dataSources: {
    query(args: {
      data_source_id: string;
      filter?: FilterParam;
      sorts?: SortParam[];
      start_cursor?: string;
      page_size?: number;
    }): Promise<QueryDataSourceResponse>;
    retrieve(args: { data_source_id: string }): Promise<GetDataSourceResponse>;
  };
  pages: {
    update(args: {
      page_id: string;
      properties: Record<string, unknown>;
    }): Promise<PageObjectResponse>;
  };
};

type NotionClientOptions = {
  authToken?: string;
  maxRows?: number;
  notion?: NotionSdk;
  sleep?: (ms: number) => Promise<void>;
};

export type DatabaseMeta = {
  title: string;
  iconEmoji: string | null;
};

export class NotionClient {
  private readonly notion: NotionSdk;
  private readonly maxRows: number;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(options: NotionClientOptions = {}) {
    const authToken = options.authToken ?? process.env.NOTION_TOKEN;

    if (!options.notion && !authToken) {
      throw new Error("Missing NOTION_TOKEN environment variable.");
    }

    this.notion =
      options.notion ??
      (new NotionSdkClient({
        ...(authToken ? { auth: authToken } : {}),
        notionVersion: DEFAULT_NOTION_VERSION,
        retry: false,
      }) as unknown as NotionSdk);
    this.maxRows = options.maxRows ?? DEFAULT_MAX_ROWS;
    this.sleep = options.sleep ?? defaultSleep;
  }

  async queryDatabase(
    databaseId: string,
    filter?: FilterParam,
    sorts?: SortParam[],
  ): Promise<DatabaseRow[]> {
    const dataSourceId = await this.resolveDataSourceId(databaseId);
    const rows: DatabaseRow[] = [];
    let startCursor: string | undefined;

    do {
      const response = await this.withRateLimitRetry(() =>
        this.notion.dataSources.query({
          data_source_id: dataSourceId,
          ...(filter ? { filter } : {}),
          ...(sorts ? { sorts } : {}),
          ...(startCursor ? { start_cursor: startCursor } : {}),
          page_size: Math.min(DEFAULT_PAGE_SIZE, this.maxRows - rows.length),
        }),
      );

      for (const result of response.results) {
        if (!isFullPage(result)) {
          continue;
        }

        rows.push(mapPageToDatabaseRow(result));

        if (rows.length >= this.maxRows) {
          return rows;
        }
      }

      startCursor = response.has_more ? response.next_cursor ?? undefined : undefined;
    } while (startCursor);

    return rows;
  }

  async fetchSchema(databaseId: string): Promise<PropertySchema[]> {
    const dataSourceId = await this.resolveDataSourceId(databaseId);
    const response = await this.withRateLimitRetry(() =>
      this.notion.dataSources.retrieve({
        data_source_id: dataSourceId,
      }),
    );

    if (!isFullDataSource(response)) {
      throw new Error(`Data source \`${dataSourceId}\` did not return full schema data.`);
    }

    return mapDataSourceToPropertySchemas(response);
  }

  async fetchDatabaseMeta(databaseId: string): Promise<DatabaseMeta> {
    const response = await this.withRateLimitRetry(() =>
      this.notion.databases.retrieve({
        database_id: databaseId,
      }),
    );

    if (!isFullDatabase(response)) {
      throw new Error(`Database \`${databaseId}\` did not return full data source metadata.`);
    }

    return {
      title: response.title.map((segment) => segment.plain_text).join("") || "Untitled database",
      iconEmoji: response.icon?.type === "emoji" ? response.icon.emoji : null,
    };
  }

  async updatePageProperties(
    pageId: string,
    properties: Record<string, Record<string, unknown>>,
  ): Promise<PageObjectResponse> {
    return this.withRateLimitRetry(() =>
      this.notion.pages.update({
        page_id: pageId,
        properties,
      }),
    );
  }

  private async resolveDataSourceId(databaseId: string): Promise<string> {
    const response = await this.withRateLimitRetry(() =>
      this.notion.databases.retrieve({
        database_id: databaseId,
      }),
    );

    if (!isFullDatabase(response)) {
      throw new Error(`Database \`${databaseId}\` did not return full data source metadata.`);
    }

    const dataSourceId = response.data_sources[0]?.id;

    if (!dataSourceId) {
      throw new Error(`Database \`${databaseId}\` does not expose a data source.`);
    }

    return dataSourceId;
  }

  private async withRateLimitRetry<T>(operation: () => Promise<T>): Promise<T> {
    let attempt = 0;

    while (true) {
      try {
        return await operation();
      } catch (error) {
        if (isNotionClientError(error)) {
          if (error.code === APIErrorCode.Unauthorized) {
            throw new Error("Notion authentication failed. Check NOTION_TOKEN and integration access.");
          }

          if (
            error.code === APIErrorCode.ObjectNotFound ||
            error.code === APIErrorCode.RestrictedResource
          ) {
            throw new Error("Notion database not found or not shared with the integration.");
          }

          if (error.code === APIErrorCode.RateLimited && attempt < RATE_LIMIT_RETRIES) {
            const delayMs = backoffDelayMs(attempt);
            attempt += 1;
            await this.sleep(delayMs);
            continue;
          }
        }

        throw error;
      }
    }
  }
}

function mapPageToDatabaseRow(page: PageObjectResponse): DatabaseRow {
  return {
    id: page.id,
    url: page.url,
    title: extractPageTitle(page),
    createdTime: page.created_time,
    lastEditedTime: page.last_edited_time,
    properties: Object.fromEntries(
      Object.entries(page.properties).map(([name, property]) => [
        name,
        normalizePropertyValue(property),
      ]),
    ),
    raw: page,
  };
}

function extractPageTitle(page: PageObjectResponse): string {
  const titleProperty = Object.values(page.properties).find(
    (property) => property.type === "title",
  );

  if (!titleProperty || titleProperty.type !== "title") {
    return "Untitled";
  }

  return titleProperty.title.map((segment) => segment.plain_text).join("") || "Untitled";
}

function normalizePropertyValue(property: PageObjectResponse["properties"][string]): RowPropertyValue {
  switch (property.type) {
    case "title":
      return property.title.map((segment) => segment.plain_text).join("");
    case "rich_text":
      return property.rich_text.map((segment) => segment.plain_text).join("");
    case "number":
      return property.number;
    case "select":
      return property.select?.name ?? null;
    case "multi_select":
      return property.multi_select.map((option) => option.name);
    case "status":
      return property.status?.name ?? null;
    case "date":
      return {
        start: property.date?.start ?? null,
        end: property.date?.end ?? null,
        timeZone: property.date?.time_zone ?? null,
      };
    case "checkbox":
      return property.checkbox;
    case "people":
      return {
        type: "people",
        value: property.people.map((person) => ({
          id: person.id,
          name: "name" in person ? person.name ?? "Unknown" : "Unknown",
        })),
      };
    case "relation":
      return {
        type: "relation",
        value: property.relation.map((relation) => relation.id),
      };
    case "formula":
      return {
        type: "formula",
        value: property.formula,
      };
    case "rollup":
      return {
        type: "rollup",
        value: property.rollup,
      };
    case "files":
      return {
        type: "files",
        value: property.files,
      };
    case "email":
      return property.email;
    case "url":
      return property.url;
    case "phone_number":
      return property.phone_number;
    default:
      return null;
  }
}

function backoffDelayMs(attempt: number): number {
  return 500 * 2 ** attempt;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function createNotionClient(): NotionClient {
  return new NotionClient();
}
