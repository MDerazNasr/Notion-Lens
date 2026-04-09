import { describe, expect, it } from "vitest";
import { getNextSortState } from "./useTableState.js";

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
