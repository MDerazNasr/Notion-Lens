// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TableRow } from "./TableRow.js";

describe("TableRow", () => {
  it("opens the status editor and commits the selected value", async () => {
    const onCommitEdit = vi.fn().mockResolvedValue(undefined);

    render(
      <table>
        <tbody>
          <TableRow
            row={{
              id: "row_1",
              url: "https://notion.so/row_1",
              title: "API refactor",
              createdTime: "2026-04-09T00:00:00.000Z",
              lastEditedTime: "2026-04-09T00:00:00.000Z",
              properties: {
                Status: "In Progress",
              },
              raw: {} as never,
            }}
            schema={[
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
            ]}
            editingCell={{ rowId: "row_1", propertyName: "Status" }}
            saved={false}
            errorCell={null}
            onStartEditing={vi.fn()}
            onCancelEditing={vi.fn()}
            onCommitEdit={onCommitEdit}
          />
        </tbody>
      </table>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(onCommitEdit).toHaveBeenCalledWith("row_1", "Status", "Done");
  });
});
