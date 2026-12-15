import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const pages = [
  "index", "faq", "pricing", "register", "partner", "contact", "login", "dashboard",
  "profile", "create-ad", "advertisements", "view-ad", "payments",
  "admin-login", "admin", "driver-login", "driver",
];
const cleanPage = (url: string) => {
  const path = url.split("?")[0];
  const match = /^\/([^/]+)\/$/.exec(path);
  return match && match[1] !== "index" && pages.includes(match[1]) ? match[1] : undefined;
};

export default defineConfig({
  plugins: [
    react(),
    {
      name: "clean-page-routes",
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          if (!request.url) return next();
          const pathname = request.url.split("?")[0];
          const withoutSlash = /^\/([^/]+)$/.exec(pathname);
          if (withoutSlash && withoutSlash[1] !== "index" && pages.includes(withoutSlash[1])) {
            response.writeHead(308, { Location: `${pathname}/${request.url.slice(pathname.length)}` });
            response.end();
            return;
          }
          const page = cleanPage(request.url);
          if (page) request.url = `/${page}.html${request.url.slice(pathname.length)}`;
          next();
        });
      },
      transformIndexHtml(html, context) {
        const path = (context.originalUrl ?? "").split("?")[0];
        const name = path.split("/").filter(Boolean).at(-1);
        if (path.endsWith("/") && name && name !== "index" && pages.includes(name)) {
          return html.replace("<head>", '<head>\n    <base href="../" />');
        }
        return html;
      },
      async writeBundle(output) {
        const outDir = output.dir;
        if (!outDir) throw new Error("Clean routes require an output directory.");
        for (const page of pages.filter(page => page !== "index")) {
          const html = await readFile(resolve(outDir, `${page}.html`), "utf8");
          const folder = resolve(outDir, page);
          await mkdir(folder, { recursive: true });
          await writeFile(resolve(folder, "index.html"), html.replace("<head>", '<head>\n    <base href="../" />'));
        }
      },
    },
    {
      name: "adrover-favicon",
      transformIndexHtml: () => [
        {
          tag: "link",
          attrs: {
            rel: "icon",
            type: "image/png",
            href: "./assets/adrover-favicon.png",
          },
          injectTo: "head",
        },
      ],
    },
  ],
  base: "./",
  server: {
    watch: {
      ignored: ["**/.vs/**", "**/.git/**"],
    },
  },
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        pages.map((page) => [page, resolve(import.meta.dirname, `${page}.html`)]),
      ),
    },
  },
});
