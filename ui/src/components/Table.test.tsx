// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Table } from "./Table.js";

const schema = [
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
  },
];

const rows = [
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
];

describe("Table", () => {
  it("renders the empty state", () => {
    render(
      <Table
        rows={[]}
        schema={schema}
        sort={null}
        onToggleSort={vi.fn()}
      />,
    );

    expect(screen.getByText("No results match your filters.")).toBeTruthy();
  });

  it("renders the loading state", () => {
    render(
      <Table
        rows={[]}
        schema={schema}
        sort={null}
        onToggleSort={vi.fn()}
        isLoading
      />,
    );

    expect(screen.getByLabelText("Loading rows")).toBeTruthy();
  });

  it("renders headers and rows", () => {
    render(
      <Table
        rows={rows}
        schema={schema}
        sort={null}
        onToggleSort={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Name" })).toBeTruthy();
    expect(screen.getByText("API refactor")).toBeTruthy();
    expect(screen.getByText("In Progress")).toBeTruthy();
  });
});
