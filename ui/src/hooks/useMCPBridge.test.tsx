// @vitest-environment jsdom

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useMCPBridge } from "./useMCPBridge.js";

describe("useMCPBridge", () => {
  it("returns a local success payload when no host bridge exists", async () => {
    const { result } = renderHook(() => useMCPBridge());
    const response = await result.current.callServerTool("update_row", {
      row_id: "row_1",
    });

    expect(response).toEqual({
      ok: true,
      name: "update_row",
      args: {
        row_id: "row_1",
      },
    });
  });

  it("treats model context updates as a no op when no host bridge exists", async () => {
    const { result } = renderHook(() => useMCPBridge());

    await expect(
      result.current.updateModelContext({
        content: [
          {
            type: "text",
            text: "User updated Status on API refactor from In Progress to Done.",
          },
        ],
      }),
    ).resolves.toBeUndefined();
  });
});
