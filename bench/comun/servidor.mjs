// Servidor de archivos fijos para las mediciones. Sirve la carpeta bench/.
// Con aislar=true agrega COOP/COEP (necesarias para SharedArrayBuffer, que piden
// los VFS "opfs" y "opfs-wl" de SQLite). Solo escucha en 127.0.0.1.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".data": "application/octet-stream",
  ".tar.gz": "application/gzip",
  // Las portadas (prueba de diseño del 2-dic-2026) cargan logos SVG con <img>:
  // sin su tipo, el navegador no los dibuja.
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

export function arrancar({ puerto = 0, aislar = false } = {}) {
  const servidor = createServer(async (pedido, respuesta) => {
    try {
      const url = new URL(pedido.url, "http://x");
      const ruta = normalize(join(RAIZ, decodeURIComponent(url.pathname)));
      if (!ruta.startsWith(RAIZ)) throw new Error("fuera");
      const info = await stat(ruta);
      if (!info.isFile()) throw new Error("no es archivo");
      const cuerpo = await readFile(ruta);
      const cabeceras = { "content-type": TIPOS[extname(ruta)] ?? "application/octet-stream", "cache-control": "no-store" };
      if (aislar) {
        cabeceras["cross-origin-opener-policy"] = "same-origin";
        cabeceras["cross-origin-embedder-policy"] = "require-corp";
      }
      respuesta.writeHead(200, cabeceras);
      respuesta.end(cuerpo);
    } catch {
      respuesta.writeHead(404);
      respuesta.end();
    }
  });
  return new Promise((resolver) => {
    servidor.listen(puerto, "127.0.0.1", () => resolver({ servidor, url: `http://127.0.0.1:${servidor.address().port}` }));
  });
}
