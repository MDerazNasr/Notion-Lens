import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  root: path.resolve(__dirname),
  plugins: [react(), viteSingleFile()],
  build: {
    cssCodeSplit: false,
    emptyOutDir: false,
    outDir: path.resolve(__dirname, "../dist"),
    assetsInlineLimit: 100000000,
    rollupOptions: {
      input: {
        ui: path.resolve(__dirname, "index.html"),
      },
    },
  },
});
