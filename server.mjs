import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
};

const ALLOWED_FILES = new Set([
  "index.html",
  "styles.css",
  "app.js",
  "llms.txt",
  "robots.txt",
  "icon.png",
  "favicon.ico",
]);

const server = http.createServer((req, res) => {
  const reqPath = (req.url || "/").split("?")[0];
  if (reqPath === "/health") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ status: "ok", name: "DigitalFuture Hub", domain: "digitalfuture.app", services: 14 }));
    return;
  }

  if (req.method === "POST" && reqPath === "/_cogdepot/liveness") {
    let raw = "";
    req.on("data", (chunk) => {
      if (raw.length < 4096) raw += chunk.toString("utf8");
    });
    req.on("end", () => {
      try {
        const body = JSON.parse(raw || "{}");
        const nonce = body && typeof body.nonce === "string" ? body.nonce : "";
        if (!/^[a-f0-9]{16,128}$/i.test(nonce)) {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
          res.end(JSON.stringify({ error: "Invalid nonce" }));
          return;
        }
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
        res.end(JSON.stringify({ nonce }));
      } catch {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
        res.end(JSON.stringify({ error: "Invalid JSON body" }));
      }
    });
    return;
  }

  const name = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
  if (name === ".well-known/cogdepot-challenge.txt") {
    const challengePath = path.join(__dirname, ".well-known", "cogdepot-challenge.txt");
    if (fs.existsSync(challengePath)) {
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
      });
      fs.createReadStream(challengePath).pipe(res);
      return;
    }
  }
  if (name === ".well-known/ai-catalog.json" || /^\.well-known\/mcp\/cards\/[a-z0-9-]+\.json$/.test(name)) {
    const jsonPath = path.join(__dirname, ...name.split("/"));
    if (fs.existsSync(jsonPath)) {
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
      });
      fs.createReadStream(jsonPath).pipe(res);
      return;
    }
  }
  if (!ALLOWED_FILES.has(name)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const filePath = path.join(__dirname, name);
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const ext = path.extname(name);
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": ext === ".html" ? "public, max-age=300" : "public, max-age=86400",
    "X-Content-Type-Options": "nosniff",
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`DigitalFuture Hub listening on :${PORT}`);
});
