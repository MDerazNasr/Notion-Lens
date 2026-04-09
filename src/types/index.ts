import type { QueryDataSourceParameters, PageObjectResponse } from "@notionhq/client";

export type PropertyType =
  | "title"
  | "rich_text"
  | "number"
  | "select"
  | "multi_select"
  | "status"
  | "date"
  | "checkbox"
  | "people"
  | "formula"
  | "rollup"
  | "relation"
  | "url"
  | "files"
  | "email"
  | "phone_number"
  | "created_by"
  | "created_time"
  | "last_edited_by"
  | "last_edited_time"
  | "unique_id";

export type FilterParam = QueryDataSourceParameters["filter"];
export type SortParam = NonNullable<QueryDataSourceParameters["sorts"]>[number];

export type PropertyOption = {
  id: string;
  name: string;
  color: string;
  description: string | null;
};

export type PropertyGroup = {
  id: string;
  name: string;
  color: string;
  optionIds: string[];
};

export type PropertySchema = {
  id: string;
  name: string;
  type: PropertyType;
  description: string | null;
  numberFormat?: string;
  options?: PropertyOption[];
  groups?: PropertyGroup[];
  formulaExpression?: string;
  relationDatabaseId?: string;
  relationDataSourceId?: string;
  rollupFunction?: string;
  rollupPropertyName?: string;
  relationPropertyName?: string;
  uniqueIdPrefix?: string | null;
};

export type RowPropertyValue =
  | string
  | number
  | boolean
  | null
  | string[]
  | {
      start: string | null;
      end: string | null;
      timeZone: string | null;
    }
  | {
      type: "people";
      value: { id: string; name: string }[];
    }
  | {
      type: "relation" | "formula" | "rollup" | "files";
      value: unknown;
    };

export type DatabaseRow = {
  id: string;
  url: string;
  title: string;
  createdTime: string;
  lastEditedTime: string;
  properties: Record<string, RowPropertyValue>;
  raw: PageObjectResponse;
};
