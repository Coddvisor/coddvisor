// RF-TAL-04: la conexión de la carga del padrón y de la vigía. Las dos corren
// en GitHub Actions, con un registro público:
//
// - Fuera de esta computadora, la clave solo se entrega a quien prueba ser la
//   base: se revisa su certificado, además de cifrar.
// - Una dirección mal escrita no sale en el registro, porque lleva la clave.
//
// El impostor escucha en 127.0.0.1. «LOCALHOST», en mayúsculas, es esta misma
// computadora, pero el programa la trata como de fuera: así se recorre el
// camino de una base remota sin salir a la red. La clave es inventada.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer as crearHttp } from "node:http";
import { createServer, type Server, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TLSSocket } from "node:tls";
import { fileURLToPath } from "node:url";
import { afterAll, assert, beforeAll, beforeEach, describe, it } from "vitest";
import { baseDelPadronEnPostgres } from "../src/cargar-padron.ts";

const CLAVE = "clave-inventada-123";
const guion = (nombre: string) => fileURLToPath(new URL(`../src/${nombre}`, import.meta.url));

let carpeta: string;
let certificado: string;
let impostor: Server;
let direccion: string;
const recibidas: string[] = [];
const abiertos: Socket[] = [];

beforeAll(async () => {
  carpeta = mkdtempSync(join(tmpdir(), "impostor-"));
  const llave = join(carpeta, "llave.pem");
  const publico = join(carpeta, "certificado.pem");
  // Firmado por sí mismo: nadie lo reconoce, salvo quien lo reciba como propio.
  execFileSync(
    "openssl",
    ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=impostor"].concat(
      ["-addext", "subjectAltName=DNS:LOCALHOST", "-keyout", llave, "-out", publico],
    ),
    { stdio: "ignore" },
  );
  certificado = readFileSync(publico, "utf8");
  const opciones = { isServer: true, key: readFileSync(llave), cert: certificado };
  impostor = createServer((s) => {
    abiertos.push(s);
    s.on("error", () => {});
    s.once("data", () => {
      s.write("S"); // «sí, ciframos»
      const t = new TLSSocket(s, opciones);
      t.on("error", () => {});
      let pedida = false;
      t.on("data", (d: Buffer) => {
        if (!pedida) {
          pedida = true;
          t.write(Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 3])); // pide la clave en claro
        } else if (d[0] === 0x70) {
          recibidas.push(d.subarray(5, d.length - 1).toString("utf8"));
          t.destroy();
        }
      });
    });
  });
  await new Promise<void>((listo) => impostor.listen(0, "127.0.0.1", listo));
  const { port } = impostor.address() as { port: number };
  direccion = `postgres://rol:${CLAVE}@LOCALHOST:${port}/postgres`;
}, 60_000);

afterAll(() => {
  for (const s of abiertos) s.destroy();
  impostor?.close();
  if (carpeta) rmSync(carpeta, { recursive: true, force: true });
});

beforeEach(() => {
  recibidas.length = 0;
});

const intentar = async (ca?: string) => {
  const base = baseDelPadronEnPostgres(direccion, ca);
  await base.enTransaccion(async () => {}).catch(() => {});
  await base.cerrar();
};

const correr = (nombre: string, env: Record<string, string>) =>
  new Promise<void>((fin) => {
    spawn(process.execPath, [guion(nombre)], {
      env: { PATH: process.env.PATH, ...env },
      stdio: "ignore",
    }).once("exit", () => fin());
  });

describe("RF-TAL-04: la conexión de la carga y de la vigía", () => {
  it("la carga no entrega la clave a un certificado que no reconoce", async () => {
    await intentar();
    assert.deepStrictEqual(recibidas, []);
  }, 60_000);

  it("con el certificado de la base como propio, sí conecta", async () => {
    await intentar(certificado);
    assert.deepStrictEqual(recibidas.slice(0, 1), [CLAVE]);
  }, 60_000);

  it("la vigía tampoco la entrega", async () => {
    await correr("vigia.ts", { BASE_DE_DATOS_URL_TRABAJOS: direccion });
    assert.deepStrictEqual(recibidas, []);
  }, 60_000);

  it.each([
    ["cargar-padron.ts", "BASE_DE_DATOS_URL_PADRON"],
    ["vigia.ts", "BASE_DE_DATOS_URL_TRABAJOS"],
  ])("%s con una dirección mal escrita no anota la clave", (nombre, llave) => {
    const r = spawnSync(process.execPath, [guion(nombre)], {
      // PADRON_URL apunta a un puerto cerrado de aquí: nunca se llama a SUNAT.
      env: {
        PATH: process.env.PATH,
        [llave]: `postgres://rol:${CLAVE}@localhost:99999/postgres`,
        PADRON_URL: "http://127.0.0.1:1/",
      },
      encoding: "utf8",
      timeout: 60_000,
    });
    assert.strictEqual(r.status, 1);
    assert.notInclude(`${r.stdout}${r.stderr}`, CLAVE);
  });

  it("si SUNAT no entrega el archivo, el registro dice por qué", async () => {
    const sunat = crearHttp((_, r) => r.writeHead(500).end());
    await new Promise<void>((listo) => sunat.listen(0, "127.0.0.1", listo));
    const { port } = sunat.address() as { port: number };
    let anotado = "";
    const hijo = spawn(process.execPath, [guion("cargar-padron.ts")], {
      env: {
        PATH: process.env.PATH,
        BASE_DE_DATOS_URL_PADRON: `postgres://rol:${CLAVE}@localhost:1/postgres`,
        PADRON_URL: `http://127.0.0.1:${port}/`,
      },
    });
    hijo.stderr.on("data", (d: Buffer) => {
      anotado += d.toString();
    });
    await new Promise((fin) => hijo.once("close", fin));
    sunat.close();
    assert.include(anotado, "SUNAT respondió 500");
    assert.notInclude(anotado, CLAVE);
  }, 60_000);
});
