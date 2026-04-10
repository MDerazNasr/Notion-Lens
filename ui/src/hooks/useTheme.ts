import { useEffect } from "react";
import type { HostContext } from "./useMCPBridge.js";

export function useTheme(_hostContext: HostContext | null): "light" {
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.style.colorScheme = "light";
  }, []);

  return "light";
}
