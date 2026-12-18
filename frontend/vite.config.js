import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const injectSwPrecachePlugin = (
  distDir = path.resolve(__dirname, "dist")
) => ({
  name: "firstfeels-sw-precache",
  closeBundle() {
    const swPath = path.join(distDir, "sw.js");
    const assetsDir = path.join(distDir, "assets");
    if (!fs.existsSync(swPath)) return;

    const assetUrls = fs.existsSync(assetsDir)
      ? fs
          .readdirSync(assetsDir)
          .filter((name) => /\.(?:js|css)$/i.test(name))
          .sort()
          .map((name) => `/assets/${name}`)
      : [];

    const hash = crypto
      .createHash("sha256")
      .update(assetUrls.join("|") || "empty")
      .digest("hex")
      .slice(0, 8);

    const raw = fs.readFileSync(swPath, "utf8");
    const updated = raw
      .replace(
        'const CACHE_NAME = "firstfeels-shell-v7";',
        `const CACHE_NAME = "firstfeels-shell-v7-${hash}";`
      )
      .replace(
        "const PRECACHE_ASSETS = [];",
        `const PRECACHE_ASSETS = ${JSON.stringify(assetUrls)};`
      );
    fs.writeFileSync(swPath, updated, "utf8");
  },
});

export default defineConfig({
  plugins: [react(), injectSwPrecachePlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://localhost:5001",
        changeOrigin: true,
      },
    },
  },
});
