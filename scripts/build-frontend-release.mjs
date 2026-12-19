import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync, readFileSync, statSync } from "node:fs";
import { env } from "node:process";
import { createHash } from "node:crypto";

const { VITE_API_URL, FRONTEND_RELEASE_ID } = env;
if (VITE_API_URL !== "/api/v1") throw new Error("Production requires same-origin VITE_API_URL=/api/v1");
if (!/^[a-f0-9]{40}-[0-9]+-[0-9]+$/.test(FRONTEND_RELEASE_ID)) {
  throw new Error("Invalid FRONTEND_RELEASE_ID");
}

const base = `/releases/${FRONTEND_RELEASE_ID}/`;
execFileSync("npm", ["run", "build", "--", "--base", base], { stdio: "inherit" });

const html = readFileSync("dist/index.html", "utf8");
const files = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|woff2))"/g)].map((match) => match[1]);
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
writeFileSync("dist/release.txt", `${FRONTEND_RELEASE_ID}\n`);
const payload = ["index.html", "release.txt", ...readdirSync("dist/assets").sort().map((name) => `assets/${name}`)];
const manifest = payload.map((file) => {
  if (!/^(index\.html|release\.txt|assets\/[\w.-]+)$/.test(file) || file.endsWith(".map")) {
    throw new Error(`Unexpected release file: ${file}`);
  }
  return `${createHash("sha256").update(readFileSync(`dist/${file}`)).digest("hex")}  ${file}`;
});
writeFileSync("dist/SHA256SUMS", `${manifest.join("\n")}\n`);
