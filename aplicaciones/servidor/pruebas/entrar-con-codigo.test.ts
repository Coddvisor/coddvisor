// RF-TAL-55 (R47, T18 a T23): entrar con el correo y un código, por las rutas del
// servidor. La base tiene sus propias pruebas (paquetes/base/pruebas/codigo-de-entrada),
// y las carreras, las suyas (carreras/codigos-a-la-vez).
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { texto } from "@coddvisor/textos";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { COOKIE, Navegador, perfil, permitirAlta } from "./apoyo.ts";
import {
  COOKIE_DEL_CODIGO,
  type ConCorreo,
  correoNuevo,
  dice,
  Persona,
  servidorConCorreo,
} from "./entrar-con-codigo-apoyo.ts";
import { anotarApp } from "./integrantes-apoyo.ts";

let s: ConCorreo;
beforeAll(async () => {
  s = await servidorConCorreo();
});
afterAll(() => s.pg.close());
beforeEach(() => s.correo.fallaCon(null));

const E = "identidad.codigo.errores";
const persona = () => new Persona(s.app);
const invitar = (correo: string) => permitirAlta((q, p) => s.una(q, p), correo);
const cuantos = async (de: string, donde = "true", params: unknown[] = []) =>
  (await s.una<{ n: number }>(`select count(*)::int as n from ${de} where ${donde}`, params)).n;
/** Hace como si los códigos de ese correo se hubieran pedido hace tanto. */
async function pasaron(correo: string, cuanto: string) {
  await s.una("alter table control.codigo_de_entrada disable trigger solo_avanza");
  await s.una(
    `update control.codigo_de_entrada set pedido_en = pedido_en - interval '${cuanto}',
       vence_en = vence_en - interval '${cuanto}', acertado_en = acertado_en - interval '${cuanto}',
       acertado_vence_en = acertado_vence_en - interval '${cuanto}'
     where huella_del_correo = identidad.huella_del_correo($1)`,
    [correo],
  );
  await s.una("alter table control.codigo_de_entrada enable always trigger solo_avanza");
}

