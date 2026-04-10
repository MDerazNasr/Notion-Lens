// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App.js";

const originalParent = window.parent;

afterEach(() => {
  Object.defineProperty(window, "parent", {
    configurable: true,
    value: originalParent,
  });
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.colorScheme = "";
});

describe("App host bridge", () => {
  it("initializes with the host, calls update_row, and updates model context", async () => {
    const host = installFakeHost();

    render(
      <App
        bootstrap={{
          databaseId: "db_123",
          notionUrl: "https://www.notion.so/db123",
          truncated: false,
          rows: [
            {
              id: "row_1",
              url: "https://notion.so/row_1",
              title: "API refactor",
              createdTime: "2026-04-09T00:00:00.000Z",
              lastEditedTime: "2026-04-09T00:00:00.000Z",
              properties: {
                Notes: "",
              },
              raw: {} as never,
            },
          ],
          schema: [
            {
              id: "title",
              name: "Name",
              type: "title",
              description: null,
            },
            {
              id: "notes",
              name: "Notes",
              type: "rich_text",
              description: null,
            },
          ],
        }}
      />,
    );

    await waitFor(() => {
      expect(host.requests[0]?.method).toBe("ui/initialize");
    });
    await waitFor(() => {
      expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    });
    expect(host.notifications.some((entry) => entry.method === "ui/notifications/initialized")).toBe(
      true,
    );

    host.sendHostContextChange({
      theme: "light",
    });

    await waitFor(() => {
      expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    });

    fireEvent.click(screen.getAllByRole("cell")[1] as HTMLElement);

    const input = await screen.findByRole("textbox");

    fireEvent.change(input, {
      target: {
        value: "host verified",
      },
    });
    fireEvent.keyDown(input, {
      key: "Enter",
    });

    await waitFor(() => {
      expect(host.toolCalls).toHaveLength(1);
    });
    expect(host.toolCalls[0]?.params).toEqual({
      name: "update_row",
      arguments: {
        database_id: "db_123",
        row_id: "row_1",
        property_id: "notes",
        previous_value: "",
        view_row_count: 1,
        value: "host verified",
      },
    });

    await waitFor(() => {
      expect(host.modelContextUpdates).toHaveLength(1);
    });
    expect(host.modelContextUpdates[0]).toEqual({
      content: [
        {
          type: "text",
          text: "User updated Notes on API refactor from empty to host verified. Database now has 1 rows matching current filters.",
        },
      ],
      structuredContent: {
        contextSummary:
          "User updated Notes on API refactor from empty to host verified. Database now has 1 rows matching current filters.",
      },
    });
  });
});

function installFakeHost() {
  const requests: HostMessage[] = [];
  const notifications: HostMessage[] = [];
  const toolCalls: HostMessage[] = [];
  const modelContextUpdates: Array<Record<string, unknown>> = [];
  const fakeParent = {
    postMessage(message: HostMessage) {
      if (typeof message.id === "number") {
        requests.push(message);
      } else {
        notifications.push(message);
      }

      if (message.method === "ui/initialize" && typeof message.id === "number") {
        respond(message.id, {
          hostCapabilities: {},
          hostInfo: {
            name: "test-host",
            version: "1.0.0",
          },
          hostContext: {
            theme: "dark",
          },
        });
      }

      if (message.method === "tools/call" && typeof message.id === "number") {
        toolCalls.push(message);
        respond(message.id, {
          content: [
            {
              type: "text",
              text: "User updated Notes on API refactor from empty to host verified. Database now has 1 rows matching current filters.",
            },
          ],
          structuredContent: {
            contextSummary:
              "User updated Notes on API refactor from empty to host verified. Database now has 1 rows matching current filters.",
          },
        });
      }

      if (message.method === "ui/update-model-context" && typeof message.id === "number") {
        modelContextUpdates.push(message.params ?? {});
        respond(message.id, {});
      }
    },
  };

  Object.defineProperty(window, "parent", {
    configurable: true,
    value: fakeParent,
  });

  return {
    requests,
    notifications,
    toolCalls,
    modelContextUpdates,
    sendHostContextChange(params: Record<string, unknown>) {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: {
            jsonrpc: "2.0",
            method: "ui/notifications/host-context-changed",
            params,
          },
        }),
      );
    },
  };
}

function respond(id: number, result: Record<string, unknown>) {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: {
        jsonrpc: "2.0",
        id,
        result,
      },
    }),
  );
}

type HostMessage = {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
};
