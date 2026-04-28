import { access, readFile } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;

const requiredFiles = [
  "angular.json",
  "ngsw-config.json",
  "package.json",
  "server.js",
  "src/app/app.component.css",
  "src/app/app.component.html",
  "src/app/app.component.ts",
  "src/app/app.config.ts",
  "src/app/app.routes.ts",
  "src/assets/icons/icon.svg",
  "src/index.html",
  "src/main.ts",
  "src/manifest.webmanifest",
  "src/styles.css"
];

for (const file of requiredFiles) {
  await access(join(root, file));
}

const packageJson = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const manifest = JSON.parse(await readFile(join(root, "src/manifest.webmanifest"), "utf8"));
const ngsw = JSON.parse(await readFile(join(root, "ngsw-config.json"), "utf8"));

const requiredDependencies = [
  "@angular/core",
  "@angular/service-worker",
  "express"
];

for (const dependency of requiredDependencies) {
  if (!packageJson.dependencies?.[dependency]) {
    throw new Error(`Missing dependency: ${dependency}`);
  }
}

if (manifest.display !== "standalone") {
  throw new Error("Manifest display must be standalone.");
}

if (!Array.isArray(manifest.icons) || manifest.icons.length === 0) {
  throw new Error("Manifest must include at least one icon.");
}

if (!Array.isArray(ngsw.assetGroups) || ngsw.assetGroups.length < 2) {
  throw new Error("Service worker config should cache app shell and assets.");
}

console.log("PWA project validation passed.");
