// Sirve las historias ya armadas (.storybook-construido) para las pruebas del navegador, en el puerto
// que eligió playwright.config.ts. Solo archivos de esa carpeta: una ruta que sale de ella no existe.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const CARPETA = fileURLToPath(new URL("../.storybook-construido/", import.meta.url));
const TIPOS: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};

const puerto = Number(process.env.UI_WEB_E2E_PUERTO);
if (!Number.isInteger(puerto) || puerto <= 0) throw new Error("Falta UI_WEB_E2E_PUERTO");

createServer(async (pedido, respuesta) => {
  const ruta = decodeURIComponent(new URL(pedido.url ?? "/", "http://x").pathname);
  const archivo = normalize(join(CARPETA, ruta.endsWith("/") ? `${ruta}index.html` : ruta));
  if (!archivo.startsWith(CARPETA.endsWith(sep) ? CARPETA : CARPETA + sep)) {
    respuesta.writeHead(404).end();
    return;
  }
  try {
    const contenido = await readFile(archivo);
    respuesta.writeHead(200, {
      "content-type": TIPOS[extname(archivo)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404).end();
  }
}).listen(puerto, "localhost");
