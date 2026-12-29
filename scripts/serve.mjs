import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { networkInterfaces } from "node:os";

const root = "dist";
const port = Number(process.env.PORT) || 8000;

function parseHost(args) {
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--host" && args[i + 1]) return args[i + 1];
    if (args[i].startsWith("--host=")) return args[i].slice("--host=".length);
  }
  return process.env.HOST || "127.0.0.1";
}

const host = parseHost(process.argv.slice(2));
const lanMode = host === "0.0.0.0" || host === "::";

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};

createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const relativePath = normalize(pathname === "/" ? "index.html" : pathname.slice(1));

  if (relativePath.startsWith("..")) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  try {
    const body = await readFile(join(root, relativePath));
    response.writeHead(200, {
      "Content-Type": types[extname(relativePath)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}).listen(port, host, () => {
  console.log(`Local test server: http://localhost:${port}/`);
  if (lanMode) {
    const addresses = Object.values(networkInterfaces())
      .flat()
      .filter((entry) => entry && entry.family === "IPv4" && !entry.internal)
      .map((entry) => entry.address);
    for (const address of [...new Set(addresses)]) {
      console.log(`LAN test server:   http://${address}:${port}/`);
    }
    console.log("同じWi-Fi/LAN内の端末から上のURLで開けます。信頼できるネットワークでのみ使ってください。");
  }
});
