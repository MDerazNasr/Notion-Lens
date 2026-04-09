import { describe, expect, it } from "vitest";
import { buildPropertyPatch } from "./patch.js";

describe("buildPropertyPatch", () => {
  it("builds a title patch", () => {
    expect(
      buildPropertyPatch(
        {
          id: "title",
          name: "Name",
          type: "title",
          description: null,
        },
        "API refactor",
      ),
    ).toEqual({
      title: [
        {
          text: {
            content: "API refactor",
          },
        },
      ],
    });
  });

  it("builds a status patch", () => {
    expect(
      buildPropertyPatch(
        {
          id: "status",
          name: "Status",
          type: "status",
          description: null,
        },
        "Done",
      ),
    ).toEqual({
      status: {
        name: "Done",
      },
    });
  });

  it("builds a rich text patch", () => {
    expect(
      buildPropertyPatch(
        {
          id: "summary",
          name: "Summary",
          type: "rich_text",
          description: null,
        },
        "Shipped",
      ),
    ).toEqual({
      rich_text: [
        {
          text: {
            content: "Shipped",
          },
        },
      ],
    });
  });

  it("builds a number patch", () => {
    expect(
      buildPropertyPatch(
        {
          id: "points",
          name: "Points",
          type: "number",
          description: null,
        },
        3,
      ),
    ).toEqual({
      number: 3,
    });
  });

  it("builds a select patch", () => {
    expect(
      buildPropertyPatch(
        {
          id: "priority",
          name: "Priority",
          type: "select",
          description: null,
        },
        "High",
      ),
    ).toEqual({
      select: {
        name: "High",
      },
    });
  });

  it("builds a date patch", () => {
    expect(
      buildPropertyPatch(
        {
          id: "due_date",
          name: "Due Date",
          type: "date",
          description: null,
        },
        {
          start: "2026-04-09",
          end: null,
          timeZone: null,
        },
      ),
    ).toEqual({
      date: {
        start: "2026-04-09",
        end: null,
        time_zone: null,
      },
    });
  });

  it("builds a checkbox patch", () => {
    expect(
      buildPropertyPatch(
        {
          id: "done",
          name: "Done",
          type: "checkbox",
          description: null,
        },
        true,
      ),
    ).toEqual({
      checkbox: true,
    });
  });

  it("rejects unsupported property types", () => {
    expect(() =>
      buildPropertyPatch(
        {
          id: "formula",
          name: "Formula",
          type: "formula",
          description: null,
        },
        {
          type: "formula",
          value: 42,
        },
      ),
    ).toThrow("Unsupported editable property type: formula");
  });
});
