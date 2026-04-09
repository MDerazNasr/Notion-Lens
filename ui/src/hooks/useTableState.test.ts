import { describe, expect, it } from "vitest";
import { filterRows, getNextSortState } from "./useTableState.js";

describe("getNextSortState", () => {
  it("starts ascending on the first click", () => {
    expect(getNextSortState(null, "Due Date")).toEqual({
      propertyName: "Due Date",
      direction: "ascending",
    });
  });

  it("switches to descending on the second click", () => {
    expect(
      getNextSortState(
        { propertyName: "Due Date", direction: "ascending" },
        "Due Date",
      ),
    ).toEqual({
      propertyName: "Due Date",
      direction: "descending",
    });
  });

  it("clears sort on the third click", () => {
    expect(
      getNextSortState(
        { propertyName: "Due Date", direction: "descending" },
        "Due Date",
      ),
    ).toBeNull();
  });
});

describe("filterRows", () => {
  const rows = [
    {
      id: "row_1",
      url: "https://notion.so/row_1",
      title: "API refactor",
      createdTime: "2026-04-09T00:00:00.000Z",
      lastEditedTime: "2026-04-09T00:00:00.000Z",
      properties: {
        Status: "In Progress",
        Owner: ["Mina", "Alex"],
      },
      raw: {} as never,
    },
    {
      id: "row_2",
      url: "https://notion.so/row_2",
      title: "Release notes",
      createdTime: "2026-04-09T00:00:00.000Z",
      lastEditedTime: "2026-04-09T00:00:00.000Z",
      properties: {
        Status: "Done",
        Owner: ["Alex"],
      },
      raw: {} as never,
    },
  ];

  it("ands active filters together", () => {
    const filtered = filterRows(rows, {
      Status: ["In Progress"],
      Owner: ["Mina"],
    });

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.title).toBe("API refactor");
  });
});
