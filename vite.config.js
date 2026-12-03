import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = dirname(fileURLToPath(import.meta.url));

function rewriteGameRoutes(req) {
  const path = req.url?.split("?")[0];
  if (path === "/john-henry" || path === "/john-henry/") req.url = "/john-henry/index.html";
  if (path === "/sisyphus" || path === "/sisyphus/") req.url = "/sisyphus/index.html";
  if (path === "/next-spring" || path === "/next-spring/") req.url = "/next-spring/index.html";
  if (path === "/siddhartha" || path === "/siddhartha/") req.url = "/siddhartha/index.html";
}

function gameRoutes() {
  return {
    name: "game-routes",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewriteGameRoutes(req);
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewriteGameRoutes(req);
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [gameRoutes()],
  build: {
    rollupOptions: {
      input: {
        johnHenry: resolve(root, "john-henry/index.html"),
        main: resolve(root, "index.html"),
        sisyphus: resolve(root, "sisyphus/index.html"),
        nextSpring: resolve(root, "next-spring/index.html"),
        siddhartha: resolve(root, "siddhartha/index.html"),
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
  },
});
