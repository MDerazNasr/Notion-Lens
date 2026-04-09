// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { FilterBar } from "./FilterBar.js";

const schema = [
  {
    id: "status",
    name: "Status",
    type: "status",
    description: null,
    options: [
      { id: "done", name: "Done", color: "green", description: null },
      { id: "progress", name: "In Progress", color: "yellow", description: null },
    ],
    groups: [],
  },
];

describe("FilterBar", () => {
  afterEach(() => {
    cleanup();
  });

  it("opens a dropdown and sends filter selections", () => {
    const onFilterChange = vi.fn();

    render(
      <FilterBar
        schema={schema}
        filters={{}}
        onFilterChange={onFilterChange}
        onFilterClear={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Status" }));
    fireEvent.click(screen.getByRole("button", { name: "In Progress" }));

    expect(onFilterChange).toHaveBeenCalledWith("Status", ["In Progress"]);
  });

  it("closes the dropdown on outside click", () => {
    render(
      <>
        <button type="button">Outside</button>
        <FilterBar
          schema={schema}
          filters={{}}
          onFilterChange={vi.fn()}
          onFilterClear={vi.fn()}
        />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Status" }));
    expect(screen.getByRole("button", { name: "Done" })).toBeTruthy();

    fireEvent.mouseDown(screen.getByRole("button", { name: "Outside" }));

    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
  });
});
