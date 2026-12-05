// Serves site/ for local checks: node scripts/serve.mjs [port]
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../site/", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".svg": "image/svg+xml", ".json": "application/json" };

export function serve(port = 4173) {
  const server = http.createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, "");
    const file = join(ROOT, path === "" ? "index.html" : path);
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const s = await stat(file);
      const body = await readFile(file);
      const range = req.headers.range && /bytes=(\d+)-(\d*)/.exec(req.headers.range);
      if (range) {
        const a = +range[1], b = range[2] ? +range[2] : s.size - 1;
        res.writeHead(206, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Content-Range": `bytes ${a}-${b}/${s.size}`, "Accept-Ranges": "bytes", "Content-Length": b - a + 1 });
        res.end(body.subarray(a, b + 1)); return;
      }
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Accept-Ranges": "bytes" }).end(body);
    } catch { res.writeHead(404).end("not found"); }
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = +(process.argv[2] ?? 4173);
  await serve(port);
  console.log(`Serving site/ at http://localhost:${port}`);
}
