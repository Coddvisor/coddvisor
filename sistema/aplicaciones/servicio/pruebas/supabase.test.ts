// El proveedor de cuentas real (Supabase Auth) de punta a punta, sin cuentas
// reales: las rutas del servicio, el proveedor de verdad, un Supabase Auth falso
// que responde como GoTrue (supabase-falso.ts) y la base en memoria, con su
// gancho «antes de crear una cuenta» de verdad.
//
// Google ida y vuelta con PKCE y estado, correo bueno y malo (mismo mensaje),
// segundo paso bueno y malo, inscripción de la app de códigos, renovación,
// salir (también con el pase vencido), alta con Google por «Abra su negocio» y
// rechazo de un alta por otro camino. Y que la base anote la app de la cuenta cada
// vez que Supabase dice que la tiene (user.factors): al entrar con contraseña o
// con Google, al volver del alta, al renovar, al confirmarla y al escribir el
// código, y que si la base falla al anotar la entrada falle (decisión 8 ter de
// identidad). Cada anotación tiene una prueba con una cuenta que nadie anotó
// antes, así que quitar una la hace fallar. Y lo que protege el cupo compartido de
// Supabase: un 429 suyo no borra la sesión, y los cupos compartidos por IP, por
// correo y por cuenta (en la base) cortan antes de llamarlo. Y la prueba de que
// es una persona (Turnstile): la de la contraseña la revisa Supabase, la del
// permiso de alta el servicio.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { crearLlavero } from "#modulos/identidad";
import { paquetePeru } from "#paquetes/pe";
import { LIMITES_DEL_SERVICIO } from "../configuracion.ts";
import { paquetesPorPais, type Piezas } from "../entrar.ts";
import { crearProveedorDeSupabase } from "../proveedor/supabase.ts";
import { COOKIES } from "../rutas/http.ts";
import { crearManejador, PAGINAS, RUTAS, type Manejador } from "../rutas/rutas.ts";
import { crearBase, ESPERADO, EMISOR, fundar, llaveDelPortero, registrar, uuid7, type Base } from "../../../modulos/identidad/pruebas/apoyo.ts";
import { repartidorDePrueba } from "./repartidor-de-prueba.ts";
import { puertaSinWorker } from "./puerta-sin-worker.ts";
import { crearSupabaseFalso, QR_EN_SVG, type CuentaDelFalso, type SupabaseFalso } from "./supabase-falso.ts";
import { crearVerificadorDeTurnstile } from "../proveedor/turnstile.ts";
import { ENCABEZADO_DE_LA_IP } from "../rutas/ip.ts";
import { crearCloudflareFalso, TURNSTILE_DE_PRUEBA } from "./turnstile-falso.ts";
import { esperarLejosDelBorde, topeDe } from "./cupos-de-prueba.ts";

/**
 * Revisa un error como lo ve el registro del servidor, que escribe su código y el
 * de su causa, nunca su mensaje. La causa se da entera o por su código.
 */
const conCodigo = (codigo: string, causa?: unknown) => (error: unknown): boolean => {
  assert.equal((error as { code?: unknown }).code, codigo);
  const deVerdad = (error as { cause?: unknown }).cause;
  if (typeof causa === "string") assert.equal((deVerdad as { code?: unknown } | undefined)?.code, causa);
  else if (causa !== undefined) assert.equal(deVerdad, causa);
  return true;
};

const ORIGEN = "https://app.ejemplo.test";
const CLAVE_PUBLICA = "sb_publishable_clave-de-prueba-0123456789";
const CODIGO_DE_LA_APP = "246810";
const CONTRASENA = "una frase de ejemplo para entrar";
const PRUEBA = TURNSTILE_DE_PRUEBA.prueba;
const cloudflare = crearCloudflareFalso();
const CAPTCHA = { llaveDelSitio: TURNSTILE_DE_PRUEBA.llaveDelSitio, verificar: crearVerificadorDeTurnstile({ secreto: TURNSTILE_DE_PRUEBA.secreto, dominio: null, pedir: cloudflare.pedir }) };

const cuenta = (correo: string, nombre: string, cambios: Partial<CuentaDelFalso> = {}): CuentaDelFalso => ({
  id: uuid7(), correo, nombre, contrasena: CONTRASENA, proveedor: "email", confirmada: true, conSegundoPaso: false, ...cambios,
});
const CUENTAS = {
  duena: cuenta("duena@ejemplo.test", "Dueña de Ejemplo", { conSegundoPaso: true }),
  // Solo para la prueba del cupo de códigos: al llenarlo, su cuenta queda cortada unos minutos.
  conCodigos: cuenta("con.codigos@ejemplo.test", "Cajera de Ejemplo", { conSegundoPaso: true }),
  vendedor: cuenta("vendedor@ejemplo.test", "Vendedor de Ejemplo"),
  sinConfirmar: cuenta("sin.confirmar@ejemplo.test", "Sin Confirmar de Ejemplo", { confirmada: false }),
  conGoogle: cuenta("con.google@ejemplo.test", "Persona con Google", { contrasena: null, proveedor: "google" }),
};

let db: Base;
let falso: SupabaseFalso;
let manejador: Manejador;

/** El gancho de verdad, llamado como lo llama Supabase Auth: con su rol, supabase_auth_admin. */
async function ganchoDeLaBase(evento: unknown): Promise<unknown> {
  await db.exec("begin");
  try {
    await db.exec("set local role supabase_auth_admin");
    const { rows: [fila] } = await db.query("select ganchos.antes_de_crear_cuenta($1::jsonb) as respuesta", [JSON.stringify(evento)]);
    return fila?.["respuesta"];
  } finally {
    await db.exec("rollback");
  }
}

before(async () => {
  db = await crearBase();
  const { firmar } = await llaveDelPortero(db);
  falso = await crearSupabaseFalso({
    emisor: EMISOR, audiencia: ESPERADO.audiencia, clavePublica: CLAVE_PUBLICA, codigoDeLaApp: CODIGO_DE_LA_APP,
    vueltasPermitidas: [ORIGEN], duracionDelPaseS: 3600, reloj: Date.now, cuentas: Object.values(CUENTAS),
    antesDeCrearUnaCuenta: ganchoDeLaBase, captcha: PRUEBA,
  });
  // Las cuentas de Coddvisor, con el id que les dio Supabase.
  await db.exec("set role coddvisor_entrada");
  for (const c of Object.values(CUENTAS)) await registrar(db, firmar, { id: uuid7(), proveedor: c.id, correo: c.correo, nombre: c.nombre });
  await db.exec("reset role");
  const { rows: [duena] } = await db.query("select id::text as id from control.cuenta where proveedor_cuenta_id = $1", [CUENTAS.duena.id]);
  await db.exec("set role coddvisor_entrada");
  await fundar(db, firmar, String(duena?.["id"]), "Bodega de Ejemplo");
  await db.exec("reset role");

  const piezas: Piezas = {
    repartidor: repartidorDePrueba(db, { enFila: true }),
    llavero: crearLlavero({ pedir: async () => await (await falso.pedir(new Request(`${EMISOR}/.well-known/jwks.json`))).json() as unknown, reloj: Date.now }),
    esperado: ESPERADO,
    firmar,
    reloj: Date.now,
    negociosPorPagina: LIMITES_DEL_SERVICIO.negociosPorPagina,
    paquetes: paquetesPorPais([paquetePeru]),
  };
  piezasBase = piezas;
  const proveedor = crearProveedorDeSupabase({ direccion: EMISOR, clavePublica: CLAVE_PUBLICA, pedir: falso.pedir });
  manejador = crearManejador({ piezas, proveedor, origen: ORIGEN, captcha: CAPTCHA, puerta: puertaSinWorker });
});
after(async () => {
  await db.close();
});

