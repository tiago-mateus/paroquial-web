import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import process from "node:process";
import { Readable } from "node:stream";
import { getResponse } from "msw";
import launchSession from "./api/launch-session.js";
import bannerArtwork from "./api/banner-artwork";
import parishTheme from "./api/parish-theme";
import { isLaunchMockRequest } from "./src/shared/lib/needsLaunchMocks";

function localLaunchSession(): Plugin {
  const install: NonNullable<Plugin["configureServer"]> = server => {
    for (const [path, handler] of Object.entries({ "/api/launch-session": launchSession, "/api/parish-theme": parishTheme, "/api/banner-artwork": bannerArtwork })) {
      server.middlewares.use(path, async (req, res, next) => {
        try {
          const search = new URL(req.url ?? "/", "http://localhost").search;
          const request = new Request("http://" + req.headers.host + path + search, {
            method: req.method,
            headers: req.headers as HeadersInit,
            ...(["POST", "PUT"].includes(req.method ?? "") ? { body: Readable.toWeb(req), duplex: "half" } : {}),
          } as RequestInit);
          const response = await handler.fetch(request);
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          next(error);
        }
      });
    }
  };
  return { name: "local-launch-session", configureServer: install, configurePreviewServer: install };
}

function localDemoData(integratedTenant: string): Plugin {
  return {
    name: "local-demo-data",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/v1/") || !req.headers.host) return next();
        if (!isLaunchMockRequest(req.url.split("?")[0], integratedTenant)) return next();
        try {
          const origin = "http://" + req.headers.host;
          const request = new Request(new URL(req.url, origin), {
            method: req.method,
            headers: req.headers as HeadersInit,
            ...(["POST", "PUT", "PATCH"].includes(req.method ?? "") ? { body: Readable.toWeb(req), duplex: "half" } : {}),
          } as RequestInit);
          const { dataHandlers } = await server.ssrLoadModule("/src/mocks/handlers/index.ts");
          const response = await getResponse(dataHandlers, request, { baseUrl: origin });
          if (!response) return next();
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) { next(error); }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ["PAROQUIAL_", "BLOB_", "DATABASE_URL"]));
  const env = loadEnv(mode, process.cwd(), ["VITE_FREEMIUM_ENABLED", "VITE_PAROQUIAL_API_TENANT", "PAROQUIAL_API_ORIGIN", "GOOGLE_MAPS_API_KEY"]);
  const upstream = env.VITE_FREEMIUM_ENABLED === "true" ? env.PAROQUIAL_API_ORIGIN : undefined;
  const proxy = upstream ? { "/api/v1": { target: upstream } } : undefined;
  return {
    define: { "import.meta.env.GOOGLE_MAPS_API_KEY": JSON.stringify(env.GOOGLE_MAPS_API_KEY ?? "") },
    preview: { proxy },
    plugins: [react(), tailwindcss(), localLaunchSession(), ...(upstream ? [] : [localDemoData(env.VITE_PAROQUIAL_API_TENANT?.trim() ?? "")])],
    build: {
      rollupOptions: {
        output: {
          onlyExplicitManualChunks: true,
          manualChunks(id) {
            if (/\/node_modules\/(?:react|react-dom|react-router|react-router-dom|scheduler|@tanstack\/(?:query-core|react-query))\//.test(id)) return "react-runtime";
            if (id.includes("/node_modules/lucide-react/")) return "icons";
            if (/\/src\/shared\/(?:api\/http|lib\/(?:classNames|publicParishRoutes))\.ts$/.test(id)) return "app-core";
            if (id.includes("/src/features/links/") && !/\/(?:PublicLinksPage\.tsx|linkPresentation\.ts)$/.test(id)) return "links-ui";
            if (/\/src\/shared\/(?:components\/(?:CoverImage|PageState|PublicPageCover)|hooks\/(?:useDocumentTitle|usePublicChurches)|lib\/(?:parishCover|phone))\.[jt]sx?$/.test(id)) return "public-content";
            if (/\/src\/features\/admin\/Admin(?:ActionMenu|ConfirmDialog|CreateAction|FormDialog|FormStyles|Notice|Page|PageHeader|SaveBar|SectionTabs)\.[jt]sx?$/.test(id)) return "admin-ui";
          },
        },
      },
    },
    server: {
      host: "0.0.0.0",
      port: 5190,
      proxy: proxy ?? {
        "/api/v1/liturgy/today": {
          target: process.env.PAROQUIAL_API_ORIGIN?.trim() || "http://localhost:3000",
          changeOrigin: true,
        },
      },
    },
  };
});
