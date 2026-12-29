import { copyFile, mkdir, rm } from "node:fs/promises";
import { generateImages } from "./generate-images.mjs";

const files = [
  "index.html",
  "icon.svg",
  "manifest.webmanifest",
  "robots.txt",
  "service-worker.js",
  "sitemap.xml",
  "social-preview.svg",
  "llms.txt",
];

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await Promise.all(files.map((file) => copyFile(file, `dist/${file}`)));
await generateImages("dist");
console.log(`Built ${files.length + 6} files into dist/`);
