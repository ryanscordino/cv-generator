import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptsDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptsDirectory, "..");
const mode = process.argv[2];
const markdownArgument = process.argv[3] ?? "content/cv.md";
const markdownPath = path.resolve(process.cwd(), markdownArgument);

if (!new Set(["dev", "build", "generate"]).has(mode)) {
  console.error("Usage: node scripts/run.mjs <dev|build|generate> [path/to/cv.md]");
  process.exit(1);
}

try {
  await fs.access(markdownPath);
} catch {
  console.error(`Markdown file not found: ${markdownPath}`);
  process.exit(1);
}

const viteCli = path.join(projectRoot, "node_modules", "vite", "bin", "vite.js");

function run(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, options);
    child.on("error", reject);
    child.on("exit", (code, signal) => {
      if (signal || code !== 0) {
        reject(new Error(`Command failed${signal ? ` with signal ${signal}` : ` with code ${code}`}.`));
        return;
      }
      resolve();
    });
  });
}

try {
  const viteMode = mode === "dev" ? "dev" : "build";
  await run(process.execPath, [viteCli, viteMode], {
    cwd: projectRoot,
    env: { ...process.env, CV_FILE: markdownPath },
    stdio: "inherit",
  });

  if (mode !== "dev") {
    const generatedIndex = path.join(projectRoot, "dist", "index.html");
    const generatedCv = path.join(projectRoot, "dist", "cv.html");
    await fs.rm(generatedCv, { force: true });
    await fs.rename(generatedIndex, generatedCv);
    console.log(`\nGenerated ${generatedCv}`);

    if (mode === "generate") {
      const { renderPdf } = await import("./render-pdf.mjs");
      await renderPdf({ htmlPath: generatedCv, projectRoot });
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
