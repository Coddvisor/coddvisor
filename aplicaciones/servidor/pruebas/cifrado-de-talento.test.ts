// RNF-PRO-05 (R9, T35, T40 y T43): quien migra, prepara y programa el reloj
// comprueba el certificado y el nombre del servidor antes de mandar su usuario.
// Cifrar sin comprobar no sirve: cualquiera que se ponga en medio cifra igual.
//
// Aquí un servidor falso, en esta computadora, hace de PostgreSQL con TLS. Lo
// que se mide es lo que alcanza a recibir: a un impostor no le llega nada.
import { execFileSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import dns from "node:dns";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import tls from "node:tls";
import { afterAll, afterEach, assert, beforeAll, beforeEach, describe, it, vi } from "vitest";
import { abrirConexion, certificadoDeSupabase } from "../src/conexion-de-talento.ts";
import { correrElReloj } from "../src/programar-trabajos.ts";

// Un nombre que no es de esta computadora, pero que aquí lleva a ella.
const NOMBRE = "base.ejemplo.test";
const RECHAZO_DE_PRUEBA = "servidor de prueba";

interface Pareja {
  readonly cert: string;
  readonly key: string;
}

let carpeta: string;
/** La raíz que la conexión toma por buena. */
let raiz: string;
let delNombre: Pareja;
let deOtroNombre: Pareja;
let ajeno: Pareja;

const openssl = (...args: string[]) => execFileSync("openssl", args, { stdio: "pipe" });
const enCarpeta = (nombre: string) => path.join(carpeta, nombre);
const CURVA = ["-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes"];

function crearRaiz(nombre: string): void {
  openssl(
    "req",
    "-x509",
    ...CURVA,
    "-days",
    "2",
    "-subj",
    `/CN=${nombre}`,
    "-keyout",
    enCarpeta(`${nombre}.key`),
    "-out",
    enCarpeta(`${nombre}.crt`),
  );
}

function crearServidor(nombre: string, raizQueFirma: string, dominio: string): Pareja {
  writeFileSync(
    enCarpeta(`${nombre}.ext`),
    `subjectAltName=DNS:${dominio}\nbasicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\n`,
  );
  openssl(
    "req",
    ...CURVA,
    "-subj",
    `/CN=${dominio}`,
    "-keyout",
    enCarpeta(`${nombre}.key`),
    "-out",
    enCarpeta(`${nombre}.csr`),
  );
  openssl(
    "x509",
    "-req",
    "-days",
    "2",
    "-in",
    enCarpeta(`${nombre}.csr`),
    "-CA",
    enCarpeta(`${raizQueFirma}.crt`),
    "-CAkey",
    enCarpeta(`${raizQueFirma}.key`),
    "-set_serial",
    "7",
    "-extfile",
    enCarpeta(`${nombre}.ext`),
    "-out",
    enCarpeta(`${nombre}.crt`),
  );
  return {
    cert: readFileSync(enCarpeta(`${nombre}.crt`), "utf8"),
    key: readFileSync(enCarpeta(`${nombre}.key`), "utf8"),
  };
}

beforeAll(() => {
  carpeta = mkdtempSync(path.join(tmpdir(), "coddvisor-cifrado-"));
  crearRaiz("raiz-conocida");
  crearRaiz("raiz-ajena");
  raiz = readFileSync(enCarpeta("raiz-conocida.crt"), "utf8");
  delNombre = crearServidor("del-nombre", "raiz-conocida", NOMBRE);
  deOtroNombre = crearServidor("de-otro-nombre", "raiz-conocida", "otra.ejemplo.test");
  ajeno = crearServidor("ajeno", "raiz-ajena", NOMBRE);
});

afterAll(() => {
  rmSync(carpeta, { recursive: true, force: true });
});

beforeEach(() => {
  const real = dns.lookup;
  vi.spyOn(dns, "lookup").mockImplementation(((
    nombre: string,
    opciones: dns.LookupOptions,
    listo: (...r: unknown[]) => void,
  ) => {
    if (nombre !== NOMBRE) return real(nombre, opciones, listo as never);
    if (opciones.all) listo(null, [{ address: "127.0.0.1", family: 4 }]);
    else listo(null, "127.0.0.1", 4);
  }) as never);
});

/** Cómo le llegó al servidor falso el pedido de entrada (usuario y base). */
type Llegada = "nada" | "cifrado" | "sin cifrar";

const servidores: net.Server[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(servidores.splice(0).map((s) => new Promise((listo) => s.close(listo))));
});

