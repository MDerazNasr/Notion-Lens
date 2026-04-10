// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageHeader } from "./PageHeader.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PageHeader", () => {
  it("copies the share url", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", {
      clipboard: {
        writeText,
      },
    });

    render(
      <PageHeader
        breadcrumbs={["Workspace", "Notion Lens", "Roadmap"]}
        title="Roadmap"
        iconEmoji="📝"
        subtitle="3 visible entries"
        shareUrl="https://www.notion.so/roadmap"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Share" }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("https://www.notion.so/roadmap");
    });
  });
});