describe("RF-TAL-55: pedir un código", () => {
  it("RF-TAL-55: sale un correo con el código, y dice cuánto vale y cuánto esperar", async () => {
    const correo = correoNuevo();
    const rosa = persona();
    const r = await rosa.pedirCodigo(`  ${correo.toUpperCase()} `);
    expect(r.status).toBe(202);
    expect(await r.json()).toEqual({ minutos: 10, cifras: 6, segundos: 60 });
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(s.correo.enviados.filter((c) => c.para === correo)).toHaveLength(1);
    expect(s.codigoDe(correo)).toMatch(/^\d{6}$/);
    const cookie = rosa.ultimasCookies.find((c) => c.startsWith(`${COOKIE_DEL_CODIGO}=`)) ?? "";
    const [, ...atributos] = cookie.split(";").map((a) => a.trim().toLowerCase());
    expect(new Set(atributos)).toEqual(
      new Set(["max-age=1800", "path=/", "httponly", "secure", "samesite=lax"]),
    );
    expect(cookie).not.toContain("rosa");
    expect(
      await s.una("select envio from control.codigo_de_entrada order by creado_en desc limit 1"),
    ).toEqual({ envio: "salio" });
  });

  it("RF-TAL-55, EX-04: un correo incompleto lo dice, y no sale nada", async () => {
    const antes = s.correo.enviados.length;
    for (const mal of [
      "",
      "rosa",
      "rosa@",
      "rosa@gmail",
      "a b@x.com",
      "a@x.com,b@x.com",
      "<a@x.com>",
    ])
      expect(await dice(await persona().pedirCodigo(mal)), mal).toEqual({
        estado: 400,
        clave: `${E}.correo_incompleto`,
      });
    expect(texto(`${E}.correo_incompleto`)).toContain("nombre@gmail.com");
    // Letras que se parecen a otras no llevan a la cuenta de otra persona.
    expect((await persona().pedirCodigo("rosa@\u212Aola.com")).status).toBe(400);
    expect(s.correo.enviados).toHaveLength(antes);
  });

  it("RF-TAL-55: un cuerpo que no es lo que se espera es 400, nunca un error nuestro", async () => {
    for (const ruta of ["pedir", "comprobar", "nombre"])
      for (const cuerpo of ["{}", "[]", "null", '{"opId":"x"}', '{"opId":1,"correo":{}}', "{mal"]) {
        const r = await persona().pedir(`/api/auth/codigo/${ruta}`, {
          method: "POST",
          body: cuerpo,
        });
        expect(r.status, `${ruta}: ${cuerpo}`).toBe(400);
      }
  });

  it("RF-TAL-55: dos toques son un solo correo, a la vez y uno después de otro", async () => {
    const correo = correoNuevo();
    const rosa = persona();
    const op = crypto.randomUUID();
    const dos = await Promise.all([rosa.pedirCodigo(correo, op), rosa.pedirCodigo(correo, op)]);
    expect(dos.map((r) => r.status)).toEqual([202, 202]);
    expect((await rosa.pedirCodigo(correo, op)).status).toBe(202);
    expect(s.correo.enviados.filter((c) => c.para === correo)).toHaveLength(1);
    // La misma operación con otro correo no es un reintento.
    expect((await rosa.pedirCodigo(correoNuevo(), op)).status).toBe(409);
  });

  it("RF-TAL-55: pedir otro antes del minuto dice cuánto falta; después, el anterior deja de valer", async () => {
    const correo = correoNuevo();
    await invitar(correo);
    const rosa = persona();
    await rosa.pedirCodigo(correo);
    const primero = s.codigoDe(correo);
    const pronto = await dice(await rosa.pedirCodigo(correo));
    expect(pronto).toMatchObject({ estado: 429, clave: `${E}.espera` });
    expect(Number(pronto.detalle?.[0])).toBeGreaterThan(50);
    await pasaron(correo, "61 seconds");
    expect((await rosa.pedirCodigo(correo)).status).toBe(202);
    expect(s.codigoDe(correo)).not.toBe(primero);
    expect((await dice(await rosa.comprobar(primero))).clave).toBe(`${E}.no_coincide`);
    expect((await rosa.comprobar(s.codigoDe(correo))).status).toBe(200);
  });

  it("RF-TAL-55: pasado el tope no sale otro correo y dice cuánto esperar", async () => {
    const correo = correoNuevo();
    for (let i = 0; i < 5; i++) expect((await persona().pedirCodigo(correo)).status).toBe(202);
    const antes = s.correo.enviados.length;
    const r = await dice(await persona().pedirCodigo(correo));
    expect(r).toMatchObject({ estado: 429, clave: `${E}.tope` });
    expect(Number(r.detalle?.[0])).toBeGreaterThan(3500);
    expect(s.correo.enviados).toHaveLength(antes);
    // El de otra persona sigue pudiendo.
    expect((await persona().pedirCodigo(correoNuevo())).status).toBe(202);
  });

  it("RF-TAL-55: el tope por conexión cuenta por la dirección que pone el repartidor, y una IPv6 por su red", async () => {
    await s.una(
      "update identidad.regla set valor = 2 where clave = 'identidad.codigos_por_conexion_por_hora'",
    );
    try {
      for (const ip of ["2001:db8:77:1::1", "2001:db8:77:1:ffff::2"])
        expect((await new Persona(s.app, ip).pedirCodigo(correoNuevo())).status).toBe(202);
      const tercero = await new Persona(s.app, "2001:db8:77:1::3").pedirCodigo(correoNuevo());
      expect((await dice(tercero)).clave).toBe(`${E}.tope`);
      expect((await new Persona(s.app, "2001:db8:77:2::1").pedirCodigo(correoNuevo())).status).toBe(
        202,
      );
    } finally {
      await s.una(
        "update identidad.regla set valor = 100 where clave = 'identidad.codigos_por_conexion_por_hora'",
      );
    }
  });

  it("RF-TAL-55: si el correo no puede salir lo dice, no gasta el tope del correo y se puede repetir", async () => {
    const avisos = vi.spyOn(console, "warn").mockImplementation(() => {});
    const correo = correoNuevo();
    const rosa = persona();
    const op = crypto.randomUUID();
    s.correo.fallaCon("sin_cupo");
    for (let i = 0; i < 6; i++)
      expect(await dice(await persona().pedirCodigo(correo))).toEqual({
        estado: 503,
        clave: `${E}.no_salio`,
      });
    expect((await rosa.pedirCodigo(correo, op)).status).toBe(503);
    expect(rosa.cookies.has(COOKIE_DEL_CODIGO)).toBe(false);
    s.correo.fallaCon(null);
    // Repetir una que no salió no la manda ahora: se saltaría el tope. Pedir de nuevo, sí.
    expect((await rosa.pedirCodigo(correo, op)).status).toBe(503);
    expect((await rosa.pedirCodigo(correo)).status).toBe(202);
    expect(s.correo.enviados.filter((c) => c.para === correo)).toHaveLength(1);
    // El registro dice por qué, y nunca a quién.
    const anotado = avisos.mock.calls.flat().join("\n");
    avisos.mockRestore();
    expect(anotado).toContain("sin_cupo");
    expect(anotado).not.toContain(correo);
  });

  it("RF-TAL-55: si el proveedor no responde se repite una vez con la misma llave, y llega uno solo", async () => {
    const correo = correoNuevo();
    s.correo.fallaCon("sin_respuesta", 1);
    expect((await persona().pedirCodigo(correo)).status).toBe(202);
    expect(s.correo.enviados.filter((c) => c.para === correo)).toHaveLength(1);
  });
});

