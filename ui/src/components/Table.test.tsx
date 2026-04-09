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
        editingCell={null}
        savedRowId={null}
        errorCell={null}
        onToggleSort={vi.fn()}
        onStartEditing={vi.fn()}
        onCancelEditing={vi.fn()}
        onCommitEdit={vi.fn().mockResolvedValue(undefined)}
        emptyState={{
          message: "No results match your filters.",
        }}
      />,
    );

    expect(screen.getByText("No results match your filters.")).toBeTruthy();
  });

  it("renders the empty database link", () => {
    render(
      <Table
        rows={[]}
        schema={schema}
        sort={null}
        editingCell={null}
        savedRowId={null}
        errorCell={null}
        onToggleSort={vi.fn()}
        onStartEditing={vi.fn()}
        onCancelEditing={vi.fn()}
        onCommitEdit={vi.fn().mockResolvedValue(undefined)}
        emptyState={{
          message: "This database has no rows.",
          ctaHref: "https://www.notion.so/db123",
          ctaLabel: "Open in Notion",
        }}
      />,
    );

    expect(
      screen.getByRole("link", { name: "Open in Notion" }).getAttribute("href"),
    ).toBe("https://www.notion.so/db123");
  });

  it("renders the loading state", () => {
    render(
      <Table
        rows={[]}
        schema={schema}
        sort={null}
        editingCell={null}
        savedRowId={null}
        errorCell={null}
        onToggleSort={vi.fn()}
        onStartEditing={vi.fn()}
        onCancelEditing={vi.fn()}
        onCommitEdit={vi.fn().mockResolvedValue(undefined)}
        isLoading
        emptyState={{
          message: "No results match your filters.",
        }}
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
        editingCell={null}
        savedRowId={null}
        errorCell={null}
        onToggleSort={vi.fn()}
        onStartEditing={vi.fn()}
        onCancelEditing={vi.fn()}
        onCommitEdit={vi.fn().mockResolvedValue(undefined)}
        emptyState={{
          message: "No results match your filters.",
        }}
      />,
    );

    expect(screen.getByRole("button", { name: "Name" })).toBeTruthy();
    expect(screen.getByText("API refactor")).toBeTruthy();
    expect(screen.getByText("In Progress")).toBeTruthy();
  });
});
