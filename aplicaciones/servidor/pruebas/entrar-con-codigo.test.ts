import { texto } from "@coddvisor/textos";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Navegador, permitirAlta } from "./apoyo.ts";
import {
  COOKIE_DEL_CODIGO,
  type ConCorreo,
  correoNuevo,
  dice,
  Persona,
  servidorConCorreo,
} from "./entrar-con-codigo-apoyo.ts";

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
    expect((await rosa.pedirCodigo(correo, op)).status).toBe(202);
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
