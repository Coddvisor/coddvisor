// La configuración del entorno: el servicio no arranca si falta algo, y nunca
// repite un secreto en sus mensajes.

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { describe, it } from "node:test";
import { LIMITES_DE_IDENTIDAD } from "#modulos/identidad";
import { exigirLaBase, leerConfiguracion, leerLaBase, LIMITES_DEL_SERVICIO, VARIABLES, type Entorno } from "../configuracion.ts";

/** Un JWT con este cuerpo y una firma cualquiera: la configuración solo lee su forma. */
const jwtDePrueba = (cuerpo: Readonly<Record<string, unknown>>): string =>
  [{ alg: "HS256", typ: "JWT" }, cuerpo].map((p) => Buffer.from(JSON.stringify(p)).toString("base64url")).join(".") + ".firma-de-prueba";

const secreto = randomBytes(32).toString("base64");
const secretoDelWorker = randomBytes(32).toString("base64url");
const bueno: Entorno = {
  [VARIABLES.origenDelPanel]: "https://app.ejemplo.test",
  [VARIABLES.emisorDelPase]: "https://proyecto-de-prueba.supabase.test/auth/v1",
  [VARIABLES.audienciaDelPase]: "authenticated",
  [VARIABLES.llavesDelPase]: "https://proyecto-de-prueba.supabase.test/auth/v1/.well-known/jwks.json",
  [VARIABLES.numeroDeLaLlaveDelPortero]: "3",
  [VARIABLES.secretoDeLaLlaveDelPortero]: secreto,
  [VARIABLES.direccionDeLasCuentas]: "https://proyecto-de-prueba.supabase.test/auth/v1",
  [VARIABLES.clavePublicaDeLasCuentas]: "sb_publishable_clave-de-prueba-0123456789",
  // Con la forma de las llaves de Turnstile, sin ser las de prueba (que el servicio no acepta).
  [VARIABLES.llaveDelSitioDelCaptcha]: "0x4AAAAAAAsitio-de-ejemplo",
  [VARIABLES.secretoDelCaptcha]: "0x4AAAAAAAsecreto-de-ejemplo-0123456789",
  [VARIABLES.secretoDelWorker]: secretoDelWorker,
};

