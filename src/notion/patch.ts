import type { PropertySchema, RowPropertyValue } from "../types/index.js";

type NotionPatchValue = Record<string, unknown>;

export function buildPropertyPatch(
  property: PropertySchema,
  value: RowPropertyValue,
): NotionPatchValue {
  switch (property.type) {
    case "title":
      return {
        title: buildRichTextArray(typeof value === "string" ? value : ""),
      };
    case "rich_text":
      return {
        rich_text: buildRichTextArray(typeof value === "string" ? value : ""),
      };
    case "number":
      return {
        number: typeof value === "number" ? value : null,
      };
    case "select":
      return {
        select: typeof value === "string" && value !== "" ? { name: value } : null,
      };
    case "status":
      return {
        status: typeof value === "string" && value !== "" ? { name: value } : null,
      };
    case "date":
      if (value && typeof value === "object" && "start" in value) {
        return {
          date: value.start
            ? {
                start: value.start,
                end: value.end,
                time_zone: value.timeZone,
              }
            : null,
        };
      }

      return {
        date: null,
      };
    case "checkbox":
      return {
        checkbox: Boolean(value),
      };
    default:
      throw new Error(`Unsupported editable property type: ${property.type}`);
  }
}

function buildRichTextArray(value: string) {
  if (value === "") {
    return [];
  }

  return [
    {
      text: {
        content: value,
      },
    },
  ];
}