const PEDIDO_DE_TLS = 80877103;

function rechazo(): Buffer {
  const campos = Buffer.from(`SFATAL\0CXX000\0M${RECHAZO_DE_PRUEBA}\0\0`);
  const cabeza = Buffer.alloc(5);
  cabeza.write("E");
  cabeza.writeInt32BE(campos.length + 4, 1);
  return Buffer.concat([cabeza, campos]);
}

/** Un PostgreSQL de mentira: con pareja acepta TLS con ella; sin pareja dice que no lo tiene. */
async function servidorFalso(pareja: Pareja | null) {
  const recibido: { llegada: Llegada } = { llegada: "nada" };
  const atender = (canal: net.Socket, como: Llegada) => {
    canal.on("error", () => {});
    canal.once("data", () => {
      recibido.llegada = como;
      canal.end(rechazo());
    });
  };
  const servidor = net.createServer((enchufe) => {
    enchufe.on("error", () => {});
    enchufe.once("data", (primero: Buffer) => {
      if (primero.length === 8 && primero.readInt32BE(4) === PEDIDO_DE_TLS) {
        if (!pareja) {
          enchufe.write("N");
          atender(enchufe, "sin cifrar");
          return;
        }
        enchufe.write("S");
        atender(new tls.TLSSocket(enchufe, { isServer: true, ...pareja }), "cifrado");
        return;
      }
      recibido.llegada = "sin cifrar";
      enchufe.end(rechazo());
    });
  });
  servidores.push(servidor);
  await new Promise<void>((listo) => servidor.listen(0, "127.0.0.1", listo));
  const { port } = servidor.address() as net.AddressInfo;
  const direccion = (nombre: string, cola = "") =>
    `postgresql://postgres.proyecto:clave-inventada@${nombre}:${port}/postgres${cola}`;
  // Con «?host=» el controlador ya no lee el puerto de la dirección: va ahí mismo.
  const porOtroHost = direccion("localhost", `?host=${NOMBRE}:${port}`);
  return { direccion, porOtroHost, recibido };
}

async function consultar(conexion: string, certificado?: string): Promise<void> {
  const sql = await abrirConexion({ conexion, ensayo: false }, certificado);
  try {
    await sql.unsafe("select 1");
  } finally {
    await sql.end({ timeout: 1 });
  }
}

async function fallo(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa;
  } catch (e) {
    return `${(e as NodeJS.ErrnoException).code ?? ""} ${(e as Error).message}`;
  }
  return assert.fail("Debió fallar y no falló.");
}

const CADENA_AJENA = /SELF_SIGNED|UNABLE_TO_VERIFY|self.signed|unable to (verify|get)/i;
const OTRO_NOMBRE = /ERR_TLS_CERT_ALTNAME_INVALID/;
const LLEGO = new RegExp(RECHAZO_DE_PRUEBA);

