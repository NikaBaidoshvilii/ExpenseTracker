import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/expenses": "http://localhost:5254",
      "/auth": "http://localhost:5254",
      "/budgets": "http://localhost:5254",
    },
  },
  build: {
    outDir: "../wwwroot",
    emptyOutDir: true,
  },
});
