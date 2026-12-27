// RNF-SEG-01, R9 T37: el Worker de Talento (sistema/aplicaciones/repartidor)
// responde con claves de texto cuando no reenvía un pedido: «falla de nuestro
// lado», «demasiados pedidos», desde la revisión de seguridad del 22-dic-2026
// «revise los datos» a un cuerpo de más del tope y, a lo que pide otra web en
// los caminos de entrar, «no se puede hacer desde aquí». La web arma la
// frase desde el catálogo de Talento. Si una clave no está, la persona vería la
// clave y no una frase. Se lee la configuración como texto: el Worker vive en
// sistema/, que usa npm, y esta prueba corre en la raíz. Aquí también se atan
// los topes del cuerpo: el de Talento y, desde la revisión independiente de la
// solicitud 634, el de gestion, cada uno con el de su servidor.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const configuracion = readFileSync(
  join(raiz, "sistema/aplicaciones/repartidor/configuracion.ts"),
  "utf8",
);
const carpeta = join(raiz, "paquetes/textos/catalogo/es-PE");
const catalogo: Record<string, string> = {};
for (const archivo of readdirSync(carpeta).filter((a) => a.endsWith(".json")))
  Object.assign(catalogo, JSON.parse(readFileSync(join(carpeta, archivo), "utf8")));

const bloque =
  /export const ERRORES_DE_TALENTO = \{([\s\S]*?)\} as const;/.exec(configuracion)?.[1] ?? "";
const claves = [...bloque.matchAll(/:\s*"([a-z_.]+)"/g)].map((m) => m[1] ?? "");

describe("RNF-SEG-01: los textos del Worker de Talento", () => {
  it("RNF-SEG-01: el Worker nombra cuatro claves de texto", () => {
    assert.strictEqual(claves.length, 4);
  });

  it("RNF-SEG-01: cada clave que pone el Worker tiene su frase en el catálogo", () => {
    for (const clave of claves) {
      assert.isString(catalogo[clave], `falta ${clave} en paquetes/textos/catalogo/es-PE`);
      assert.notStrictEqual(catalogo[clave], "");
    }
  });
});

describe("RNF-DIS-03: el Worker y el servidor cortan el cuerpo en el mismo largo", () => {
  // Si el Worker cortara más largo, la función recibiría lo que no va a leer;
  // si cortara más corto, frenaría un pedido que el servidor sí acepta.
  const enBytes = (texto: string | undefined) => Number((texto ?? "").replaceAll("_", ""));

  it("RNF-DIS-03: el tope del Worker de Talento es el del servidor", () => {
    const delWorker = enBytes(/largoMaximoDelPedidoDeTalento: ([\d_]+),/.exec(configuracion)?.[1]);
    const delServidor = enBytes(
      /export const LARGO_MAXIMO_DEL_CUERPO = ([\d_]+);/.exec(
        readFileSync(join(raiz, "aplicaciones/servidor/src/app.ts"), "utf8"),
      )?.[1],
    );
    assert.isAbove(delServidor, 0);
    assert.strictEqual(delWorker, delServidor);
  });

  it("RNF-DIS-03: el tope del Worker para gestion es el del servidor del sistema", () => {
    const delWorker = enBytes(/largoMaximoDelPedidoDeGestion: ([\d_]+),/.exec(configuracion)?.[1]);
    const delServidor = enBytes(
      /export const LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA = ([\d_]+);/.exec(
        readFileSync(join(raiz, "aplicaciones/servidor/src/sistema.ts"), "utf8"),
      )?.[1],
    );
    assert.isAbove(delServidor, 0);
    assert.strictEqual(delWorker, delServidor);
  });

  it("RNF-DIS-03: el Worker corta el cuerpo de Talento y el de gestion con la clave del servidor, que tiene su frase en el catálogo", () => {
    // La web ve la misma frase corte quien corte: el Worker o el servidor.
    const largoDe = (errores: string) =>
      /largo:\s*"([a-z_.]+)"/.exec(
        new RegExp(`export const ${errores} = \\{([\\s\\S]*?)\\} as const;`).exec(
          configuracion,
        )?.[1] ?? "",
      )?.[1];
    const delServidor =
      /respuestaDeProblema\(413, "([a-z_.]+)"\)/.exec(
        readFileSync(join(raiz, "aplicaciones/servidor/src/tope-del-cuerpo.ts"), "utf8"),
      )?.[1] ?? "";
    assert.isString(
      catalogo[delServidor],
      `falta «${delServidor}» en paquetes/textos/catalogo/es-PE`,
    );
    assert.notStrictEqual(catalogo[delServidor], "");
    assert.strictEqual(largoDe("ERRORES_DE_TALENTO"), delServidor);
    assert.strictEqual(largoDe("ERRORES_DE_LA_WEB"), delServidor);
  });
});

describe("RF-TAL-31: la puerta y el servidor hablan de la misma cabecera", () => {
  const leer = (ruta: string) => readFileSync(join(raiz, ruta), "utf8");

  it("RF-TAL-31: el camino que pide la puerta es el de la ruta del servidor", () => {
    const camino = /CABECERA_DE_UN_AVISO = \{\s*camino: "([^"]+)"/.exec(configuracion)?.[1] ?? "";
    assert.isNotEmpty(camino);
    assert.include(leer("modulos/empleo/servidor/rutas.ts"), `path: "${camino}{referencia}"`);
  });

  it("RF-TAL-31: la puerta lee los tres datos que el contrato entrega", () => {
    const contrato = leer("modulos/empleo/servidor/referencias.ts");
    assert.include(
      contrato,
      ".object({ visible: z.boolean(), camino: z.string().nullable(), cabecera: z.string() })",
    );
    const puerta = leer("sistema/aplicaciones/repartidor/repartidor.ts");
    for (const dato of ["visible", "camino", "cabecera"]) assert.include(puerta, `c.${dato}`);
  });

  it("RF-TAL-31: la web lleva las dos marcas de la puerta, con el título entre ellas", () => {
    const marcas = /MARCAS_DE_LA_CABECERA = \["([^"]+)", "([^"]+)"\]/.exec(configuracion);
    assert.isNotNull(marcas);
    const [, abre = "", cierra = ""] = marcas ?? [];
    const html = leer("aplicaciones/talento/index.html");
    const entre = html.split(abre)[1]?.split(cierra)[0] ?? "";
    assert.match(entre, /^\s*<title>[^<]+<\/title>\s*$/);
  });

  it("RF-TAL-31: la web emite la imagen con el nombre que dice el servidor", () => {
    const nombre = /IMAGEN_PARA_COMPARTIR = "\/([^"]+)"/.exec(
      leer("modulos/empleo/servidor/cabecera.ts"),
    )?.[1];
    assert.isDefined(nombre);
    assert.include(leer("aplicaciones/talento/vite.config.ts"), `fileName: "${nombre}"`);
  });
});
