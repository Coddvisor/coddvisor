// La web construida no trae imágenes ni letras metidas dentro (data:). El
// Worker de talento.coddvisor.com sirve cada página con «img-src 'self'»
// (sistema/aplicaciones/repartidor/configuracion.ts), así que el navegador
// bloquea lo que venga como data: y la web sale sin el logo de Coddvisor ni el
// de Google. La construcción mete así, si no se le dice lo contrario, todo
// archivo de menos de 4 KB (RNF-SEG-01).
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

describe("RF-TAL-19: la web construida", () => {
  it("carga cada imagen y cada letra desde su propio archivo, nunca como data:", async () => {
    const salida = await build({ root: RAIZ, logLevel: "silent", build: { write: false } });
    const piezas = [salida].flat().flatMap((parte) => ("output" in parte ? parte.output : []));
    const conTexto = piezas.map((pieza) => ({
      archivo: pieza.fileName,
      texto: pieza.type === "chunk" ? pieza.code : String(pieza.source),
    }));
    // Si la construcción no devolviera nada, la comprobación de abajo pasaría sola.
    expect(conTexto.some((pieza) => pieza.archivo.endsWith(".svg"))).toBe(true);
    expect(
      conTexto
        .filter((pieza) => /data:(image|font)\//.test(pieza.texto))
        .map((pieza) => pieza.archivo),
    ).toEqual([]);
  }, 120_000);
});
