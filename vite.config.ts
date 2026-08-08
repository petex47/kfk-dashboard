import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { notionApiPlugin } from "./server/notionPlugin.ts";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), notionApiPlugin()],
});
