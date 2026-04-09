import { useEffect, useRef } from "react";

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timeoutId: number;
};

export function useMCPBridge() {
  const requestIdRef = useRef(0);
  const pendingRef = useRef(new Map<number, PendingRequest>());

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const data = event.data as
        | {
            id?: number;
            result?: unknown;
            error?: { message?: string };
          }
        | undefined;

      if (!data || typeof data.id !== "number") {
        return;
      }

      const pending = pendingRef.current.get(data.id);

      if (!pending) {
        return;
      }

      window.clearTimeout(pending.timeoutId);
      pendingRef.current.delete(data.id);

      if (data.error) {
        pending.reject(new Error(data.error.message ?? "Tool call failed."));
        return;
      }

      pending.resolve(data.result);
    }

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  return {
    callServerTool(name: string, args: Record<string, unknown>) {
      if (window.parent === window) {
        return Promise.resolve({
          ok: true,
          name,
          args,
        });
      }

      const id = ++requestIdRef.current;

      return new Promise<unknown>((resolve, reject) => {
        const timeoutId = window.setTimeout(() => {
          pendingRef.current.delete(id);
          reject(new Error("Timed out waiting for MCP tool response."));
        }, 5000);

        pendingRef.current.set(id, {
          resolve,
          reject,
          timeoutId,
        });

        window.parent.postMessage(
          {
            jsonrpc: "2.0",
            id,
            method: "tools/call",
            params: {
              name,
              arguments: args,
            },
          },
          "*",
        );
      });
    },
  };
}
