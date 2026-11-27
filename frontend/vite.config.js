import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const assetRootDir = path.resolve(__dirname, "asset");

const MIME_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
};

const createAssetMiddleware = (rootDir) => (req, res, next) => {
  const rawUrl = (req.url || "").split("?")[0];
  if (!rawUrl.startsWith("/asset/")) {
    return next();
  }

  const relativePath = decodeURIComponent(rawUrl.slice("/asset/".length));
  const resolvedPath = path.resolve(rootDir, relativePath);
  const rootPrefix = rootDir.endsWith(path.sep) ? rootDir : `${rootDir}${path.sep}`;

  if (resolvedPath !== rootDir && !resolvedPath.startsWith(rootPrefix)) {
    res.statusCode = 403;
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
    res.statusCode = 404;
    res.end("Not Found");
    return;
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
  fs.createReadStream(resolvedPath).pipe(res);
};

const localAssetPlugin = () => {
  let outDir = path.resolve(__dirname, "dist");

  return {
    name: "local-asset-dir",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use(createAssetMiddleware(assetRootDir));
    },
    configurePreviewServer(server) {
      const distAssetDir = path.resolve(outDir, "asset");
      const previewRoot = fs.existsSync(distAssetDir) ? distAssetDir : assetRootDir;
      server.middlewares.use(createAssetMiddleware(previewRoot));
    },
    closeBundle() {
      if (fs.existsSync(assetRootDir)) {
        fs.cpSync(assetRootDir, path.resolve(outDir, "asset"), {
          recursive: true,
        });
      }
    },
  };
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localAssetPlugin()],
});
