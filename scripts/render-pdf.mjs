import fs from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const browserNames = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"];

async function isFile(candidate) {
  if (!candidate) return false;
  try {
    return (await fs.stat(candidate)).isFile();
  } catch {
    return false;
  }
}

async function findBrowser() {
  const configured = process.env.CV_CHROME_PATH || process.env.PUPPETEER_EXECUTABLE_PATH;
  if (configured) {
    if (await isFile(configured)) return configured;
    throw new Error(`Configured Chrome executable not found: ${configured}`);
  }

  const candidates = process.platform === "darwin"
    ? [
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
      ]
    : process.platform === "win32"
      ? [
          path.join(process.env.PROGRAMFILES || "", "Google", "Chrome", "Application", "chrome.exe"),
          path.join(process.env["PROGRAMFILES(X86)"] || "", "Google", "Chrome", "Application", "chrome.exe"),
          path.join(process.env.LOCALAPPDATA || "", "Google", "Chrome", "Application", "chrome.exe"),
        ]
      : [];

  for (const candidate of candidates) {
    if (await isFile(candidate)) return candidate;
  }

  if (process.platform !== "win32") {
    for (const name of browserNames) {
      const result = spawnSync("which", [name], { encoding: "utf8" });
      const candidate = result.status === 0 ? result.stdout.trim() : "";
      if (await isFile(candidate)) return candidate;
    }
  }

  throw new Error(
    "Chrome, Chromium, or Edge is required to generate the PDF. Install one, or set CV_CHROME_PATH to its executable.",
  );
}

export async function renderPdf({ htmlPath, projectRoot }) {
  const pdfPath = path.join(projectRoot, "dist", "cv.pdf");
  const executablePath = await findBrowser();
  const browser = await puppeteer.launch({ executablePath, headless: true });

  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    await page.emulateMediaType("print");
    await page.pdf({
      path: pdfPath,
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
  } finally {
    await browser.close();
  }

  console.log(`Generated ${pdfPath}`);
  return pdfPath;
}