describe("la configuración del servicio", () => {
  it("lee un entorno completo", () => {
    const r = leerConfiguracion(bueno);
    assert.ok(r.ok);
    assert.equal(r.value.pase.audiencia, "authenticated");
    assert.equal(r.value.llaveDelPortero.numero, 3);
    assert.equal(r.value.origen, "https://app.ejemplo.test");
    assert.deepEqual(Buffer.from(r.value.llaveDelPortero.secreto), Buffer.from(secreto, "base64"));
    assert.deepEqual(r.value.cuentas, { direccion: "https://proyecto-de-prueba.supabase.test/auth/v1", clavePublica: "sb_publishable_clave-de-prueba-0123456789" });
    assert.equal(r.value.worker.secreto, secretoDelWorker);
    assert.deepEqual(r.value.captcha, { llaveDelSitio: "0x4AAAAAAAsitio-de-ejemplo", secreto: "0x4AAAAAAAsecreto-de-ejemplo-0123456789" });
  });
  it("no arranca con las llaves de prueba de Turnstile, que dejan pasar o niegan a todos, ni con la del sitio como secreta, ni con las dos cruzadas", () => {
    for (const cambio of [
      { [VARIABLES.llaveDelSitioDelCaptcha]: "1x00000000000000000000AA" },
      { [VARIABLES.llaveDelSitioDelCaptcha]: "3x00000000000000000000FF" },
      { [VARIABLES.secretoDelCaptcha]: "1x0000000000000000000000000000000AA" },
      { [VARIABLES.secretoDelCaptcha]: "2x0000000000000000000000000000000AA" },
      { [VARIABLES.secretoDelCaptcha]: "0x4AAAAAAAsitio-de-ejemplo" },
      { [VARIABLES.secretoDelCaptcha]: "una llave con espacios" },
      // Cruzadas: la secreta en la variable de la llave del sitio, que el servicio da a cualquiera.
      { [VARIABLES.llaveDelSitioDelCaptcha]: "0x4AAAAAAAsecreto-de-ejemplo-0123456789", [VARIABLES.secretoDelCaptcha]: "0x4AAAAAAAsitio-de-ejemplo" },
    ]) {
      const r = leerConfiguracion({ ...bueno, ...cambio });
      assert.equal(r.ok, false, JSON.stringify(cambio));
      // El valor nunca se repite en el mensaje.
      if (!r.ok) for (const valor of Object.values(cambio)) assert.ok(!r.error.join(" ").includes(valor));
    }
  });
  it("dice cada variable que falta", () => {
    const r = leerConfiguracion({});
    assert.ok(!r.ok);
    // Las de la base las revisa leerLaBase, aparte: quien arranca con la base en memoria no las tiene.
    const deLaBase: readonly string[] = [VARIABLES.direccionDeLaBase, VARIABLES.certificadoDeLaBase];
    for (const nombre of Object.values(VARIABLES).filter((n) => !deLaBase.includes(n)))assert.ok(r.error.some((f) => f.includes(nombre)), nombre);
  });
  it("rechaza direcciones sin https, con usuario, o llaves de otro origen", () => {
    for (const cambio of [
      { [VARIABLES.emisorDelPase]: "http://proyecto-de-prueba.supabase.test/auth/v1" },
      { [VARIABLES.origenDelPanel]: "http://app.ejemplo.test" },
      { [VARIABLES.origenDelPanel]: "https://app.ejemplo.test/" },
      { [VARIABLES.origenDelPanel]: "https://app.ejemplo.test/panel" },
      { [VARIABLES.llavesDelPase]: "https://usuario:clave@proyecto-de-prueba.supabase.test/jwks" },
      { [VARIABLES.llavesDelPase]: "https://otro.test/.well-known/jwks.json" },
      { [VARIABLES.numeroDeLaLlaveDelPortero]: "-1" },
      { [VARIABLES.numeroDeLaLlaveDelPortero]: "1.5" },
      { [VARIABLES.secretoDeLaLlaveDelPortero]: randomBytes(16).toString("base64") },
      { [VARIABLES.secretoDeLaLlaveDelPortero]: "no es base64!" },
      { [VARIABLES.direccionDeLasCuentas]: "http://proyecto-de-prueba.supabase.test/auth/v1" },
      { [VARIABLES.direccionDeLasCuentas]: "https://otro.test/auth/v1" },
      { [VARIABLES.direccionDeLasCuentas]: "https://proyecto-de-prueba.supabase.test/auth/v1/" },
      { [VARIABLES.direccionDeLasCuentas]: "https://proyecto-de-prueba.supabase.test/auth/v1?x=1" },
      { [VARIABLES.clavePublicaDeLasCuentas]: "una clave con espacios que no sirve" },
      // La llave de servicio no entra al servicio que atiende pedidos (decisión 10).
      { [VARIABLES.clavePublicaDeLasCuentas]: "sb_secret_esto-no-va-nunca-aqui-0123" },
      // La llave antigua «service_role» es un JWT: se reconoce por su rol.
      { [VARIABLES.clavePublicaDeLasCuentas]: jwtDePrueba({ iss: "supabase", role: "service_role" }) },
      // El secreto del Worker: largo como para no adivinarlo, sin espacios, sin letras invisibles.
      { [VARIABLES.secretoDelWorker]: "corto-0123456789" },
      { [VARIABLES.secretoDelWorker]: `${"a".repeat(20)} ${"b".repeat(20)}` },
      { [VARIABLES.secretoDelWorker]: `${"a".repeat(40)}\u0000` },
      { [VARIABLES.secretoDelWorker]: "ñ".repeat(40) },
      { [VARIABLES.secretoDelWorker]: "a".repeat(1025) },
      // Lo que un archivo --env-file cambiaría en el camino: el Worker y Supabase tendrían otro valor.
      ...["$", '"', "'", "\\", "`", "#", "!", "%"].map((letra) => ({ [VARIABLES.secretoDelWorker]: `${"a".repeat(40)}${letra}` })),
    ]) {
      assert.equal(leerConfiguracion({ ...bueno, ...cambio }).ok, false, JSON.stringify(cambio));
    }
  });
  it("acepta el secreto del Worker en base64, base64url o hex", () => {
    for (const forma of ["base64", "base64url", "hex"] as const) {
      assert.equal(leerConfiguracion({ ...bueno, [VARIABLES.secretoDelWorker]: randomBytes(32).toString(forma) }).ok, true, forma);
    }
  });
  it("acepta la clave «anon» antigua, que también es un JWT", () => {
    assert.equal(leerConfiguracion({ ...bueno, [VARIABLES.clavePublicaDeLasCuentas]: jwtDePrueba({ iss: "supabase", role: "anon" }) }).ok, true);
  });
  it("no repite el secreto en ningún mensaje", () => {
    const corto = randomBytes(16).toString("base64");
    const r = leerConfiguracion({ ...bueno, [VARIABLES.secretoDeLaLlaveDelPortero]: corto });
    assert.ok(!r.ok);
    assert.ok(!r.error.join(" ").includes(corto));
    const delWorker = `${"x".repeat(20)} secreto-que-no-sirve`;
    const w = leerConfiguracion({ ...bueno, [VARIABLES.secretoDelWorker]: delWorker });
    assert.ok(!w.ok);
    assert.ok(!w.error.join(" ").includes(delWorker));
  });
  it("la página del servicio cabe en el tope de la puerta", () => {
    assert.ok(LIMITES_DEL_SERVICIO.negociosPorPagina <= LIMITES_DE_IDENTIDAD.maximoDeNegociosPorPagina);
  });
});

