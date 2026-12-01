// El modo de prueba de la comunidad, solo para esta computadora:
//
//   npm run probar:comunidad      (dentro de sistema/)
//
// Levanta en http://localhost:8081 las páginas de la comunidad, como se verán en
// comunidad.coddvisor.com al abrir para leer: una base PGlite en memoria con la
// comunidad del Perú abierta y gente de muestra que pregunta, responde, marca
// «Me sirvió», elige, retira y publica sin firma, por las mismas puertas que
// usará el servicio. Al cerrarlo (Ctrl+C) todo desaparece.
//
// Hace lo que hará el Worker de Cloudflare: sirve los archivos fijos (los
// estilos, los colores y los logos) y le pasa todo lo demás a las páginas del
// servicio, con el camino de la comunidad delante.

import { on } from "node:events";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PREFIJO_DE_LA_COMUNIDAD } from "../../aplicaciones/servicio/comunidad/rutas.ts";
import { montarLaComunidad } from "../../aplicaciones/servicio/comunidad/pruebas/montaje.ts";
import { esPedidoLocal, revisarModoDePrueba } from "../probar-entrar/candado.ts";

const ANFITRION = "127.0.0.1";
const PUERTO_POR_OMISION = 8081;
const SISTEMA = fileURLToPath(new URL("../../", import.meta.url));
const RAIZ_DEL_REPOSITORIO = path.resolve(SISTEMA, "..");

/** Los archivos fijos, como los servirá Cloudflare en comunidad.coddvisor.com. */
const CARPETAS: ReadonlyArray<readonly [string, string]> = [
  ["/comunidad/", path.join(SISTEMA, "aplicaciones/oficina/comunidad")],
  ["/diseno/", path.join(SISTEMA, "diseno")],
  ["/marca/", path.join(RAIZ_DEL_REPOSITORIO, "marca")],
];