describe("RF-TAL-55: lo que la pantalla pregunta al abrirse", () => {
  it("RF-TAL-55: dice los números de la base, y cambiar uno cambia lo que se lee", async () => {
    expect(await persona().entrada()).toEqual({
      conCorreo: { cifras: 6, minutos: 10 },
      pendiente: null,
    });
    await s.una(
      "update identidad.regla set valor = 12 where clave = 'identidad.minutos_del_codigo'",
    );
    try {
      expect(await persona().entrada()).toMatchObject({ conCorreo: { minutos: 12 } });
    } finally {
      await s.una(
        "update identidad.regla set valor = 10 where clave = 'identidad.minutos_del_codigo'",
      );
    }
  });

  it("RF-TAL-55: al volver dice el correo y la espera, solo en el navegador que lo pidió", async () => {
    const correo = correoNuevo();
    const rosa = persona();
    await rosa.pedirCodigo(correo);
    const { pendiente } = await rosa.entrada();
    expect(pendiente).toMatchObject({ correo, falta: "codigo" });
    expect(pendiente?.segundos).toBeGreaterThan(50);
    expect(pendiente?.segundos).toBeLessThanOrEqual(60);
    expect((await persona().entrada()).pendiente).toBeNull();
  });

  it("RF-TAL-55: con el correo apagado no lo ofrece, no manda nada y Google sigue", async () => {
    const correo = correoNuevo();
    const filas = await cuantos("control.codigo_de_entrada");
    s.correo.fallaCon("apagado");
    expect(await persona().entrada()).toEqual({ conCorreo: null, pendiente: null });
    expect((await persona().pedirCodigo(correo)).status).toBe(503);
    expect(await cuantos("control.codigo_de_entrada")).toBe(filas);
    const google = await new Navegador(s.app).pedir("/api/auth/sign-in/social", {
      method: "POST",
      body: JSON.stringify({ provider: "google", callbackURL: "/", disableRedirect: true }),
    });
    expect(google.status).toBe(200);
  });
});

/** Pide un código, lo lee en su buzón y lo escribe. Devuelve la respuesta de comprobarlo. */
async function pideYEscribe(n: Persona, correo: string): Promise<Response> {
  expect((await n.pedirCodigo(correo)).status).toBe(202);
  return n.comprobar(s.codigoDe(correo));
}
/** Entra por primera vez: acierta y dice su nombre. */
async function nace(correo: string, nombre = "Rosa Quispe"): Promise<Persona> {
  await invitar(correo);
  const n = persona();
  expect(await (await pideYEscribe(n, correo)).json()).toEqual({ falta: "nombre" });
  expect((await n.decirNombre(nombre)).status).toBe(200);
  return n;
}
const cuenta = async (n: Navegador) =>
  (await (await n.pedir("/api/cuenta")).json()) as { id: string; nombre: string; correo: string };
const sesiones = (correo: string) =>
  cuantos(
    "control.sesion s join control.cuenta c on c.id = s.cuenta_id",
    "c.correo = $1 and s.estado = 'activo'",
    [correo],
  );

