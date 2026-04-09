import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  root: path.resolve(__dirname),
  build: {
    emptyOutDir: false,
    outDir: path.resolve(__dirname, "../dist"),
    rollupOptions: {
      input: {
        ui: path.resolve(__dirname, "index.html"),
      },
    },
  },
});