type Jarro = Map<string, string>;

/** Otro Supabase Auth falso, con sus propias cuentas y el mismo gancho de la base. */
async function crearSupabaseFalsoCon(cuentas: readonly CuentaDelFalso[]): Promise<SupabaseFalso> {
  return await crearSupabaseFalso({
    emisor: EMISOR, audiencia: ESPERADO.audiencia, clavePublica: CLAVE_PUBLICA, codigoDeLaApp: CODIGO_DE_LA_APP,
    vueltasPermitidas: [ORIGEN], duracionDelPaseS: 3600, reloj: Date.now, cuentas, antesDeCrearUnaCuenta: ganchoDeLaBase, captcha: PRUEBA,
  });
}

let piezasBase: Piezas;
/** Las piezas de la base, con el juego de llaves de este falso. */
const piezasDe = (f: SupabaseFalso): Piezas => ({
  ...piezasBase,
  llavero: crearLlavero({ pedir: async () => await (await f.pedir(new Request(`${EMISOR}/.well-known/jwks.json`))).json() as unknown, reloj: Date.now }),
});

/** Un POST desde el panel con la IP de la persona, para un manejador cualquiera. */
function peticionDesde(ip: string, ruta: string, cuerpo: unknown): Request {
  const pedido = peticion(ruta, cuerpo);
  pedido.headers.set(ENCABEZADO_DE_LA_IP, ip);
  return pedido;
}

/** Un POST desde el panel, para un manejador cualquiera. */
function peticion(ruta: string, cuerpo?: unknown, jarro?: Jarro): Request {
  const h = new Headers({ origin: ORIGEN, "content-type": "application/json", "sec-fetch-site": "same-origin" });
  if (jarro !== undefined && jarro.size > 0) h.set("cookie", [...jarro].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; "));
  return new Request(new URL(ruta, ORIGEN), { method: "POST", headers: h, ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }) });
}

async function pedir(ruta: string, { metodo = "GET", cuerpo, jarro, ip }: { metodo?: string; cuerpo?: unknown; jarro?: Jarro; ip?: string } = {}): Promise<Response> {
  const h = new Headers();
  if (ip !== undefined) h.set(ENCABEZADO_DE_LA_IP, ip);
  if (metodo !== "GET") {
    h.set("origin", ORIGEN);
    h.set("content-type", "application/json");
    h.set("sec-fetch-site", "same-origin");
  }
  if (jarro !== undefined && jarro.size > 0) h.set("cookie", [...jarro].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; "));
  return await manejador(new Request(new URL(ruta, ORIGEN), { method: metodo, headers: h, ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }) }));
}

function guardar(jarro: Jarro, r: Response): Jarro {
  for (const c of r.headers.getSetCookie()) {
    const [par = ""] = c.split(";");
    const igual = par.indexOf("=");
    if (/Max-Age=0/.test(c)) jarro.delete(par.slice(0, igual));
    else jarro.set(par.slice(0, igual), decodeURIComponent(par.slice(igual + 1)));
  }
  return jarro;
}

const json = async (r: Response): Promise<unknown> => await r.json();
const lugar = (r: Response): URL => new URL(r.headers.get("location") ?? "");
const caminoDe = (u: URL): string => `${u.pathname}${u.search}`;

function nivelDe(jarro: Jarro): unknown {
  const [, medio = ""] = (jarro.get(COOKIES.sesion) ?? "").split(".");
  return (JSON.parse(Buffer.from(medio, "base64url").toString("utf8")) as Record<string, unknown>)["aal"];
}

async function entrarConCorreo(correo: string, contrasena = CONTRASENA, ip?: string): Promise<{ r: Response; jarro: Jarro }> {
  const r = await pedir(RUTAS.entrarConCorreo, { metodo: "POST", cuerpo: { correo, contrasena, captcha: PRUEBA }, ...(ip === undefined ? {} : { ip }) });
  return { r, jarro: guardar(new Map(), r) };
}

/** Ida y vuelta con Google por una ruta del servicio (entrar o abrir): la respuesta de la vuelta. */
async function idaYVueltaConGoogle(ruta: string, persona: { correo: string; nombre: string }, jarro: Jarro = new Map()): Promise<{ r: Response; jarro: Jarro }> {
  const ida = await pedir(ruta, { jarro });
  assert.equal(ida.status, 303);
  guardar(jarro, ida);
  const vuelta = new URL(await falso.simularGoogle(ida.headers.get("location") ?? "", persona));
  assert.equal(vuelta.origin, ORIGEN);
  const r = await pedir(caminoDe(vuelta), { jarro });
  return { r, jarro: guardar(jarro, r) };
}

/** Si la base tiene anotada la app de la cuenta de Supabase con ese id. */
const anotada = async (proveedorCuentaId: string): Promise<unknown> =>
  (await db.query("select segundo_paso_anotado_en is not null as si from control.cuenta where proveedor_cuenta_id = $1", [proveedorCuentaId])).rows[0]?.["si"];

/**
 * Una cuenta con su app de códigos que ninguna otra prueba usó, en su propio
 * Supabase falso y registrada en Coddvisor, todavía sin anotar: como la del
 * fundador antes de este cambio. Con un manejador para ese falso.
 */
async function cuentaConAppSinAnotar(correo: string, nombre: string, cambios: Partial<CuentaDelFalso> = {}, piezas?: (f: SupabaseFalso) => Piezas): Promise<{ persona: CuentaDelFalso; otro: SupabaseFalso; m: Manejador }> {
  const persona = cuenta(correo, nombre, { conSegundoPaso: true, ...cambios });
  const otro = await crearSupabaseFalsoCon([persona]);
  await db.exec("set role coddvisor_entrada");
  await registrar(db, piezasBase.firmar, { id: uuid7(), proveedor: persona.id, correo: persona.correo, nombre: persona.nombre });
  await db.exec("reset role");
  const m = crearManejador({ piezas: (piezas ?? piezasDe)(otro), proveedor: crearProveedorDeSupabase({ direccion: EMISOR, clavePublica: CLAVE_PUBLICA, pedir: otro.pedir }), origen: ORIGEN, captcha: CAPTCHA, puerta: puertaSinWorker });
  assert.equal(await anotada(persona.id), false);
  return { persona, otro, m };
}

