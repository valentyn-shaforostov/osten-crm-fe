import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, statSync } from "node:fs";
import { env } from "node:process";
import { URL } from "node:url";

const { VITE_API_URL, FRONTEND_RELEASE_ID } = env;
if (!VITE_API_URL) throw new Error("VITE_API_URL is required");
const apiUrl = new URL(VITE_API_URL);
if (apiUrl.protocol !== "https:" || apiUrl.pathname !== "/api/v1" || apiUrl.href !== VITE_API_URL ||
    apiUrl.username || apiUrl.password || apiUrl.search || apiUrl.hash) {
  throw new Error("VITE_API_URL must be an absolute HTTPS URL ending in /api/v1");
}
if (!/^[a-f0-9]{40}-[0-9]+-[0-9]+$/.test(FRONTEND_RELEASE_ID)) {
  throw new Error("Invalid FRONTEND_RELEASE_ID");
}

const base = `/__osten_releases/${FRONTEND_RELEASE_ID}/`;
execFileSync("npm", ["run", "build", "--", "--base", base], { stdio: "inherit" });

const html = readFileSync("dist/index.html", "utf8");
const files = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((match) => match[1]);
for (const extension of [".js", ".css"]) {
  if (!files.some((file) => file.endsWith(extension))) {
    throw new Error(`Missing ${extension} entry in dist/index.html`);
  }
}
let apiFound = false;
for (const file of files) {
  const filename = file.slice(base.length);
  if (!file.startsWith(base) || !/^assets\/[\w.-]+$/.test(filename) ||
      !statSync(`dist/${filename}`).size) {
    throw new Error(`Invalid build asset: ${file}`);
  }
  if (filename.endsWith(".js") && readFileSync(`dist/${filename}`, "utf8").includes(VITE_API_URL)) {
    apiFound = true;
  }
}
if (!apiFound) throw new Error("Configured API URL is missing from the production JavaScript");
copyFileSync("deploy/.htaccess", "dist/.htaccess");