describe("la dirección de la base", () => {
  const clave = randomBytes(18).toString("base64url");
  const con = (direccion: string): Entorno => ({ [VARIABLES.direccionDeLaBase]: direccion });
  const supavisor = `postgresql://coddvisor_entrada.proyectoref:${clave}@aws-0-sa-east-1.pooler.supabase.com:6543/postgres?sslmode=verify-full`;

  it("lee la del repartidor de Supabase, con el rol de entrada y su proyecto", () => {
    assert.deepEqual(leerLaBase(con(supavisor)), {
      ok: true,
      value: { servidor: "aws-0-sa-east-1.pooler.supabase.com", puerto: 6543, base: "postgres", usuario: "coddvisor_entrada.proyectoref", contrasena: clave, cifrado: "verify-full", certificadoRaiz: null },
    });
    const directa = leerLaBase(con(`postgres://coddvisor_entrada:${encodeURIComponent("a@b:c/d")}@db.ejemplo.test/postgres?sslmode=require`));
    assert.ok(directa.ok);
    assert.deepEqual([directa.value.usuario, directa.value.contrasena, directa.value.puerto, directa.value.cifrado], ["coddvisor_entrada", "a@b:c/d", 5432, "require"]);
  });

  it("sin la variable, el servicio no arranca y dice cuál falta", () => {
    assert.throws(() => exigirLaBase({}), new RegExp(VARIABLES.direccionDeLaBase));
  });

  it("no entra con postgres ni con otro rol, ni con la SUPABASE_DB_URL de Supabase", () => {
    for (const usuario of ["postgres", "postgres.proyectoref", "coddvisor_app", "coddvisor_entradax", "service_role", ""]) {
      const r = leerLaBase(con(`postgresql://${usuario}:${clave}@db.ejemplo.test:5432/postgres?sslmode=require`));
      assert.ok(!r.ok, usuario);
      assert.match(r.error.join(" "), /coddvisor_entrada/);
    }
  });

  it("pide la contraseña, la base, el cifrado, y no acepta otras opciones que llegarían a la sesión", () => {
    const malas = [
      "https://coddvisor_entrada:x@db.ejemplo.test/postgres?sslmode=require",
      "postgres://coddvisor_entrada@db.ejemplo.test/postgres?sslmode=require",
      "postgres://coddvisor_entrada:x@db.ejemplo.test/?sslmode=require",
      "postgres://coddvisor_entrada:x@db.ejemplo.test/postgres",
      "postgres://coddvisor_entrada:x@db.ejemplo.test/postgres?sslmode=prefer",
      "postgres://coddvisor_entrada:x@db.ejemplo.test/postgres?sslmode=disable",
      "postgres://coddvisor_entrada:x@db.ejemplo.test/postgres?sslmode=require&options=-c%20search_path%3Dpublic",
      "postgres://coddvisor_entrada:x@db.ejemplo.test/postgres?sslmode=require&sslmode=disable",
      "postgres://coddvisor_entrada:x@db.ejemplo.test:99999/postgres?sslmode=require",
      "postgres://coddvisor_entrada:%E0%A4%A@db.ejemplo.test/postgres?sslmode=require",
      "no es una dirección",
    ];
    for (const d of malas) assert.ok(!leerLaBase(con(d)).ok, d);
  });

  it("sin cifrar solo dentro de esta misma computadora", () => {
    assert.ok(leerLaBase(con("postgres://coddvisor_entrada:x@127.0.0.1:5432/postgres?sslmode=disable")).ok);
    assert.ok(leerLaBase(con("postgres://coddvisor_entrada:x@localhost/postgres?sslmode=disable")).ok);
  });

  it("acepta el certificado raíz de la base en PEM, con saltos de verdad o escritos, y solo con verify-full", () => {
    const cuerpo = randomBytes(48).toString("base64");
    const pem = `-----BEGIN CERTIFICATE-----\n${cuerpo}\n-----END CERTIFICATE-----`;
    for (const escrito of [pem, pem.replaceAll("\n", "\\n"), `${pem}\r\n`]) {
      const r = leerLaBase({ ...con(supavisor), [VARIABLES.certificadoDeLaBase]: escrito });
      assert.ok(r.ok, escrito);
      assert.equal(r.value.certificadoRaiz, `${pem}\n`);
    }
    const conRequire = leerLaBase({ ...con(supavisor.replace("verify-full", "require")), [VARIABLES.certificadoDeLaBase]: pem });
    assert.ok(!conRequire.ok);
    assert.match(conRequire.error.join(" "), /verify-full/);
    for (const malo of ["no es un certificado", `-----BEGIN PRIVATE KEY-----\n${cuerpo}\n-----END PRIVATE KEY-----`, `${pem}\notra cosa`]) {
      const r = leerLaBase({ ...con(supavisor), [VARIABLES.certificadoDeLaBase]: malo });
      assert.ok(!r.ok, malo);
      assert.match(r.error.join(" "), new RegExp(VARIABLES.certificadoDeLaBase));
    }
  });

  it("no repite la contraseña en ningún mensaje", () => {
    for (const d of [supavisor.replace("coddvisor_entrada.proyectoref", "postgres"), supavisor.replace("sslmode=verify-full", "sslmode=nada"), supavisor.replace("/postgres?", "/?")]) {
      const r = leerLaBase(con(d));
      assert.ok(!r.ok);
      assert.ok(!r.error.join(" ").includes(clave), d);
    }
  });
});