/** Una sesión que Supabase dio directo, sin pasar por esta versión del servicio: su pase y su renovación en el jarro. */
async function sesionDirecta(otro: SupabaseFalso, persona: CuentaDelFalso): Promise<Jarro> {
  const sesion = await otro.pedir(new Request(`${EMISOR}/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: CLAVE_PUBLICA, "content-type": "application/json" },
    body: JSON.stringify({ email: persona.correo, password: CONTRASENA, gotrue_meta_security: { captcha_token: PRUEBA } }),
  }));
  const { access_token: pase, refresh_token: renovacion } = (await sesion.json()) as { access_token: string; refresh_token: string };
  return new Map([[COOKIES.sesion, pase], [COOKIES.renovacion, renovacion]]);
}

/** Ida y vuelta con Google por un manejador y un falso cualquiera: la respuesta de la vuelta. */
async function idaYVueltaCon(m: Manejador, otro: SupabaseFalso, ruta: string, persona: { correo: string; nombre: string }, jarro: Jarro = new Map()): Promise<{ r: Response; jarro: Jarro }> {
  const ir = async (camino: string): Promise<Response> => {
    const r = await m(new Request(new URL(camino, ORIGEN), { headers: jarro.size > 0 ? { cookie: [...jarro].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ") } : {} }));
    guardar(jarro, r);
    return r;
  };
  const ida = await ir(ruta);
  assert.equal(ida.status, 303);
  const r = await ir(caminoDe(new URL(await otro.simularGoogle(ida.headers.get("location") ?? "", persona))));
  return { r, jarro };
}

describe("entrar con correo y contraseña contra Supabase Auth", () => {
  // Va primero: mira la cuenta antes de que ninguna otra prueba entre con ella.
  it("si user.factors trae una app confirmada, la base la anota al entrar, antes del código; sin app, no", async () => {
    assert.equal(await anotada(CUENTAS.duena.id), false);
    await entrarConCorreo(CUENTAS.duena.correo);
    assert.equal(await anotada(CUENTAS.duena.id), true);
    await entrarConCorreo(CUENTAS.vendedor.correo);
    assert.equal(await anotada(CUENTAS.vendedor.id), false);
  });

  it("si la base falla al anotar la app, la entrada falla: 500, sin sesión en las cookies y la cuenta sin anotar", async () => {
    // La base «se corta» justo en la puerta que anota (identidad.anotar_segundo_paso).
    const conLaBaseRota = (f: SupabaseFalso): Piezas => ({
      ...piezasDe(f),
      repartidor: repartidorDePrueba(db, { enFila: true, fallarEn: "select identidad.anotar_segundo_paso($1, $2, $3, $4)" }),
    });
    const { persona, m } = await cuentaConAppSinAnotar("base.rota@ejemplo.test", "Base Rota de Ejemplo", {}, conLaBaseRota);
    const r = await m(peticion(RUTAS.entrarConCorreo, { correo: persona.correo, contrasena: CONTRASENA, captcha: PRUEBA }));
    // Por si la conexión que falló quedó con el rol del servicio: para mirar, quien migra.
    await db.exec("reset role");
    assert.deepEqual([r.status, await json(r)], [500, { error: "interno" }]);
    assert.ok(!r.headers.getSetCookie().some((c) => c.startsWith("__Host-")), JSON.stringify(r.headers.getSetCookie()));
    assert.equal(await anotada(persona.id), false);
  });

  it("la contraseña buena deja el pase y su renovación en cookies, y pide el segundo paso si la cuenta lo tiene", async () => {
    const { r, jarro } = await entrarConCorreo(CUENTAS.duena.correo);
    assert.equal(r.status, 200);
    assert.deepEqual(await json(r), { siguiente: "segundo_paso" });
    assert.ok(jarro.get(COOKIES.renovacion));
    assert.equal(nivelDe(jarro), "aal1");
  });

  it("sin app de códigos sigue directo a sus negocios", async () => {
    const { r } = await entrarConCorreo(CUENTAS.vendedor.correo);
    assert.deepEqual(await json(r), { siguiente: "negocios" });
  });

  it("una contraseña equivocada, un correo que no existe y un correo sin confirmar responden exactamente lo mismo", async () => {
    const vistas = await Promise.all([
      entrarConCorreo(CUENTAS.duena.correo, "otra frase que no es la de ella"),
      entrarConCorreo("nadie@ejemplo.test"),
      entrarConCorreo(CUENTAS.sinConfirmar.correo),
      entrarConCorreo(CUENTAS.conGoogle.correo),
    ].map(async (p) => { const { r } = await p; return { estado: r.status, cuerpo: await r.text(), cookies: r.headers.getSetCookie() }; }));
    for (const v of vistas) assert.deepEqual(v, vistas[0]);
    assert.equal(vistas[0]?.estado, 401);
    assert.equal(vistas[0]?.cuerpo, JSON.stringify({ error: "credenciales" }));
  });
});

describe("el segundo paso con la app de códigos", () => {
  it("un código equivocado no pasa; el bueno deja un pase aal2 y abre sus negocios", async () => {
    const { jarro } = await entrarConCorreo(CUENTAS.duena.correo);
    const malo = await pedir(RUTAS.segundoPaso, { metodo: "POST", cuerpo: { codigo: "000000" }, jarro });
    assert.deepEqual([malo.status, await json(malo)], [401, { error: "codigo_incorrecto" }]);
    const bueno = await pedir(RUTAS.segundoPaso, { metodo: "POST", cuerpo: { codigo: CODIGO_DE_LA_APP }, jarro });
    assert.deepEqual([bueno.status, await json(bueno)], [200, { siguiente: "negocios" }]);
    guardar(jarro, bueno);
    assert.equal(nivelDe(jarro), "aal2");
    const lista = (await json(await pedir(RUTAS.negocios, { jarro }))) as { negocios: Array<{ nombre: string }> };
    assert.deepEqual(lista.negocios.map((n) => n.nombre), ["Bodega de Ejemplo"]);
  });

  it("una cuenta sin app de códigos lo dice", async () => {
    const { jarro } = await entrarConCorreo(CUENTAS.vendedor.correo);
    const r = await pedir(RUTAS.segundoPaso, { metodo: "POST", cuerpo: { codigo: CODIGO_DE_LA_APP }, jarro });
    assert.deepEqual(await json(r), { error: "sin_segundo_paso" });
  });

  it("escribir el código anota la app, aunque la sesión no haya entrado por el servicio", async () => {
    // Una sesión que Supabase dio directo: ninguna entrada del servicio anotó la
    // app. Es la red para cuando la anotación de antes no llegó a la base.
    const { persona, otro, m } = await cuentaConAppSinAnotar("codigo.anota@ejemplo.test", "Código que Anota");
    const jarro = await sesionDirecta(otro, persona);
    const r = await m(peticion(RUTAS.segundoPaso, { codigo: CODIGO_DE_LA_APP }, jarro));
    assert.deepEqual([r.status, await json(r)], [200, { siguiente: "negocios" }]);
    assert.equal(nivelDe(guardar(jarro, r)), "aal2");
    assert.equal(await anotada(persona.id), true);
  });

  it("el QR de Supabase pesa más que las demás respuestas de Supabase Auth, y la inscripción tiene tope para leerlo entero", () => {
    // Así las pruebas de la inscripción pasan por el tamaño de verdad (el 28-nov-2026
    // el tope general cortó la primera inscripción real).
    assert.ok(QR_EN_SVG.length > LIMITES_DEL_SERVICIO.largoMaximoDeLaRespuestaDelProveedor, "el falso manda un QR del tamaño del de Supabase");
    assert.ok(QR_EN_SVG.length * 2 < LIMITES_DEL_SERVICIO.largoMaximoDeLaInscripcion, "con margen para un enlace más largo");
  });

  it("inscribir la app: da el enlace y el secreto, un código malo no la confirma y el bueno deja un pase aal2", async () => {
    const { jarro } = await entrarConCorreo(CUENTAS.vendedor.correo);
    const r = await pedir(RUTAS.inscribirSegundoPaso, { metodo: "POST", jarro });
    assert.equal(r.status, 200);
    const { factor, enlace, secreto } = (await json(r)) as { factor: string; enlace: string; secreto: string };
    assert.match(enlace, /^otpauth:\/\/totp\//);
    assert.ok(secreto.length > 0);
    const malo = await pedir(RUTAS.confirmarInscripcion, { metodo: "POST", cuerpo: { factor, codigo: "000000" }, jarro });
    assert.deepEqual([malo.status, await json(malo)], [401, { error: "codigo_incorrecto" }]);
    const ajeno = await pedir(RUTAS.confirmarInscripcion, { metodo: "POST", cuerpo: { factor: uuid7(), codigo: CODIGO_DE_LA_APP }, jarro });
    assert.deepEqual([ajeno.status, await json(ajeno)], [401, { error: "codigo_incorrecto" }]);
    const bueno = await pedir(RUTAS.confirmarInscripcion, { metodo: "POST", cuerpo: { factor, codigo: CODIGO_DE_LA_APP }, jarro });
    assert.deepEqual([bueno.status, await json(bueno)], [200, { siguiente: "negocios" }]);
    guardar(jarro, bueno);
    assert.equal(nivelDe(jarro), "aal2");
    // Recargar o volver «Atrás» después de «Listo» no da otro QR: la app ya está inscrita.
    const recarga = await pedir(RUTAS.inscribirSegundoPaso, { metodo: "POST", jarro });
    assert.deepEqual([recarga.status, await json(recarga)], [409, { error: "ya_inscrita" }]);
    assert.deepEqual(recarga.headers.getSetCookie(), []);
    // Confirmarla la anota en la base: desde ahí no abre ningún negocio con un solo paso.
    assert.equal(await anotada(CUENTAS.vendedor.id), true);
    // Desde ahora, al entrar con su contraseña le pide el código.
    const otraVez = await entrarConCorreo(CUENTAS.vendedor.correo);
    assert.deepEqual(await json(otraVez.r), { siguiente: "segundo_paso" });
  });

  it("con la app ya confirmada, una sesión sin el segundo paso no inscribe otra, y la sesión sigue", async () => {
    const { jarro } = await entrarConCorreo(CUENTAS.duena.correo);
    const r = await pedir(RUTAS.inscribirSegundoPaso, { metodo: "POST", jarro });
    assert.deepEqual([r.status, await json(r)], [403, { error: "faltan_dos_pasos" }]);
    assert.deepEqual(r.headers.getSetCookie(), []);
    assert.equal(nivelDe(jarro), "aal1");
    // Con el segundo paso hecho tampoco inscribe otra: ya tiene su app, y una
    // segunda no serviría (el segundo paso usa la primera confirmada).
    guardar(jarro, await pedir(RUTAS.segundoPaso, { metodo: "POST", cuerpo: { codigo: CODIGO_DE_LA_APP }, jarro }));
    const otra = await pedir(RUTAS.inscribirSegundoPaso, { metodo: "POST", jarro });
    assert.deepEqual([otra.status, await json(otra)], [409, { error: "ya_inscrita" }]);
    assert.equal(nivelDe(jarro), "aal2");
  });

  it("volver a pedir la inscripción (recargar la pantalla) da otro QR, no un error", async () => {
    const persona = cuenta("recarga@ejemplo.test", "Recarga de Ejemplo");
    const otro = await crearSupabaseFalsoCon([persona]);
    const m = crearManejador({ piezas: piezasDe(otro), proveedor: crearProveedorDeSupabase({ direccion: EMISOR, clavePublica: CLAVE_PUBLICA, pedir: otro.pedir }), origen: ORIGEN, captcha: CAPTCHA, puerta: puertaSinWorker });
    const entrada = await m(peticion(RUTAS.entrarConCorreo, { correo: persona.correo, contrasena: CONTRASENA, captcha: PRUEBA }));
    const jarro = guardar(new Map(), entrada);
    const primera = await m(peticion(RUTAS.inscribirSegundoPaso, undefined, jarro));
    const segunda = await m(peticion(RUTAS.inscribirSegundoPaso, undefined, jarro));
    assert.deepEqual([primera.status, segunda.status], [200, 200]);
    const factor = ((await json(segunda)) as { factor: string }).factor;
    assert.notEqual(((await json(primera)) as { factor: string }).factor, factor);
    // Al confirmar una, Supabase borra las otras sin confirmar: queda una sola app.
    const bueno = await m(peticion(RUTAS.confirmarInscripcion, { factor, codigo: CODIGO_DE_LA_APP }, jarro));
    assert.equal(bueno.status, 200);
    guardar(jarro, bueno);
    const usuario = await otro.pedir(new Request(`${EMISOR}/user`, { headers: { apikey: CLAVE_PUBLICA, authorization: `Bearer ${jarro.get(COOKIES.sesion) ?? ""}` } }));
    const { factors } = (await usuario.json()) as { factors: Array<{ id: string; status: string }> };
    assert.deepEqual(factors.map((f) => [f.id, f.status]), [[factor, "verified"]]);
  });

  it("muchos QR seguidos sin confirmar llegan al tope de Supabase: pide esperar, y a los cinco minutos se puede otra vez", async () => {
    const persona = cuenta("muchos.qr@ejemplo.test", "Muchos QR de Ejemplo");
    let ahora = Date.now();
    const otro = await crearSupabaseFalso({
      emisor: EMISOR, audiencia: ESPERADO.audiencia, clavePublica: CLAVE_PUBLICA, codigoDeLaApp: CODIGO_DE_LA_APP,
      vueltasPermitidas: [ORIGEN], duracionDelPaseS: 3600, reloj: () => ahora, cuentas: [persona], antesDeCrearUnaCuenta: ganchoDeLaBase, captcha: PRUEBA,
    });
    const m = crearManejador({ piezas: piezasDe(otro), proveedor: crearProveedorDeSupabase({ direccion: EMISOR, clavePublica: CLAVE_PUBLICA, pedir: otro.pedir }), origen: ORIGEN, captcha: CAPTCHA, puerta: puertaSinWorker });
    const jarro = guardar(new Map(), await m(peticion(RUTAS.entrarConCorreo, { correo: persona.correo, contrasena: CONTRASENA, captcha: PRUEBA })));
    const TOPE_DE_SUPABASE = 10;
    for (let i = 0; i < TOPE_DE_SUPABASE; i += 1) assert.equal((await m(peticion(RUTAS.inscribirSegundoPaso, undefined, jarro))).status, 200);
    const tope = await m(peticion(RUTAS.inscribirSegundoPaso, undefined, jarro));
    assert.deepEqual([tope.status, await json(tope)], [429, { error: "demasiados_intentos" }]);
    assert.deepEqual(tope.headers.getSetCookie(), []);
    // Supabase borra los sin confirmar de más de cinco minutos al pedir el siguiente.
    ahora += 301 * 1000;
    assert.equal((await m(peticion(RUTAS.inscribirSegundoPaso, undefined, jarro))).status, 200);
  });

  it("sin sesión no se inscribe nada", async () => {
    const r = await pedir(RUTAS.inscribirSegundoPaso, { metodo: "POST" });
    assert.deepEqual([r.status, await json(r)], [401, { error: "sin_sesion" }]);
  });
});

describe("renovar y salir", () => {
  // Hoy ninguna página llama a renovar: esto cuida la ruta para cuando la llamen.
  it("renovar la sesión de una cuenta que ya tenía su app la anota", async () => {
    const { persona, otro, m } = await cuentaConAppSinAnotar("con.app.de.antes@ejemplo.test", "Con App de Antes");
    // Una sesión que Supabase dio antes, sin pasar por esta versión del servicio.
    const jarro = await sesionDirecta(otro, persona);
    const r = await m(peticion(RUTAS.renovar, {}, jarro));
    assert.deepEqual([r.status, await json(r)], [200, { siguiente: "segundo_paso" }]);
    assert.equal(await anotada(persona.id), true);
  });

  it("renovar da un pase nuevo de la misma sesión; la renovación vieja ya no sirve", async () => {
    const { jarro } = await entrarConCorreo(CUENTAS.duena.correo);
    const antes = { pase: jarro.get(COOKIES.sesion), renovacion: jarro.get(COOKIES.renovacion) ?? "" };
    const r = await pedir(RUTAS.renovar, { metodo: "POST", jarro });
    assert.deepEqual([r.status, await json(r)], [200, { siguiente: "segundo_paso" }]);
    guardar(jarro, r);
    assert.notEqual(jarro.get(COOKIES.sesion), antes.pase);
    assert.notEqual(jarro.get(COOKIES.renovacion), antes.renovacion);
    const vieja = await pedir(RUTAS.renovar, { metodo: "POST", jarro: new Map([[COOKIES.sesion, antes.pase ?? ""], [COOKIES.renovacion, antes.renovacion]]) });
    assert.deepEqual([vieja.status, await json(vieja)], [401, { error: "sin_sesion" }]);
    assert.ok(vieja.headers.getSetCookie().some((c) => c.startsWith(`${COOKIES.sesion}=;`)));
  });

  it("salir cierra la sesión en Supabase y en Coddvisor: el pase copiado ya no entra", async () => {
    const { jarro } = await entrarConCorreo(CUENTAS.vendedor.correo);
    const codigo = await pedir(RUTAS.segundoPaso, { metodo: "POST", cuerpo: { codigo: CODIGO_DE_LA_APP }, jarro });
    guardar(jarro, codigo);
    const copia = new Map(jarro);
    const abiertas = falso.sesionesAbiertas(CUENTAS.vendedor.id);
    const r = await pedir(RUTAS.salir, { metodo: "POST", jarro });
    assert.equal(r.status, 200);
    assert.equal(falso.sesionesAbiertas(CUENTAS.vendedor.id), abiertas - 1);
    assert.equal((await pedir(RUTAS.negocios, { jarro: copia })).status, 401);
    assert.equal((await pedir(RUTAS.renovar, { metodo: "POST", jarro: copia })).status, 401);
  });

  it("salir con el pase ya vencido renueva y cierra igual la sesión en Supabase", async () => {
    const { jarro } = await entrarConCorreo(CUENTAS.vendedor.correo);
    const abiertas = falso.sesionesAbiertas(CUENTAS.vendedor.id);
    falso.vencerPase(jarro.get(COOKIES.sesion) ?? "");
    const r = await pedir(RUTAS.salir, { metodo: "POST", jarro });
    assert.equal(r.status, 200);
    assert.equal(falso.sesionesAbiertas(CUENTAS.vendedor.id), abiertas - 1);
  });
});

describe("cuando Supabase pide esperar (429)", () => {
  it("no es un «no» de la persona: responde demasiados_intentos y no borra la sesión", async () => {
    const { jarro } = await entrarConCorreo(CUENTAS.duena.correo);
    falso.pedirEsperar(true);
    try {
      const correo = await pedir(RUTAS.entrarConCorreo, { metodo: "POST", cuerpo: { correo: CUENTAS.vendedor.correo, contrasena: CONTRASENA, captcha: PRUEBA }, ip: "198.51.100.40" });
      assert.deepEqual([correo.status, await json(correo)], [503, { error: "demasiados_intentos" }]);
      for (const [ruta, cuerpo] of [[RUTAS.renovar, undefined], [RUTAS.segundoPaso, { codigo: CODIGO_DE_LA_APP }], [RUTAS.inscribirSegundoPaso, undefined]] as const) {
        const r = await pedir(ruta, { metodo: "POST", cuerpo, jarro, ip: "198.51.100.40" });
        assert.deepEqual([r.status, await json(r)], [503, { error: "demasiados_intentos" }], ruta);
        assert.deepEqual(r.headers.getSetCookie(), [], ruta);
      }
    } finally {
      falso.pedirEsperar(false);
    }
    // Pasado el apuro, la misma sesión sigue sirviendo.
    assert.equal((await pedir(RUTAS.renovar, { metodo: "POST", jarro })).status, 200);
  });
});

describe("los cupos compartidos de intentos", () => {
  it("muchas contraseñas malas para un correo cortan antes de llamar a Supabase, aunque vengan de varias IP", async () => {
    const correo = CUENTAS.vendedor.correo;
    const tope = await topeDe(db, "intentos_fallidos_por_correo");
    await esperarLejosDelBorde(tope.ventanaS);
    for (let i = 0; i < tope.maximo; i += 1) {
      const { r } = await entrarConCorreo(correo, "una frase equivocada a propósito", `203.0.113.${String(i)}`);
      assert.equal(r.status, 401);
    }
    const { r } = await entrarConCorreo(correo, CONTRASENA, "203.0.113.200");
    assert.deepEqual([r.status, await json(r)], [429, { error: "demasiados_intentos" }]);
    // Otro correo, desde otra IP, entra.
    assert.equal((await entrarConCorreo(CUENTAS.duena.correo, CONTRASENA, "203.0.113.201")).r.status, 200);
  });

  it("muchos fallos desde una IP cortan a esa IP, no a las demás", async () => {
    const ip = "192.0.2.7";
    const tope = await topeDe(db, "intentos_fallidos_por_ip");
    await esperarLejosDelBorde(tope.ventanaS);
    for (let i = 0; i < tope.maximo; i += 1) await entrarConCorreo(`nadie.${String(i)}@ejemplo.test`, CONTRASENA, ip);
    assert.equal((await entrarConCorreo(CUENTAS.duena.correo, CONTRASENA, ip)).r.status, 429);
    assert.equal((await entrarConCorreo(CUENTAS.duena.correo, CONTRASENA, "192.0.2.8")).r.status, 200);
  });

  it("muchos códigos malos cortan el segundo paso de esa cuenta, aunque renueve el pase o entre otra vez", async () => {
    const ip = "192.0.2.20";
    const tope = await topeDe(db, "codigos_fallidos_por_cuenta");
    await esperarLejosDelBorde(tope.ventanaS);
    const { jarro } = await entrarConCorreo(CUENTAS.conCodigos.correo, CONTRASENA, ip);
    for (let i = 0; i < tope.maximo; i += 1) {
      assert.equal((await pedir(RUTAS.segundoPaso, { metodo: "POST", cuerpo: { codigo: "000000" }, jarro, ip })).status, 401);
    }
    const r = await pedir(RUTAS.segundoPaso, { metodo: "POST", cuerpo: { codigo: CODIGO_DE_LA_APP }, jarro, ip });
    assert.deepEqual([r.status, await json(r)], [429, { error: "demasiados_intentos" }]);
    // Un pase renovado trae otra firma, pero es de la misma cuenta: no da intentos nuevos.
    const antes = jarro.get(COOKIES.sesion);
    const renovado = await pedir(RUTAS.renovar, { metodo: "POST", jarro, ip });
    assert.equal(renovado.status, 200);
    guardar(jarro, renovado);
    assert.notEqual(jarro.get(COOKIES.sesion), antes);
    const conElRenovado = await pedir(RUTAS.segundoPaso, { metodo: "POST", cuerpo: { codigo: CODIGO_DE_LA_APP }, jarro, ip });
    assert.deepEqual([conElRenovado.status, await json(conElRenovado)], [429, { error: "demasiados_intentos" }]);
    // Ni entrar otra vez, con otra sesión y desde otra IP.
    const otra = await entrarConCorreo(CUENTAS.conCodigos.correo, CONTRASENA, "192.0.2.21");
    assert.equal(otra.r.status, 200);
    const conOtraSesion = await pedir(RUTAS.segundoPaso, { metodo: "POST", cuerpo: { codigo: CODIGO_DE_LA_APP }, jarro: otra.jarro, ip: "192.0.2.21" });
    assert.deepEqual([conOtraSesion.status, await json(conOtraSesion)], [429, { error: "demasiados_intentos" }]);
  });

  it("los permisos de alta tienen su cupo por IP, y un correo con permiso vigente no anota otro", async () => {
    const ip = "192.0.2.30";
    const tope = await topeDe(db, "permisos_de_alta_por_ip");
    await esperarLejosDelBorde(tope.ventanaS);
    const antes = Number((await db.query("select count(*)::int as n from control.alta_permitida")).rows[0]?.["n"]);
    for (let i = 0; i < tope.maximo; i += 1) {
      assert.equal((await pedir(RUTAS.permisoDeAlta, { metodo: "POST", cuerpo: { correo: "mismo.correo@ejemplo.test", captcha: PRUEBA }, ip })).status, 200);
    }
    const r = await pedir(RUTAS.permisoDeAlta, { metodo: "POST", cuerpo: { correo: "otro.correo@ejemplo.test", captcha: PRUEBA }, ip });
    assert.deepEqual([r.status, await json(r)], [429, { error: "demasiados_intentos" }]);
    const despues = Number((await db.query("select count(*)::int as n from control.alta_permitida")).rows[0]?.["n"]);
    assert.equal(despues - antes, 1);
  });

  it("los cupos son de la base: otro manejador, como otra copia de la función, ve lo mismo", async () => {
    const ip = "192.0.2.31";
    const tope = await topeDe(db, "permisos_de_alta_por_ip");
    await esperarLejosDelBorde(tope.ventanaS);
    const otraCopia = crearManejador({ piezas: piezasBase, proveedor: crearProveedorDeSupabase({ direccion: EMISOR, clavePublica: CLAVE_PUBLICA, pedir: falso.pedir }), origen: ORIGEN, captcha: CAPTCHA, puerta: puertaSinWorker });
    for (let i = 0; i < tope.maximo; i += 1) {
      const copia = i % 2 === 0 ? manejador : otraCopia;
      assert.equal((await copia(peticionDesde(ip, RUTAS.permisoDeAlta, { correo: `copia.${String(i)}@ejemplo.test`, captcha: PRUEBA }))).status, 200);
    }
    for (const copia of [manejador, otraCopia]) {
      assert.equal((await copia(peticionDesde(ip, RUTAS.permisoDeAlta, { correo: "una.mas@ejemplo.test", captcha: PRUEBA }))).status, 429);
    }
  });
});

describe("la prueba de que es una persona (Turnstile)", () => {
  it("entrar con contraseña sin la prueba, o con una que Supabase no acepta, no llega a mirar la contraseña ni cuenta un fallo", async () => {
    const ip = "198.51.100.60";
    // La dueña: el vendedor ya gastó su cupo de contraseñas en otra prueba.
    for (const cuerpo of [{ correo: CUENTAS.duena.correo, contrasena: CONTRASENA }, { correo: CUENTAS.duena.correo, contrasena: CONTRASENA, captcha: "otra.prueba" }]) {
      const r = await pedir(RUTAS.entrarConCorreo, { metodo: "POST", cuerpo, ip });
      assert.deepEqual([r.status, await json(r)], [400, { error: "captcha" }]);
    }
    // Lo que se gastó antes de intentar se devolvió: no queda nada contado.
    const { rows } = await db.query("select coalesce(sum(usados), 0)::int as n from control.cupo_usado where clave_huella = sha256(convert_to($1, 'UTF8'))", [ip]);
    assert.equal(rows[0]?.["n"], 0);
    assert.equal((await entrarConCorreo(CUENTAS.duena.correo, CONTRASENA, ip)).r.status, 200);
  });

  it("el permiso de alta revisa su prueba con siteverify, con la IP de la persona, y sin una buena no anota nada", async () => {
    const antes = Number((await db.query("select count(*)::int as n from control.alta_permitida")).rows[0]?.["n"]);
    for (const captcha of [undefined, "", "otra.prueba", "x".repeat(3000)]) {
      const r = await pedir(RUTAS.permisoDeAlta, { metodo: "POST", cuerpo: { correo: "sin.prueba@ejemplo.test", ...(captcha === undefined ? {} : { captcha }) }, ip: "198.51.100.61" });
      assert.deepEqual([r.status, await json(r)], [400, { error: "captcha" }], String(captcha));
    }
    const despues = Number((await db.query("select count(*)::int as n from control.alta_permitida")).rows[0]?.["n"]);
    assert.equal(despues, antes);
    const ultimo = cloudflare.recibidos.at(-1);
    assert.deepEqual(ultimo, { secret: TURNSTILE_DE_PRUEBA.secreto, response: "otra.prueba", remoteip: "198.51.100.61" });
  });

  it("la página pide la llave pública del sitio, nunca la secreta", async () => {
    const r = await pedir(RUTAS.captcha);
    assert.deepEqual([r.status, await json(r)], [200, { llave: TURNSTILE_DE_PRUEBA.llaveDelSitio }]);
  });
});

describe("Google ida y vuelta con PKCE y estado", () => {
  it("la ida lleva el desafío S256 y el estado dentro de la vuelta; la vuelta canjea y deja la sesión", async () => {
    const ida = await pedir(RUTAS.entrarConGoogle);
    const destino = lugar(ida);
    assert.equal(`${destino.origin}${destino.pathname}`, `${EMISOR}/authorize`);
    assert.equal(destino.searchParams.get("provider"), "google");
    assert.equal(destino.searchParams.get("code_challenge_method"), "s256");
    // Google pregunta siempre con qué cuenta seguir, también en «Abra su negocio».
    assert.equal(destino.searchParams.get("prompt"), "select_account");
    assert.equal(lugar(await pedir(RUTAS.abrirCuenta)).searchParams.get("prompt"), "select_account");
    const vuelta = new URL(destino.searchParams.get("redirect_to") ?? "");
    assert.equal(`${vuelta.origin}${vuelta.pathname}`, `${ORIGEN}${RUTAS.vueltaDeGoogle}`);
    assert.ok(vuelta.searchParams.get("state"));
    const { r, jarro } = await idaYVueltaConGoogle(RUTAS.entrarConGoogle, { correo: CUENTAS.conGoogle.correo, nombre: CUENTAS.conGoogle.nombre });
    assert.equal(r.status, 303);
    assert.equal(lugar(r).pathname, PAGINAS.negocios);
    assert.equal(nivelDe(jarro), "aal1");
    assert.equal(jarro.has(COOKIES.google), false);
  });

  it("una vuelta con otro estado, sin la cookie o con un código ya usado no entra", async () => {
    const jarro: Jarro = new Map();
    const ida = await pedir(RUTAS.entrarConGoogle);
    guardar(jarro, ida);
    const vuelta = new URL(await falso.simularGoogle(ida.headers.get("location") ?? "", { correo: CUENTAS.conGoogle.correo, nombre: CUENTAS.conGoogle.nombre }));
    const cambiada = new URL(vuelta);
    cambiada.searchParams.set("state", "otro-estado");
    for (const [camino, conJarro] of [[caminoDe(cambiada), jarro], [caminoDe(vuelta), new Map<string, string>()]] as const) {
      const r = await pedir(camino, { jarro: conJarro });
      assert.equal(caminoDe(lugar(r)), `${PAGINAS.entrar}?error=google`);
    }
    const buena = await pedir(caminoDe(vuelta), { jarro: new Map(jarro) });
    assert.equal(lugar(buena).pathname, PAGINAS.negocios);
    const repetida = await pedir(caminoDe(vuelta), { jarro: new Map(jarro) });
    assert.equal(caminoDe(lugar(repetida)), `${PAGINAS.entrar}?error=google`);
  });

  // Es el camino del fundador: su cuenta ya tenía app y entra con Google.
  it("una cuenta que ya tenía su app queda anotada al volver de Google, antes del código, y la vuelta lleva al segundo paso", async () => {
    const { persona, otro, m } = await cuentaConAppSinAnotar("con.app.google@ejemplo.test", "Con App y Google", { contrasena: null, proveedor: "google" });
    const { r, jarro } = await idaYVueltaCon(m, otro, RUTAS.entrarConGoogle, persona);
    assert.equal(r.status, 303);
    assert.equal(caminoDe(lugar(r)), PAGINAS.segundoPaso);
    assert.equal(nivelDe(jarro), "aal1");
    assert.equal(await anotada(persona.id), true);
  });
});

describe("la barrera de altas: «Abra su negocio» con Google", () => {
  it("con el permiso de su correo, Supabase crea la cuenta, el gancho la deja pasar y Coddvisor la registra", async () => {
    const persona = { correo: "nueva.duena@ejemplo.test", nombre: "Nueva Dueña de Ejemplo" };
    const permiso = await pedir(RUTAS.permisoDeAlta, { metodo: "POST", cuerpo: { correo: persona.correo, captcha: PRUEBA } });
    assert.deepEqual([permiso.status, await json(permiso)], [200, { siguiente: "abrir_cuenta" }]);
    const { r, jarro } = await idaYVueltaConGoogle(RUTAS.abrirCuenta, persona);
    assert.deepEqual(falso.llamadasAlGancho.at(-1)?.respuesta, {});
    // Sin app de códigos sigue directo a las preguntas. Cambia el 28-nov-2026
    // (decisión del fundador, opción A, fase 1): antes iba a inscribir la app.
    assert.equal(caminoDe(lugar(r)), PAGINAS.abrir);
    const nueva = falso.cuentaPorCorreo(persona.correo);
    assert.ok(nueva);
    const { rows } = await db.query("select nombre from control.cuenta where proveedor_cuenta_id = $1", [nueva.id]);
    assert.deepEqual(rows.map((f) => f["nombre"]), [persona.nombre]);
    // Con su sesión ya puede ver qué elegir para su negocio.
    assert.equal((await pedir(RUTAS.opcionesParaAbrir, { jarro })).status, 200);
  });

  it("«Continuar con Google» de alguien sin cuenta no la crea: el gancho la niega y la página dice que esa cuenta no tiene negocio", async () => {
    const persona = { correo: "sin.permiso@ejemplo.test", nombre: "Sin Permiso de Ejemplo" };
    const { r } = await idaYVueltaConGoogle(RUTAS.entrarConGoogle, persona);
    assert.deepEqual(falso.llamadasAlGancho.at(-1)?.respuesta, { error: { http_code: 403, message: "alta_no_permitida" } });
    assert.equal(caminoDe(lugar(r)), `${PAGINAS.entrar}?error=sin-cuenta`);
    assert.equal(falso.cuentaPorCorreo(persona.correo), undefined);
  });

  it("«Abra su negocio» sin anotar antes el permiso, o con el permiso de otro correo, tampoco", async () => {
    await pedir(RUTAS.permisoDeAlta, { metodo: "POST", cuerpo: { correo: "otra.persona@ejemplo.test", captcha: PRUEBA } });
    const persona = { correo: "intruso@ejemplo.test", nombre: "Intruso de Ejemplo" };
    const { r } = await idaYVueltaConGoogle(RUTAS.abrirCuenta, persona);
    assert.equal(caminoDe(lugar(r)), `${PAGINAS.abrirConGoogle}?error=correo`);
    assert.equal(falso.cuentaPorCorreo(persona.correo), undefined);
    const { rows } = await db.query("select 1 from control.cuenta where lower(correo) = $1", [persona.correo]);
    assert.equal(rows.length, 0);
  });

  // Cambia en la revisión del 28-nov-2026: antes usaba a la dueña, que ya quedaba
  // anotada en la primera prueba del archivo, así que mirar la anotación no
  // probaba nada. Ahora es una cuenta con app que nadie anotó antes.
  it("«Abra su negocio» con una cuenta que ya existe y tiene su app de códigos la anota al volver y pide antes el código, como antes", async () => {
    const { persona, otro, m } = await cuentaConAppSinAnotar("con.app.abre@ejemplo.test", "Con App que Abre");
    assert.equal((await m(peticionDesde("192.0.2.40", RUTAS.permisoDeAlta, { correo: persona.correo, captcha: PRUEBA }))).status, 200);
    const { r, jarro } = await idaYVueltaCon(m, otro, RUTAS.abrirCuenta, persona);
    assert.equal(otro.llamadasAlGancho.length, 0);
    assert.equal(lugar(r).pathname, PAGINAS.segundoPaso);
    assert.equal(nivelDe(jarro), "aal1");
    assert.equal(await anotada(persona.id), true);
  });

  // La excepción de la decisión 10 para la primera cuenta, la del fundador
  // (arquitectura/propuestas/identidad-y-membresia.md, nota del 28-nov-2026, y
  // sistema/supabase/LEEME.md, «La primera cuenta, la del fundador»).
  it("la primera cuenta, creada en el panel sin confirmar: «Abra su negocio» le une Google sin el gancho, Coddvisor la registra y abre su negocio", async () => {
    // Como la crea el panel de Supabase («Add user» sin «Auto Confirm User»): con
    // una contraseña que nadie usa, sin confirmar y fuera de Coddvisor.
    const delPanel = cuenta("fundador@ejemplo.test", "fundador@ejemplo.test", { confirmada: false, contrasena: "una contraseña larga que nadie sabe" });
    const otro = await crearSupabaseFalsoCon([delPanel]);
    const m = crearManejador({ piezas: piezasDe(otro), proveedor: crearProveedorDeSupabase({ direccion: EMISOR, clavePublica: CLAVE_PUBLICA, pedir: otro.pedir }), origen: ORIGEN, captcha: CAPTCHA, puerta: puertaSinWorker });
    const ir = async (ruta: string, jarro: Jarro): Promise<Response> => {
      const r = await m(new Request(new URL(ruta, ORIGEN), { headers: jarro.size > 0 ? { cookie: [...jarro].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ") } : {} }));
      guardar(jarro, r);
      return r;
    };
    const persona = { correo: delPanel.correo, nombre: "Fundador de Ejemplo" };

    // «Abra su negocio»: el permiso de su correo y la ida a Google con esa misma cuenta.
    assert.equal((await m(peticionDesde("192.0.2.77", RUTAS.permisoDeAlta, { correo: persona.correo, captcha: PRUEBA }))).status, 200);
    const jarro: Jarro = new Map();
    const ida = await ir(RUTAS.abrirCuenta, jarro);
    assert.equal(ida.status, 303);
    const r = await ir(caminoDe(new URL(await otro.simularGoogle(ida.headers.get("location") ?? "", persona))), jarro);

    // Google se unió a la cuenta del panel: no nació otra, el gancho no corrió y
    // Supabase la confirmó, sin la contraseña.
    assert.equal(otro.llamadasAlGancho.length, 0);
    const unida = otro.cuentaPorCorreo(persona.correo);
    assert.deepEqual([unida?.id, unida?.confirmada, unida?.proveedor, unida?.contrasena], [delPanel.id, true, "google", null]);
    // Coddvisor la registra con el nombre que da Google y la lleva a las preguntas
    // (cambia el 28-nov-2026: antes la llevaba a inscribir su app de códigos).
    assert.equal(caminoDe(lugar(r)), PAGINAS.abrir);
    const { rows } = await db.query("select nombre from control.cuenta where proveedor_cuenta_id = $1", [delPanel.id]);
    assert.deepEqual(rows.map((f) => f["nombre"]), [persona.nombre]);

    // Elige inscribir su app antes de abrir («Proteja su negocio»): queda anotada
    // y con los dos pasos, y abre su negocio. Es el dueño.
    const { factor } = (await json(await m(peticion(RUTAS.inscribirSegundoPaso, undefined, jarro)))) as { factor: string };
    const listo = await m(peticion(RUTAS.confirmarInscripcion, { factor, codigo: CODIGO_DE_LA_APP }, jarro));
    assert.equal(listo.status, 200);
    guardar(jarro, listo);
    assert.equal(nivelDe(jarro), "aal2");
    assert.equal(await anotada(delPanel.id), true);
    const abierto = await m(peticion(RUTAS.abrir, {
      operacion: uuid7(), pais: "PE", ruc: "20600000005", regimen: "mype_tributario", rubro: "ferreteria", local: "Ferretería de Ejemplo", localidad: "Lima",
    }, jarro));
    assert.equal(abierto.status, 200, JSON.stringify(await json(abierto.clone())));
    const { negocios } = (await json(await ir(RUTAS.negocios, jarro))) as { negocios: unknown[] };
    assert.equal(negocios.length, 1);
  });

  it("si con esa cuenta toca primero «Continuar con Google», Supabase la une igual pero Coddvisor no la registra; después «Abra su negocio» sí", async () => {
    const delPanel = cuenta("fundador.apurado@ejemplo.test", "fundador.apurado@ejemplo.test", { confirmada: false, contrasena: "otra contraseña larga que nadie sabe" });
    const otro = await crearSupabaseFalsoCon([delPanel]);
    const m = crearManejador({ piezas: piezasDe(otro), proveedor: crearProveedorDeSupabase({ direccion: EMISOR, clavePublica: CLAVE_PUBLICA, pedir: otro.pedir }), origen: ORIGEN, captcha: CAPTCHA, puerta: puertaSinWorker });
    const ir = async (ruta: string, jarro: Jarro): Promise<Response> => {
      const r = await m(new Request(new URL(ruta, ORIGEN), { headers: jarro.size > 0 ? { cookie: [...jarro].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ") } : {} }));
      guardar(jarro, r);
      return r;
    };
    const persona = { correo: delPanel.correo, nombre: "Fundador Apurado de Ejemplo" };
    const idaYVuelta = async (ruta: string, jarro: Jarro): Promise<Response> => {
      const ida = await ir(ruta, jarro);
      return await ir(caminoDe(new URL(await otro.simularGoogle(ida.headers.get("location") ?? "", persona))), jarro);
    };

    // «Continuar con Google»: entra a la lista de negocios, pero la cuenta no está en Coddvisor.
    const conGoogle: Jarro = new Map();
    assert.equal(lugar(await idaYVuelta(RUTAS.entrarConGoogle, conGoogle)).pathname, PAGINAS.negocios);
    assert.equal((await ir(RUTAS.negocios, conGoogle)).status, 401);
    assert.equal((await db.query("select 1 from control.cuenta where proveedor_cuenta_id = $1", [delPanel.id])).rows.length, 0);

    // Después, «Abra su negocio» con el mismo correo la registra y la lleva a las preguntas.
    assert.equal((await m(peticionDesde("192.0.2.78", RUTAS.permisoDeAlta, { correo: persona.correo, captcha: PRUEBA }))).status, 200);
    const r = await idaYVuelta(RUTAS.abrirCuenta, new Map());
    assert.equal(caminoDe(lugar(r)), PAGINAS.abrir);
    assert.equal((await db.query("select 1 from control.cuenta where proveedor_cuenta_id = $1", [delPanel.id])).rows.length, 1);
    assert.equal(otro.llamadasAlGancho.length, 0);
  });

  it("un permiso pide un correo, y solo desde el panel", async () => {
    for (const malo of [{}, { correo: "" }, { correo: "no es un correo" }, { correo: 7 }, { correo: `${"x".repeat(260)}@ejemplo.test` }]) {
      const r = await pedir(RUTAS.permisoDeAlta, { metodo: "POST", cuerpo: malo });
      assert.deepEqual([r.status, await json(r)], [400, { error: "pedido_invalido" }], JSON.stringify(malo));
    }
    const ajeno = await manejador(new Request(new URL(RUTAS.permisoDeAlta, ORIGEN), {
      method: "POST", headers: { origin: "https://otro.ejemplo.test", "content-type": "application/json" }, body: JSON.stringify({ correo: "x@ejemplo.test" }),
    }));
    assert.equal(ajeno.status, 403);
  });
});

describe("cuando Supabase Auth falla", () => {
  const proveedorQue = (pedir: () => Promise<Response>) => crearProveedorDeSupabase({ direccion: EMISOR, clavePublica: CLAVE_PUBLICA, pedir });
  const canjear = (pedir: () => Promise<Response>) => async () => await proveedorQue(pedir).canjearGoogle("un-codigo", "un-verificador");
  it("el error dice que fue Supabase Auth y qué pasó: el registro escribe el código, no el mensaje", async () => {
    await assert.rejects(canjear(async () => new Response("caído", { status: 503 })), conCodigo("supabase_auth_503"));
    await assert.rejects(canjear(async () => Response.json({})), conCodigo("supabase_auth_sin_forma"));
    const sinRed = new TypeError("fetch failed");
    await assert.rejects(canjear(async () => await Promise.reject(sinRed)), conCodigo("supabase_auth_sin_respuesta", sinRed));
    const larga = "x".repeat(LIMITES_DEL_SERVICIO.largoMaximoDeLaRespuestaDelProveedor + 1);
    await assert.rejects(canjear(async () => new Response(larga)), conCodigo("supabase_auth_sin_respuesta", "respuesta_demasiado_larga"));
  });
});