describe("RF-TAL-55, RF-TAL-01: comprobar el código", () => {
  let google: GoogleFalso;
  beforeAll(async () => {
    google = await iniciarGoogleFalso();
    vi.stubGlobal("fetch", google.fetch);
  });
  afterAll(async () => {
    vi.unstubAllGlobals();
    await google.cerrar();
  });

  it("RF-TAL-55: la cuenta de Google es la misma, y no se le pregunta el nombre", async () => {
    const p = perfil();
    await invitar(p.email);
    const conGoogle = new Navegador(s.app);
    await conGoogle.entrar(google, p);
    const deGoogle = await cuenta(conGoogle);
    const rosa = persona();
    const r = await pideYEscribe(rosa, p.email);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ falta: null });
    const conCodigo = await cuenta(rosa);
    expect(conCodigo).toMatchObject({ entroCon: "codigo" });
    expect({ ...conCodigo, entroCon: "google" }).toEqual(deGoogle);
    expect(rosa.cookies.has(COOKIE_DEL_CODIGO)).toBe(false);
    const cookie = rosa.ultimasCookies.join("\n");
    expect(cookie).not.toContain("Domain");
    expect(await cuantos("control.cuenta", "correo = $1", [p.email])).toBe(1);
  });

  it("RF-TAL-55: la sesión queda con los mismos atributos que con Google y dice que nació con un código", async () => {
    const rosa = await nace(correoNuevo());
    const cookie = rosa.ultimasCookies.find((c) => c.startsWith(`${COOKIE}=`)) ?? "";
    const { id } = await cuenta(rosa);
    expect(
      await s.una(
        "select entro_con, sistema_codigo, direccion_ip, medio from control.sesion where cuenta_id = $1",
        [id],
      ),
    ).toEqual({ entro_con: "codigo", sistema_codigo: "talento", direccion_ip: null, medio: "web" });
    const atributos = cookie.split(";").map((a) => a.trim().toLowerCase());
    expect(atributos).toEqual(
      expect.arrayContaining(["httponly", "secure", "samesite=lax", "path=/"]),
    );
    // Guardada resumida: el valor de la cookie no está en la base.
    const token = decodeURIComponent(rosa.cookies.get(COOKIE) ?? "").split(".")[0] as string;
    expect(token.length).toBeGreaterThan(20);
    expect(await cuantos("control.sesion", "token_resumido = $1", [token])).toBe(0);
  });

  it("RF-TAL-55, EX-04: el que no coincide dice cuántos quedan, y al quinto ni el correcto abre", async () => {
    const correo = correoNuevo();
    await invitar(correo);
    const rosa = persona();
    await rosa.pedirCodigo(correo);
    const bueno = s.codigoDe(correo);
    const malo = bueno === "111111" ? "222222" : "111111";
    for (const quedan of ["4", "3", "2", "1"])
      expect(await dice(await rosa.comprobar(malo))).toEqual({
        estado: 400,
        clave: `${E}.no_coincide`,
        detalle: [quedan],
      });
    const agotado = { estado: 410, clave: `${E}.agotado`, detalle: ["5"] };
    expect(await dice(await rosa.comprobar(malo))).toEqual(agotado);
    expect(await dice(await rosa.comprobar(bueno))).toEqual(agotado);
    expect(rosa.cookies.has(COOKIE)).toBe(false);
  });

  it("RF-TAL-55: vencido, usado y de otro navegador no abren, cada uno con su texto", async () => {
    const correo = correoNuevo();
    await invitar(correo);
    const rosa = persona();
    await rosa.pedirCodigo(correo);
    const codigo = s.codigoDe(correo);
    // Otro navegador, aunque sepa el código.
    expect(await dice(await persona().comprobar(codigo))).toEqual({
      estado: 410,
      clave: `${E}.ya_no_sirve`,
    });
    await pasaron(correo, "10 minutes");
    expect(await dice(await rosa.comprobar(codigo))).toEqual({
      estado: 410,
      clave: `${E}.vencido`,
    });
    // Usado: la misma cookie, copiada antes de entrar.
    const otro = correoNuevo();
    await nace(otro);
    const ana = persona();
    await ana.pedirCodigo(otro);
    const copia = persona();
    for (const [k, v] of ana.cookies) copia.cookies.set(k, v);
    expect((await ana.comprobar(s.codigoDe(otro))).status).toBe(200);
    expect(await dice(await copia.comprobar(s.codigoDe(otro)))).toEqual({
      estado: 410,
      clave: `${E}.ya_no_sirve`,
    });
  });

  it("RF-TAL-55: quien no está invitado lo lee al acertar, antes del nombre, y no nace nada", async () => {
    const correo = correoNuevo();
    const antes = await cuantos("control.cuenta");
    const rosa = persona();
    expect(await dice(await pideYEscribe(rosa, correo))).toEqual({
      estado: 403,
      clave: `${E}.sin_invitacion`,
    });
    expect(texto(`${E}.sin_invitacion`)).toContain("invitación");
    expect(rosa.cookies.has(COOKIE)).toBe(false);
    expect(await cuantos("control.cuenta")).toBe(antes);
  });

  it("RF-TAL-55: con la cuenta suspendida no abre, y se lo dice", async () => {
    const correo = correoNuevo();
    await nace(correo);
    await s.una(
      "update control.sesion set estado = 'eliminado' where cuenta_id = (select id from control.cuenta where correo = $1)",
      [correo],
    );
    await s.una("update control.cuenta set situacion = 'suspendida' where correo = $1", [correo]);
    const rosa = persona();
    expect(await dice(await pideYEscribe(rosa, correo))).toEqual({
      estado: 403,
      clave: `${E}.suspendida`,
    });
    expect(await sesiones(correo)).toBe(0);
  });

  it("RF-TAL-55: repetir la misma operación porque se perdió la respuesta deja una sola sesión", async () => {
    const correo = correoNuevo();
    await nace(correo);
    const previas = await sesiones(correo);
    const rosa = persona();
    await rosa.pedirCodigo(correo);
    const [codigo, op] = [s.codigoDe(correo), crypto.randomUUID()];
    const sinRespuesta = persona();
    for (const [k, v] of rosa.cookies) sinRespuesta.cookies.set(k, v);
    expect((await sinRespuesta.comprobar(codigo, op)).status).toBe(200);
    expect((await rosa.comprobar(codigo, op)).status).toBe(200);
    expect((await rosa.pedir("/api/cuenta")).status).toBe(200);
    expect(await sesiones(correo)).toBe(previas + 1);
  });

  it("RF-TAL-55: si se corta al crear la sesión, el código sigue sirviendo", async () => {
    const correo = correoNuevo();
    await nace(correo);
    const rosa = persona();
    await rosa.pedirCodigo(correo);
    const codigo = s.codigoDe(correo);
    await s.una(
      "alter function identidad.anotar_sesion_del_codigo(uuid, uuid, uuid) rename to se_corto",
    );
    const calla = vi.spyOn(console, "error").mockImplementation(() => {});
    const previas = await sesiones(correo);
    try {
      expect((await rosa.comprobar(codigo)).status).toBe(500);
      expect(rosa.cookies.has(COOKIE)).toBe(false);
      expect(await sesiones(correo)).toBe(previas);
      expect(calla.mock.calls.flat().join("\n")).not.toContain(correo);
    } finally {
      calla.mockRestore();
      await s.una(
        "alter function identidad.se_corto(uuid, uuid, uuid) rename to anotar_sesion_del_codigo",
      );
    }
    expect((await rosa.comprobar(codigo)).status).toBe(200);
  });

  it("RF-TAL-55, RF-TAL-06: alguien del equipo que entra con un código no ve el panel; con Google, sí", async () => {
    // De Gmail: el código no le saca su Google (decisión 12).
    const p = perfil({ email: correoNuevo().replace("example.com", "gmail.com") });
    await invitar(p.email);
    const conGoogle = new Navegador(s.app);
    await conGoogle.entrar(google, p);
    await s.una(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'administrador', now() - interval '1 minute', 'talento', 'piso')",
      [(await cuenta(conGoogle)).id],
    );
    const conCodigo = persona();
    expect((await pideYEscribe(conCodigo, p.email)).status).toBe(200);
    const cola = async (n: Navegador) => (await n.pedir("/api/equipo/talento/revisiones")).status;
    expect(await cola(conGoogle)).toBe(200);
    expect(await cola(conCodigo)).toBe(404);
    // Ni dando el código de su app.
    await anotarApp(conCodigo);
    expect(await cola(conCodigo)).toBe(404);
  });

  it("RF-TAL-01: un cambio que llega de otro sitio se rechaza también aquí", async () => {
    for (const ruta of ["pedir", "comprobar", "nombre"]) {
      const r = await persona().pedir(`/api/auth/codigo/${ruta}`, {
        method: "POST",
        body: "{}",
        headers: { origin: "https://otro.example" },
      });
      expect(r.status, ruta).toBe(403);
    }
  });

  describe("RF-TAL-55, RF-TAL-01: decir el nombre", () => {
    it("RF-TAL-55: nace solo la cuenta, con ese nombre; sin decirlo, no nace nada", async () => {
      const correo = correoNuevo();
      await invitar(correo);
      const antes = [await cuantos("control.cuenta"), await cuantos("nucleo.tenant")];
      const rosa = persona();
      expect(await (await pideYEscribe(rosa, correo)).json()).toEqual({ falta: "nombre" });
      expect(rosa.cookies.has(COOKIE)).toBe(false);
      expect([await cuantos("control.cuenta"), await cuantos("nucleo.tenant")]).toEqual(antes);
      // Cerró la página: al volver, sigue en el nombre.
      expect((await rosa.entrada()).pendiente).toMatchObject({ correo, falta: "nombre" });
      expect((await rosa.decirNombre("  Rosa \n  Quispe\u200b ")).status).toBe(200);
      expect(await cuenta(rosa)).toMatchObject({ nombre: "Rosa Quispe", correo });
      expect([await cuantos("control.cuenta"), await cuantos("nucleo.tenant")]).toEqual([
        (antes[0] ?? 0) + 1,
        antes[1],
      ]);
      expect(
        await cuantos(
          "control.proveedor_cuenta p join control.cuenta c on c.id = p.cuenta_id",
          "c.correo = $1",
          [correo],
        ),
      ).toBe(0);
      // La próxima vez no se lo preguntan.
      expect(await (await pideYEscribe(persona(), correo)).json()).toEqual({ falta: null });
    });

    it("RF-TAL-55: un nombre vacío lo dice, y se puede corregir", async () => {
      const correo = correoNuevo();
      await invitar(correo);
      const rosa = persona();
      await pideYEscribe(rosa, correo);
      for (const vacio of ["", "   ", "\u200b\u200e"])
        expect(await dice(await rosa.decirNombre(vacio))).toEqual({
          estado: 400,
          clave: `${E}.sin_nombre`,
        });
      expect((await rosa.decirNombre("Rosa")).status).toBe(200);
    });

    it("RF-TAL-55: sin haber acertado el código no se dice el nombre", async () => {
      const correo = correoNuevo();
      await invitar(correo);
      const rosa = persona();
      await rosa.pedirCodigo(correo);
      expect((await dice(await rosa.decirNombre("Rosa"))).estado).toBe(410);
      expect(await cuantos("control.cuenta", "correo = $1", [correo])).toBe(0);
    });

    it("RF-TAL-55: si la invitación venció mientras tanto, no nace nada", async () => {
      const correo = correoNuevo();
      await invitar(correo);
      const rosa = persona();
      await pideYEscribe(rosa, correo);
      await s.una(
        "update control.alta_permitida set vigente_hasta = now() - interval '1 second' where correo = $1",
        [correo],
      );
      expect((await dice(await rosa.decirNombre("Rosa"))).clave).toBe(`${E}.sin_invitacion`);
      expect(await cuantos("control.cuenta", "correo = $1", [correo])).toBe(0);
    });

    it("RF-TAL-55: pasado el tiempo pide otro código", async () => {
      const correo = correoNuevo();
      await invitar(correo);
      const rosa = persona();
      await pideYEscribe(rosa, correo);
      await pasaron(correo, "10 minutes");
      expect(await dice(await rosa.decirNombre("Rosa"))).toEqual({
        estado: 410,
        clave: `${E}.vencido`,
      });
    });

    it("RF-TAL-55: dos toques en «Seguir» son una sola cuenta", async () => {
      const correo = correoNuevo();
      await invitar(correo);
      const rosa = persona();
      await pideYEscribe(rosa, correo);
      const op = crypto.randomUUID();
      const dos = await Promise.all([rosa.decirNombre("Rosa", op), rosa.decirNombre("Rosa", op)]);
      expect(dos.map((r) => r.status)).toEqual([200, 200]);
      expect(await sesiones(correo)).toBe(1);
      expect(await cuantos("control.cuenta", "correo = $1", [correo])).toBe(1);
    });
  });

  const vuelve = async (p: ReturnType<typeof perfil>) => {
    const n = new Navegador(s.app);
    const r = await n.entrar(google, p);
    const error = new URL(r.headers.get("location") ?? "", "https://x.test").searchParams.get(
      "error",
    );
    return { n, error };
  };
  const deGmail = () => correoNuevo().replace("example.com", "gmail.com");

  describe("RF-TAL-55, RF-TAL-01: acertar un código saca al Google que no asegura el correo", () => {
    /** Una cuenta que nació con ese Google, con su sesión abierta. */
    const naceConGoogle = async (p: ReturnType<typeof perfil>) => {
      await invitar(p.email);
      const { n, error } = await vuelve(p);
      expect(error).toBeNull();
      return { n, id: (await cuenta(n)).id };
    };
    const sigueAbierta = async (n: Navegador) => (await n.pedir("/api/cuenta")).status === 200;

    it("RF-TAL-55: el de antes ya no entra, lee que pida un código, y su sesión abierta deja de valer", async () => {
      const p = perfil();
      const { n: elDeAntes, id } = await naceConGoogle(p);
      expect(await sigueAbierta(elDeAntes)).toBe(true);
      const marta = persona();
      expect((await pideYEscribe(marta, p.email)).status).toBe(200);
      expect(await cuenta(marta)).toMatchObject({ id, entroCon: "codigo" });
      expect(await sigueAbierta(elDeAntes)).toBe(false);
      const otra = await vuelve(p);
      expect(otra.error).toBe("correo_pide_codigo");
      expect(otra.n.cookies.has(COOKIE)).toBe(false);
      // La de Marta sigue, también después de que él lo intentó.
      expect(await sigueAbierta(marta)).toBe(true);
      expect(await cuantos("control.cuenta", "correo = $1", [p.email])).toBe(1);
    });

    it("RF-TAL-55: con Gmail siguen los dos caminos y la sesión de antes", async () => {
      const p = perfil({ email: deGmail() });
      const { n, id } = await naceConGoogle(p);
      expect((await pideYEscribe(persona(), p.email)).status).toBe(200);
      expect(await sigueAbierta(n)).toBe(true);
      const otra = await vuelve(p);
      expect(otra.error).toBeNull();
      expect((await cuenta(otra.n)).id).toBe(id);
    });

    it("RF-TAL-55: el de una organización vuelve a entrar a la misma cuenta", async () => {
      const p = perfil({ hd: "example.com" });
      const { n, id } = await naceConGoogle(p);
      expect((await pideYEscribe(persona(), p.email)).status).toBe(200);
      expect(await sigueAbierta(n)).toBe(false);
      const otra = await vuelve(p);
      expect(otra.error).toBeNull();
      expect((await cuenta(otra.n)).id).toBe(id);
      // Y otra vez, ya sumado.
      expect((await vuelve(p)).error).toBeNull();
    });

    for (const email_verified of [true, false])
      it(`RF-TAL-55: el soltado no vuelve a entrar aunque la dueña ya tenga otro Google (correo verificado: ${email_verified})`, async () => {
        const p = perfil();
        await naceConGoogle(p);
        await pideYEscribe(persona(), p.email);
        // Sin otro Google, con el correo sin verificar vuelve igual que uno que nunca fue de la cuenta.
        if (!email_verified)
          expect((await vuelve({ ...p, email_verified })).error).toBe("account_not_linked");
        expect((await vuelve(perfil({ email: p.email, hd: "example.com" }))).error).toBeNull();
        const { n, error } = await vuelve({ ...p, email_verified });
        expect(error).toBe("account_not_linked");
        expect(n.cookies.has(COOKIE)).toBe(false);
      });

    it("RF-TAL-55: un código equivocado, o que falla en el camino, no suelta nada", async () => {
      const p = perfil();
      const { n } = await naceConGoogle(p);
      const marta = persona();
      await marta.pedirCodigo(p.email);
      const codigo = s.codigoDe(p.email);
      const otro = codigo === "000000" ? "000001" : "000000";
      expect((await marta.comprobar(otro)).status).toBe(400);
      expect(await sigueAbierta(n)).toBe(true);
      await s.una(
        "alter function identidad.anotar_sesion_del_codigo(uuid, uuid, uuid) rename to se_corto",
      );
      const calla = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        expect((await marta.comprobar(codigo)).status).toBe(500);
      } finally {
        calla.mockRestore();
        await s.una(
          "alter function identidad.se_corto(uuid, uuid, uuid) rename to anotar_sesion_del_codigo",
        );
      }
      expect(await sigueAbierta(n)).toBe(true);
      expect((await vuelve(p)).error).toBeNull();
    });
  });

  describe("RF-TAL-01, RF-TAL-55: el Google que llega después", () => {
    it("RF-TAL-55: con un Gmail entra a la misma cuenta, y desde ahí por los dos caminos", async () => {
      const correo = deGmail();
      const { id } = await cuenta(await nace(correo));
      const p = perfil({ email: correo, name: "Otro Nombre" });
      const uno = await vuelve(p);
      expect(uno.error).toBeNull();
      expect(await cuenta(uno.n)).toMatchObject({ id, nombre: "Rosa Quispe" });
      expect((await vuelve(p)).error).toBeNull();
      const conCodigo = persona();
      await pideYEscribe(conCodigo, correo);
      expect((await cuenta(conCodigo)).id).toBe(id);
    });

    it("RF-TAL-55: con el correo de una organización, también", async () => {
      const correo = correoNuevo();
      const { id } = await cuenta(await nace(correo));
      const { n, error } = await vuelve(perfil({ email: correo, hd: "example.com" }));
      expect(error).toBeNull();
      expect((await cuenta(n)).id).toBe(id);
    });

    it("RF-TAL-55: si Google no asegura ese correo no se suma, y se le pide el código", async () => {
      const correo = correoNuevo();
      await nace(correo);
      const { n, error } = await vuelve(perfil({ email: correo }));
      expect(error).toBe("correo_pide_codigo");
      expect(texto(claveDelErrorAlEntrar(error))).toContain("pídanos un código");
      expect(n.cookies.has(COOKIE)).toBe(false);
      expect(
        await cuantos(
          "control.proveedor_cuenta p join control.cuenta c on c.id = p.cuenta_id",
          "c.correo = $1",
          [correo],
        ),
      ).toBe(0);
    });

    it("RF-TAL-01: un segundo Google no entra", async () => {
      const correo = deGmail();
      await nace(correo);
      expect((await vuelve(perfil({ email: correo }))).error).toBeNull();
      expect((await vuelve(perfil({ email: correo }))).error).toBe("account_not_linked");
    });

    it("RF-TAL-55: una cuenta suspendida no se abre por ahí", async () => {
      const correo = deGmail();
      await nace(correo);
      await s.una("update control.cuenta set situacion = 'suspendida' where correo = $1", [correo]);
      const { n, error } = await vuelve(perfil({ email: correo }));
      expect(error).toBe("cuenta_suspendida");
      expect(n.cookies.has(COOKIE)).toBe(false);
    });
  });
});