const TIPOS: Readonly<Record<string, string>> = {
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

function puertoPedido(argumentos: readonly string[]): number {
  const i = argumentos.indexOf("--puerto");
  const valor = i >= 0 ? Number.parseInt(argumentos[i + 1] ?? "", 10) : PUERTO_POR_OMISION;
  if (!Number.isSafeInteger(valor) || valor < 1024 || valor > 65_535) throw new Error("El puerto va de 1024 a 65535.");
  return valor;
}

const argumentos = process.argv.slice(2);
const candado = revisarModoDePrueba({ argumentos, entorno: process.env, anfitrion: ANFITRION });
if (!candado.ok) {
  console.error(`\nEl modo de prueba no arranca:\n  - ${candado.error.join("\n  - ")}\n`);
  process.exit(1);
}
const PUERTO = puertoPedido(argumentos);
const ORIGEN = `http://localhost:${String(PUERTO)}`;

console.log("\nPreparando la base en memoria y la gente de muestra...");
// La dirección única de cada página apunta aquí; las guías y el pie, al sitio de prueba.
const montaje = await montarLaComunidad({ origen: ORIGEN });
const c = montaje.comunidad;

// La gente de muestra: doce bodegas de Arequipa de 2 a 5 (su descripción
// alcanza el mínimo de 10) y una botica de Lima, que no alcanza.
const vecinas = [];
for (let i = 0; i < 11; i += 1) vecinas.push(await c.persona("Vecina"));
const rosa = await c.persona("Rosa");
const luz = await c.persona("Luz", { rubro: "botica", region: "lima", tamano: "1" });
const ana = await c.persona("Ana", { rol: "dueno" });

const yape = await c.publicar(rosa, { espacio: "caja", segundo: "bodega", texto: "Un cliente me mostró en su celular que ya me yapeó, pero a mí no me llegó nada. ¿Le entrego el producto?" });
const noLeEntrego = await c.responder(luz, yape, "No, hasta ver el cobro en los movimientos de la app de su negocio. Hay aplicaciones que imitan la de Yape.");
await c.responder(ana, noLeEntrego, "Yo hago lo mismo. Y no me fío del mensaje de texto.");
const espero = await c.responder(ana, yape, "Espero a ver el aviso de la app antes de entregar, aunque haya cola.");
await c.elegir(rosa, yape, noLeEntrego);
for (const v of vecinas.slice(0, 6)) await c.marcar(v, yape);
for (const v of vecinas.slice(0, 3)) await c.marcar(v, noLeEntrego);
await c.marcar(rosa, espero);
await c.publicar(ana, { espacio: "finanzas", segundo: "bodega", texto: "Uso el mismo Yape para las ventas de la bodega y para los gastos de la casa. ¿Está mal?" });
await c.publicar(luz, { espacio: "planilla", texto: "¿Le puedo pagar el sueldo a mi ayudante por Yape?" });
await c.publicar(rosa, { espacio: "inventario", tipo: "corto", texto: "Hoy conté el inventario con mi hija y nos tomó la mitad del tiempo." });
const retirada = await c.publicar(ana, { espacio: "sunat", texto: "Esta pregunta la retiró quien la escribió." });
await c.retirar(ana, retirada);
await c.publicadoSinFirma(rosa, { texto: "Me olvidé de declarar un mes. ¿Qué hago para no pagar una multa grande?", caso: { rubro: "bodega", region: "arequipa" } });

async function servirArchivo(ruta: string, salida: ServerResponse): Promise<boolean> {
  const encontrada = CARPETAS.find(([prefijo]) => ruta.startsWith(prefijo));
  if (encontrada === undefined) return false;
  const [prefijo, carpeta] = encontrada;
  const completa = path.resolve(carpeta, ruta.slice(prefijo.length));
  const tipo = TIPOS[path.extname(completa)];
  if (!completa.startsWith(carpeta + path.sep) || tipo === undefined) {
    salida.statusCode = 404;
    salida.end();
    return true;
  }
  try {
    const contenido = await readFile(completa);
    salida.setHeader("content-type", tipo);
    salida.setHeader("x-content-type-options", "nosniff");
    salida.end(contenido);
  } catch {
    salida.statusCode = 404;
    salida.end();
  }
  return true;
}

async function atender(pedido: IncomingMessage, salida: ServerResponse): Promise<void> {
  if (!esPedidoLocal(pedido.headers.host, PUERTO)) {
    salida.statusCode = 421;
    salida.end();
    return;
  }
  const url = new URL(pedido.url ?? "/", ORIGEN);
  if (await servirArchivo(url.pathname, salida)) return;
  // Lo demás va a las páginas del servicio, como lo reenvía el Worker.
  const respuesta = await montaje.atender(new Request(new URL(`${PREFIJO_DE_LA_COMUNIDAD}${url.pathname}${url.search}`, ORIGEN), { method: pedido.method ?? "GET" }));
  salida.statusCode = respuesta.status;
  respuesta.headers.forEach((valor, nombre) => { salida.setHeader(nombre, valor); });
  salida.end(Buffer.from(await respuesta.arrayBuffer()));
}

async function atenderSinCaerse(pedido: IncomingMessage, salida: ServerResponse): Promise<void> {
  try {
    await atender(pedido, salida);
  } catch (error) {
    console.error("Falló un pedido:", error);
    if (!salida.headersSent) salida.statusCode = 500;
    salida.end();
  }
}

const servidor = createServer();
const parar = new AbortController();
process.on("SIGINT", () => { parar.abort(); });
process.on("SIGTERM", () => { parar.abort(); });
await new Promise<void>((listo) => {
  servidor.listen(PUERTO, ANFITRION, listo);
});
console.log(`\nLa comunidad de prueba está en ${ORIGEN}\n(solo en esta computadora; Ctrl+C para cerrarla)\n`);

// Un pedido a la vez, como en el modo de prueba de entrar: la base en memoria tiene una sola conexión.
try {
  for await (const [pedido, salida] of on(servidor, "request", { signal: parar.signal })) {
    await atenderSinCaerse(pedido as IncomingMessage, salida as ServerResponse);
  }
} catch (error) {
  if (!parar.signal.aborted) throw error;
} finally {
  servidor.closeAllConnections();
  servidor.close();
  await montaje.cerrar();
  console.log("Modo de prueba cerrado.");
}
