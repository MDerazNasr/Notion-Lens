import { useEffect, useState } from "react";
import type { HostContext } from "./useMCPBridge.js";

type Theme = "light" | "dark";

export function useTheme(hostContext: HostContext | null): Theme {
  const [theme, setTheme] = useState<Theme>(() => getTheme(hostContext));

  useEffect(() => {
    if (hostContext?.theme) {
      setTheme(hostContext.theme);
      applyTheme(hostContext.theme);
      return undefined;
    }

    const mediaQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
    const syncTheme = () => {
      const nextTheme = mediaQuery?.matches ? "dark" : "light";
      setTheme(nextTheme);
      applyTheme(nextTheme);
    };

    syncTheme();
    mediaQuery?.addEventListener("change", syncTheme);

    return () => {
      mediaQuery?.removeEventListener("change", syncTheme);
    };
  }, [hostContext]);

  return theme;
}

function getTheme(hostContext: HostContext | null): Theme {
  if (hostContext?.theme) {
    return hostContext.theme;
  }

  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.style.colorScheme = theme;
}
