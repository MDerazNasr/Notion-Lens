import { useEffect, useRef, useState } from "react";

const PROTOCOL_VERSION = "2026-01-26";

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timeoutId: number;
};

export type HostContext = {
  theme?: "light" | "dark";
};

type ModelContextPayload = {
  content: Array<{ type: "text"; text: string }>;
  structuredContent?: Record<string, unknown>;
};

export function useMCPBridge() {
  const requestIdRef = useRef(0);
  const pendingRef = useRef(new Map<number, PendingRequest>());
  const [hostContext, setHostContext] = useState<HostContext | null>(null);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const data = event.data as
        | {
            id?: number;
            result?: unknown;
            error?: { message?: string };
            method?: string;
            params?: unknown;
          }
        | undefined;

      if (!data) {
        return;
      }

      if (data.method === "ui/notifications/host-context-changed") {
        if (data.params && typeof data.params === "object") {
          setHostContext((current) => ({
            ...current,
            ...(data.params as HostContext),
          }));
        }

        return;
      }

      if (typeof data.id !== "number") {
        return;
      }

      const pending = pendingRef.current.get(data.id);

      if (!pending) {
        return;
      }

      window.clearTimeout(pending.timeoutId);
      pendingRef.current.delete(data.id);

      if (data.error) {
        pending.reject(new Error(data.error.message ?? "Request failed."));
        return;
      }

      pending.resolve(data.result);
    }

    window.addEventListener("message", handleMessage);

    if (window.parent !== window) {
      void initializeBridge()
        .then((context) => {
          setHostContext(context);
        })
        .catch(() => {
          setHostContext(null);
        });
    }

    return () => {
      window.removeEventListener("message", handleMessage);

      for (const pending of pendingRef.current.values()) {
        window.clearTimeout(pending.timeoutId);
        pending.reject(new Error("Bridge closed."));
      }

      pendingRef.current.clear();
    };
  }, []);

  return {
    hostContext,
    callServerTool(name: string, args: Record<string, unknown>) {
      if (window.parent === window) {
        return Promise.resolve({
          ok: true,
          name,
          args,
        });
      }

      return sendRequest("tools/call", {
        name,
        arguments: args,
      });
    },
    updateModelContext(payload: ModelContextPayload) {
      if (window.parent === window) {
        return Promise.resolve();
      }

      return sendRequest("ui/update-model-context", payload).then(() => undefined);
    },
  };

  async function initializeBridge(): Promise<HostContext | null> {
    const result = await sendRequest("ui/initialize", {
      appCapabilities: {},
      appInfo: {
        name: "notion-lens",
        version: "1.0.0",
      },
      protocolVersion: PROTOCOL_VERSION,
    });

    window.parent.postMessage(
      {
        jsonrpc: "2.0",
        method: "ui/notifications/initialized",
      },
      "*",
    );

    if (!result || typeof result !== "object") {
      return null;
    }

    return "hostContext" in result &&
      result.hostContext &&
      typeof result.hostContext === "object"
      ? (result.hostContext as HostContext)
      : null;
  }

  function sendRequest(method: string, params: Record<string, unknown>) {
    const id = ++requestIdRef.current;

    return new Promise<unknown>((resolve, reject) => {
      const timeoutId = window.setTimeout(() => {
        pendingRef.current.delete(id);
        reject(new Error(`Timed out waiting for ${method}.`));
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
          method,
          params,
        },
        "*",
      );
    });
  }
}
