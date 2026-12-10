import { defineConfig } from "vite";

export default defineConfig({
  test: {
    environment: "node",
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});
