import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { parseCv } from "./lib/parse-cv";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const virtualModuleId = "virtual:cv-content";
const resolvedVirtualModuleId = `\0${virtualModuleId}`;

function cvContentPlugin(): Plugin {
  return {
    name: "cv-content",
    resolveId(id) {
      return id === virtualModuleId ? resolvedVirtualModuleId : undefined;
    },
    load(id) {
      if (id !== resolvedVirtualModuleId) return undefined;

      const configuredPath = process.env.CV_FILE ?? "content/cv.md";
      const cvPath = path.resolve(projectRoot, configuredPath);

      if (!fs.existsSync(cvPath)) {
        throw new Error(`Markdown file not found: ${cvPath}`);
      }

      const source = fs.readFileSync(cvPath, "utf8");
      const cv = parseCv(source, cvPath);

      if (cv.identity.portrait.startsWith("/")) {
        const portraitPath = path.join(projectRoot, "public", cv.identity.portrait.slice(1));
        if (!fs.existsSync(portraitPath)) {
          throw new Error(`Portrait not found: ${portraitPath}`);
        }
        const extension = path.extname(portraitPath).slice(1).toLowerCase();
        const mime = extension === "jpg" || extension === "jpeg" ? "image/jpeg" : `image/${extension}`;
        cv.identity.portrait = `data:${mime};base64,${fs.readFileSync(portraitPath).toString("base64")}`;
      }

      return `export default ${JSON.stringify(cv)};`;
    },
  };
}

export default defineConfig({
  publicDir: false,
  plugins: [cvContentPlugin(), react(), viteSingleFile()],
  build: {
    assetsInlineLimit: Number.POSITIVE_INFINITY,
    cssCodeSplit: false,
  },
});
