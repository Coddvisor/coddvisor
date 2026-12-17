// RF-TAL-31 (R19): lo que la puerta de talento.coddvisor.com necesita de la web
// construida para que un enlace se vea en un chat: las dos marcas entre las que
// pega la cabecera y la imagen de la marca con su nombre fijo.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

const raiz = fileURLToPath(new URL("../", import.meta.url));
let salida: string;

beforeAll(async () => {
  salida = await mkdtemp(join(tmpdir(), "talento-construido-"));
  await build({
    root: raiz,
    configFile: join(raiz, "vite.config.ts"),
    logLevel: "silent",
    build: { outDir: salida },
  });
}, 120_000);
afterAll(async () => {
  await rm(salida, { recursive: true, force: true });
});

/** Un dato escrito en el programa de la puerta o del servidor, que la web no importa. */
async function escritoEn(ruta: string, patron: RegExp): Promise<string[]> {
  const texto = await readFile(new URL(`../../../${ruta}`, import.meta.url), "utf8");
  return patron.exec(texto)?.slice(1) ?? [];
}

describe("RF-TAL-31: la web construida y el enlace compartido", () => {
  it("RF-TAL-31: conserva las dos marcas de la puerta, con el título entre ellas", async () => {
    const [abre, cierra] = await escritoEn(
      "sistema/aplicaciones/repartidor/configuracion.ts",
      /MARCAS_DE_LA_CABECERA = \["([^"]+)", "([^"]+)"\]/,
    );
    assert.isDefined(abre);
    const html = await readFile(join(salida, "index.html"), "utf8");
    const [, entre] = html.split(abre as string);
    assert.match(entre?.split(cierra as string)[0] ?? "", /^\s*<title>[^<]+<\/title>\s*$/);
  });

  it("RF-TAL-31: trae la imagen que nombra el servidor, de 300 px o más de ancho y menos de 600 KB", async () => {
    const [nombre] = await escritoEn(
      "modulos/empleo/servidor/cabecera.ts",
      /IMAGEN_PARA_COMPARTIR = "\/([^"]+)"/,
    );
    assert.isDefined(nombre);
    const imagen = await readFile(join(salida, nombre as string));
    assert.isBelow(imagen.byteLength, 600_000);
    // Un PNG dice su ancho en los bytes 16 a 19.
    assert.strictEqual(imagen.subarray(1, 4).toString("latin1"), "PNG");
    assert.isAtLeast(imagen.readUInt32BE(16), 300);
  });
});
