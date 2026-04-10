// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppLayout } from "./AppLayout.js";

describe("AppLayout", () => {
  it("collapses the sidebar", () => {
    render(
      <AppLayout
        header={<div>Header</div>}
        sidebarTitle="Notion Lens"
        sidebarSubtitle="Roadmap"
        sidebarItems={[
          {
            id: "all",
            label: "All entries",
            count: 3,
          },
        ]}
      >
        <div>Content</div>
      </AppLayout>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));

    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeTruthy();
  });
});