describe("RF-TAL-55: nada dice si un correo tiene cuenta", () => {
  const VUELTAS = 30;
  const mediana = (n: number[]) => [...n].sort((x, y) => x - y)[Math.floor(n.length / 2)] ?? 0;

  it("RF-TAL-55: la respuesta y lo que tarda son iguales con cuenta, sin cuenta y sin invitación", async () => {
    // Cada vuelta estrena su correo: el tope por correo no entra en la medida.
    const correos = {
      conCuenta: async () => {
        const correo = correoNuevo();
        await nace(correo);
        await pasaron(correo, "2 minutes");
        return correo;
      },
      sinCuenta: async () => {
        const correo = correoNuevo();
        await invitar(correo);
        return correo;
      },
      sinInvitacion: async () => correoNuevo(),
    };
    const casos = Object.entries(correos).map(([caso, preparar]) => ({
      caso,
      preparar,
      tiempos: [] as number[],
      respuestas: new Set<string>(),
    }));
    // Intercalados: si la máquina se pone lenta, se pone lenta para los tres.
    for (let i = 0; i < VUELTAS; i++)
      for (const c of casos) {
        const correo = await c.preparar();
        const n = persona();
        const desde = performance.now();
        const r = await n.pedirCodigo(correo);
        c.tiempos.push(performance.now() - desde);
        const encabezados = [...r.headers.keys()].sort().join();
        c.respuestas.add(`${r.status} ${encabezados} ${await r.text()} ${n.ultimasCookies.length}`);
      }
    const [uno, ...otros] = casos;
    expect(uno?.respuestas.size).toBe(1);
    for (const c of otros) expect(c.respuestas, c.caso).toEqual(uno?.respuestas);
    const medianas = casos.map((c) => mediana(c.tiempos));
    // Una consulta de más a la cuenta se vería: el margen es menos de lo que tarda una ruta.
    expect(Math.max(...medianas) - Math.min(...medianas), medianas.join(" ")).toBeLessThan(
      Math.max(2, Math.min(...medianas)),
    );
  });
});