describe("lo de la comunidad", () => {
  const ORIGENES = { origen: "https://comunidad.ejemplo.test", sitio: "https://www.ejemplo.test" };

  it("es opcional: sin el país no hay comunidad; con él, dos mayúsculas, y nunca se repite un valor mal escrito", async () => {
    const { leerLaComunidad, VARIABLES_DE_LA_COMUNIDAD: V } = await import("../configuracion.ts");
    const conOrigenes = { [V.origen]: ORIGENES.origen, [V.sitio]: ORIGENES.sitio };
    assert.deepEqual(leerLaComunidad({}), { ok: true, value: null });
    assert.deepEqual(leerLaComunidad({ ...conOrigenes, [V.pais]: " PE " }), { ok: true, value: { pais: "PE", ...ORIGENES, copia: null } });
    for (const malo of ["pe", "PER", "P", "P3"]) {
      const r = leerLaComunidad({ ...conOrigenes, [V.pais]: malo });
      assert.equal(r.ok, false, malo);
      if (!r.ok) assert.ok(!r.error.join(" ").includes(` ${malo} `));
    }
  });

  it("los orígenes se guardan como los escribe el navegador, y el de la comunidad no puede ser el del sitio ni el del panel", async () => {
    const { leerLaComunidad, VARIABLES, VARIABLES_DE_LA_COMUNIDAD: V } = await import("../configuracion.ts");
    const r = leerLaComunidad({ [V.pais]: "PE", [V.origen]: "https://Comunidad.Ejemplo.test", [V.sitio]: "https://WWW.ejemplo.test" });
    assert.deepEqual(r, { ok: true, value: { pais: "PE", ...ORIGENES, copia: null } });
    for (const igual of [ORIGENES.sitio, "https://app.ejemplo.test"]) {
      const s = leerLaComunidad({ [V.pais]: "PE", [V.origen]: igual, [V.sitio]: ORIGENES.sitio, [VARIABLES.origenDelPanel]: "https://app.ejemplo.test" });
      assert.equal(s.ok, false, igual);
    }
    // El mensaje de cada variable da su propio ejemplo.
    const t = leerLaComunidad({ [V.pais]: "PE", [V.origen]: ORIGENES.origen, [V.sitio]: "www.ejemplo.test" });
    assert.ok(!t.ok && t.error.some((e) => e.startsWith(V.sitio) && e.includes("https://www.ejemplo.test")));
  });

  it("con el país pide los dos orígenes: solo https, sin ruta, sin barra final y sin usuario", async () => {
    const { leerLaComunidad, VARIABLES_DE_LA_COMUNIDAD: V } = await import("../configuracion.ts");
    const r = leerLaComunidad({ [V.pais]: "PE" });
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.error.length, 2);
    for (const malo of ["http://comunidad.otra.test", "https://comunidad.otra.test/", "https://comunidad.otra.test/hilo", "https://yo:clave@comunidad.otra.test", "comunidad.otra.test", "https://comunidad.otra.test."]) {
      const s = leerLaComunidad({ [V.pais]: "PE", [V.origen]: malo, [V.sitio]: ORIGENES.sitio });
      assert.equal(s.ok, false, malo);
      if (!s.ok) assert.ok(s.error.every((e) => !e.includes(malo)), malo);
    }
  });

  it("la base del sitio, para la copia de las guías: las dos variables o ninguna, y nunca la llave de servicio", async () => {
    const { leerLaComunidad, VARIABLES_DE_LA_COMUNIDAD: V } = await import("../configuracion.ts");
    const base = { [V.pais]: "PE", [V.origen]: ORIGENES.origen, [V.sitio]: ORIGENES.sitio };
    const clave = "sb_publishable_0123456789abcdefghij";
    assert.deepEqual(leerLaComunidad({ ...base, [V.baseDelSitio]: "https://proyecto.supabase.co", [V.clavePublicaDelSitio]: ` ${clave} ` }),
      { ok: true, value: { pais: "PE", ...ORIGENES, copia: { direccion: "https://proyecto.supabase.co", clavePublica: clave } } });
    // Una sola es un error de quien configura: se dice cuál falta.
    const sinClave = leerLaComunidad({ ...base, [V.baseDelSitio]: "https://proyecto.supabase.co" });
    assert.ok(!sinClave.ok && sinClave.error.some((e) => e.startsWith(V.clavePublicaDelSitio)));
    const sinDireccion = leerLaComunidad({ ...base, [V.clavePublicaDelSitio]: clave });
    assert.ok(!sinDireccion.ok && sinDireccion.error.some((e) => e.startsWith(V.baseDelSitio)));
    // Las llaves antiguas de Supabase son un JWT: la «anon» y la «service_role» tienen la misma forma.
    const jwt = (rol: string): string => ["eyJhbGciOiJIUzI1NiJ9", btoa(JSON.stringify({ role: rol, iss: "supabase" })).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"), "firma-de-prueba-0123"].join(".");
    const conAnon = leerLaComunidad({ ...base, [V.baseDelSitio]: "https://proyecto.supabase.co", [V.clavePublicaDelSitio]: jwt("anon") });
    assert.ok(conAnon.ok && conAnon.value?.copia?.clavePublica === jwt("anon"), "la anon antigua sirve");
    for (const deServicio of ["sb_secret_0123456789abcdefghij", jwt("service_role")]) {
      const r = leerLaComunidad({ ...base, [V.baseDelSitio]: "https://proyecto.supabase.co", [V.clavePublicaDelSitio]: deServicio });
      assert.ok(!r.ok && r.error.some((e) => e.includes("servicio")) && r.error.every((e) => !e.includes(deServicio)));
    }
    const conRuta = leerLaComunidad({ ...base, [V.baseDelSitio]: "https://proyecto.supabase.co/rest/v1", [V.clavePublicaDelSitio]: clave });
    assert.equal(conRuta.ok, false);
  });
});