describe("RNF-PRO-05: la conexión de Talento comprueba con quién habla", () => {
  it("con el certificado de la raíz conocida y el nombre del servidor, entra cifrada", async () => {
    const { direccion, recibido } = await servidorFalso(delNombre);
    assert.match(await fallo(consultar(direccion(NOMBRE), raiz)), LLEGO);
    assert.strictEqual(recibido.llegada, "cifrado");
  });

  it("con un certificado ajeno falla y al otro lado no le llega nada", async () => {
    const { direccion, recibido } = await servidorFalso(ajeno);
    assert.match(await fallo(consultar(direccion(NOMBRE), raiz)), CADENA_AJENA);
    assert.strictEqual(recibido.llegada, "nada");
  });

  it("con un certificado de la raíz conocida pero de otro nombre, falla", async () => {
    const { direccion, recibido } = await servidorFalso(deOtroNombre);
    assert.match(await fallo(consultar(direccion(NOMBRE), raiz)), OTRO_NOMBRE);
    assert.strictEqual(recibido.llegada, "nada");
  });

  it("si el otro lado dice que no tiene TLS, no sigue sin cifrar", async () => {
    const { direccion, recibido } = await servidorFalso(null);
    assert.match(await fallo(consultar(direccion(NOMBRE), raiz)), /SSL_NOT_SUPPORTED/);
    assert.strictEqual(recibido.llegada, "nada");
  });

  it("de fábrica usa la raíz de Supabase del repositorio: un certificado de otra falla", async () => {
    const { direccion, recibido } = await servidorFalso(delNombre);
    assert.match(await fallo(consultar(direccion(NOMBRE))), CADENA_AJENA);
    assert.strictEqual(recibido.llegada, "nada");
  });

  // Con un certificado vacío, Node vuelve a sus raíces de fábrica sin avisar.
  for (const [caso, texto] of [
    ["vacío", ""],
    ["que no es un certificado", "<html>404</html>"],
  ] as const)
    it(`con un certificado ${caso} se niega antes de conectar`, async () => {
      const { direccion, recibido } = await servidorFalso(delNombre);
      assert.match(await fallo(consultar(direccion(NOMBRE), texto)), /certificado de Supabase/);
      assert.strictEqual(recibido.llegada, "nada");
    });

  for (const cola of ["?sslmode=disable", "?sslmode=require", "?sslmode=prefer", "?ssl=false"])
    it(`lo que diga la dirección (${cola}) no baja la comprobación`, async () => {
      const { direccion, recibido } = await servidorFalso(ajeno);
      assert.match(await fallo(consultar(direccion(NOMBRE, cola), raiz)), CADENA_AJENA);
      assert.strictEqual(recibido.llegada, "nada");
    });

  it("«?host=» hacia afuera no pasa por «esta computadora»: el controlador lo mira primero", async () => {
    const { porOtroHost, recibido } = await servidorFalso(ajeno);
    assert.match(await fallo(consultar(porOtroHost, raiz)), CADENA_AJENA);
    assert.strictEqual(recibido.llegada, "nada");
  });

  it("con el servidor en esta computadora va sin cifrar", async () => {
    const { direccion, recibido } = await servidorFalso(delNombre);
    assert.match(await fallo(consultar(direccion("127.0.0.1"), raiz)), LLEGO);
    assert.strictEqual(recibido.llegada, "sin cifrar");
  });

  it("un ensayo que el controlador llevaría afuera se niega sin conectar", async () => {
    const { porOtroHost: conexion, recibido } = await servidorFalso(null);
    assert.match(await fallo(abrirConexion({ conexion, ensayo: true }, raiz)), /esta computadora/);
    assert.strictEqual(recibido.llegada, "nada");
  });
});

describe("RNF-PRO-05: el reloj de los trabajos comprueba con quién habla", () => {
  const entorno = (url: string) => ({
    BASE_DE_DATOS_URL_PLATAFORMA: url,
    TRABAJOS_FUNCION_URL: "https://ensayo.invalid/functions/v1/trabajos",
    TRABAJOS_SECRETO: "secreto-de-prueba-que-no-protege-nada-0123456789",
    TRABAJOS_REGION: "sa-east-1",
  });

  it("con un certificado ajeno falla y el secreto no sale", async () => {
    const { direccion, recibido } = await servidorFalso(ajeno);
    assert.match(await fallo(correrElReloj(entorno(direccion(NOMBRE)), raiz)), CADENA_AJENA);
    assert.strictEqual(recibido.llegada, "nada");
  });

  it("con el certificado bueno llega cifrado", async () => {
    const { direccion, recibido } = await servidorFalso(delNombre);
    assert.match(await fallo(correrElReloj(entorno(direccion(NOMBRE)), raiz)), LLEGO);
    assert.strictEqual(recibido.llegada, "cifrado");
  });
});

describe("RNF-SEG-02: lo que se guarda en el repositorio es solo un certificado público", () => {
  it("es una autoridad raíz de Supabase, vigente y sin ninguna llave", () => {
    const texto = certificadoDeSupabase();
    assert.notMatch(texto, /PRIVATE KEY/);
    assert.lengthOf(texto.match(/-----BEGIN CERTIFICATE-----/g) ?? [], 1);
    const certificado = new X509Certificate(texto);
    assert.isTrue(certificado.ca, "no es de una autoridad");
    assert.include(certificado.subject, "Supabase");
    assert.strictEqual(certificado.subject, certificado.issuer);
    assert.isTrue(certificado.verify(certificado.publicKey), "no está firmado por sí mismo");
    assert.isAbove(new Date(certificado.validTo).getTime(), Date.now(), "venció");
  });
});
