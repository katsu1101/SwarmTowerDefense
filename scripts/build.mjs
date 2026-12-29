import { copyFile, mkdir, rm } from "node:fs/promises";

const files = [
  "index.html",
  "icon.svg",
  "manifest.webmanifest",
  "robots.txt",
  "service-worker.js",
  "sitemap.xml",
  "social-preview.svg",
];

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await Promise.all(files.map((file) => copyFile(file, `dist/${file}`)));
console.log(`Built ${files.length} files into dist/`);
