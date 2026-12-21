// RF-TAL-31 (R19): lo que la puerta de talento.coddvisor.com necesita de la web
// construida para que un enlace se vea en un chat: las dos marcas entre las que
// pega la cabecera y la imagen de la marca con su nombre fijo. Que sean las
// mismas que nombran la puerta y el servidor lo comprueba
// herramientas/repartidor-de-talento.test.ts, que corre siempre.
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

describe("RF-TAL-31: la web construida y el enlace compartido", () => {
  it("RF-TAL-31: conserva las dos marcas de la puerta, con el título entre ellas", async () => {
    const html = await readFile(join(salida, "index.html"), "utf8");
    const [, entre] = html.split("<!-- cabecera -->");
    assert.match(entre?.split("<!-- /cabecera -->")[0] ?? "", /^\s*<title>[^<]+<\/title>\s*$/);
  });

  it("RF-TAL-31: trae compartir.png, de 300 px o más de ancho y menos de 600 KB", async () => {
    const imagen = await readFile(join(salida, "compartir.png"));
    assert.isBelow(imagen.byteLength, 600_000);
    // Un PNG dice su ancho en los bytes 16 a 19.
    assert.strictEqual(imagen.subarray(1, 4).toString("latin1"), "PNG");
    assert.isAtLeast(imagen.readUInt32BE(16), 300);
  });
});
