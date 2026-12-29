import type { Plugin } from "vite";
import { config as loadDotenv } from "dotenv";
import {
  createNotionClient,
  fetchDatabaseSchema,
  fetchWeeksFromNotion,
  getNotionConfig,
} from "./notion.ts";
import { loadGrowthData } from "../api/growth.ts";

function sendJson(
  res: import("http").ServerResponse,
  status: number,
  body: unknown,
) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

/**
 * Dev-only Notion proxy so the React app never sees NOTION_TOKEN.
 * Routes:
 *   GET /api/notion/status
 *   GET /api/notion/schema
 *   GET /api/notion/weeks
 *   GET /api/growth   (Growth Dashboard; same handler as the Vercel function)
 */
export function notionApiPlugin(): Plugin {
  return {
    name: "kfk-notion-api",
    configureServer(server) {
      loadDotenv({ path: ".env" });

      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0] ?? "";

        // Same data the Vercel function at api/growth.ts serves in production.
        if (url === "/api/growth") {
          loadDotenv({ path: ".env", override: true });
          try {
            return sendJson(res, 200, await loadGrowthData());
          } catch (err) {
            const message = err instanceof Error ? err.message : "Notion request failed";
            return sendJson(res, 502, { error: message });
          }
        }

        if (!url.startsWith("/api/notion")) return next();

        if (req.method !== "GET") {
          return sendJson(res, 405, { error: "Method not allowed" });
        }

        // Reload so .env edits apply without a full restart.
        loadDotenv({ path: ".env", override: true });
        const { token, databaseId, dataSourceId } = getNotionConfig();

        if (url === "/api/notion/status") {
          return sendJson(res, 200, {
            configured: Boolean(token && databaseId),
            hasToken: Boolean(token),
            hasDatabaseId: Boolean(databaseId),
            hasDataSourceId: Boolean(dataSourceId),
          });
        }

        if (!token || !databaseId) {
          return sendJson(res, 503, {
            error:
              "Notion sync is not configured. Add NOTION_TOKEN and NOTION_DATABASE_ID to .env (see .env.example).",
            hasToken: Boolean(token),
            hasDatabaseId: Boolean(databaseId),
          });
        }

        const notion = createNotionClient(token);

        try {
          if (url === "/api/notion/schema") {
            const schema = await fetchDatabaseSchema(
              notion,
              databaseId,
              dataSourceId,
            );
            return sendJson(res, 200, schema);
          }

          if (url === "/api/notion/weeks") {
            const { weeks, skipped } = await fetchWeeksFromNotion(
              notion,
              databaseId,
              dataSourceId,
            );
            return sendJson(res, 200, {
              weeks,
              count: weeks.length,
              skipped,
            });
          }

          return sendJson(res, 404, { error: "Unknown Notion API route" });
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Notion request failed";
          return sendJson(res, 502, { error: message });
        }
      });
    },
  };
}
