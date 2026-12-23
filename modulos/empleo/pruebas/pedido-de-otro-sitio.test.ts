// RF-TAL-25 y RF-TAL-06: lo anotado de lo que lee el equipo prueba una lectura
// real. Algunas lecturas privadas dejan una huella (la cola y el caso anotan
// quién leyó; los mensajes del negocio anotan que los vio). La cookie de la
// sesión es SameSite Lax, así que viaja cuando otra página abre la ruta con un
// enlace. Un pedido que el navegador marca como venido de otro sitio
// (Sec-Fetch-Site: cross-site) no cuenta con la sesión: no lee ni anota nada.
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { type Quien, type ServidorDeEmpleo, servidorDeEmpleo } from "./apoyo.ts";

let s: ServidorDeEmpleo;
let equipo: Quien;

beforeAll(async () => {
  s = await servidorDeEmpleo();
  equipo = await s.equipo();
});
afterAll(async () => {
  await s?.pg.close();
});

const lecturas = async (cuenta: string) =>
  (
    await s.pg.query<{ n: number }>(
      "select count(*)::int as n from control.lectura_del_equipo where cuenta_id = $1",
      [cuenta],
    )
  ).rows[0]?.n ?? 0;

describe("RF-TAL-25: un pedido de otro sitio no lee con la sesión ni deja huella", () => {
  it("RF-TAL-25: control: la cola pedida desde la misma web responde y anota la lectura", async () => {
    const antes = await lecturas(equipo.cuenta);
    const r = await s.pedir("/api/equipo/talento/revisiones", equipo, {
      cabeceras: { "sec-fetch-site": "same-origin", "sec-fetch-mode": "cors" },
    });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(await lecturas(equipo.cuenta), antes + 1);
  });

  it("RF-TAL-25: la cola abierta desde otro sitio responde sin sesión y no anota ninguna lectura", async () => {
    const antes = await lecturas(equipo.cuenta);
    const r = await s.pedir("/api/equipo/talento/revisiones", equipo, {
      cabeceras: { "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate" },
    });
    assert.strictEqual(r.status, 403);
    assert.strictEqual(((await r.json()) as { clave: string }).clave, "talento.errores.sin_sesion");
    assert.strictEqual(await lecturas(equipo.cuenta), antes);
  });

  it("RF-TAL-25: la cola abierta desde otra dirección de Coddvisor (same-site) tampoco lee ni anota", async () => {
    // Un enlace desde comunidad.coddvisor.com o app.coddvisor.com llega
    // marcado same-site, con la cookie Lax. La web de Talento siempre pide
    // desde su propio origen (same-origin), así que solo ese cuenta.
    const antes = await lecturas(equipo.cuenta);
    const r = await s.pedir("/api/equipo/talento/revisiones", equipo, {
      cabeceras: { "sec-fetch-site": "same-site", "sec-fetch-mode": "navigate" },
    });
    assert.strictEqual(r.status, 403);
    assert.strictEqual(((await r.json()) as { clave: string }).clave, "talento.errores.sin_sesion");
    assert.strictEqual(await lecturas(equipo.cuenta), antes);
  });

  it("RF-TAL-25: un pedido sin Sec-Fetch-Site (un navegador viejo o la app del teléfono) sigue igual", async () => {
    const r = await s.pedir("/api/equipo/talento/revisiones", equipo);
    assert.strictEqual(r.status, 200);
  });

  it("RF-TAL-47, RF-TAL-25: un mensaje a Coddvisor no se lee, no se marca ni se envía desde otro sitio, y no deja huella", async () => {
    await s.pg.exec(`
      insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
      values ('XA', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Lima', null, 'zona de prueba') on conflict do nothing`);
    const quien = await s.persona();
    const cuerpo = {
      opId: crypto.randomUUID(),
      pais: "XA",
      asunto: "una_consulta",
      texto: "Una consulta",
    };
    const envio = { metodo: "POST", cuerpo };
    assert.strictEqual((await s.pedir("/api/talento/mensajes", quien, envio)).status, 201);
    const id = (
      await s.pg.query<{ id: string }>(
        "select id from control.mensaje_a_coddvisor where cuenta_id = $1",
        [quien.cuenta],
      )
    ).rows[0]?.id;
    const antes = await lecturas(equipo.cuenta);
    for (const sitio of ["cross-site", "same-site"]) {
      const cabeceras = { "sec-fetch-site": sitio };
      const ruta = `/api/equipo/talento/mensajes/${id}`;
      for (const r of [
        await s.pedir(ruta, equipo, { cabeceras }),
        await s.pedir(`${ruta}/respondido`, equipo, { metodo: "POST", cabeceras }),
        await s.pedir("/api/talento/mensajes", quien, { ...envio, cabeceras }),
      ]) {
        assert.strictEqual(r.status, 403, sitio);
        assert.strictEqual(
          ((await r.json()) as { clave: string }).clave,
          "talento.errores.sin_sesion",
        );
      }
    }
    assert.strictEqual(await lecturas(equipo.cuenta), antes);
    const control = await s.pedir(`/api/equipo/talento/mensajes/${id}`, equipo, {
      cabeceras: { "sec-fetch-site": "same-origin" },
    });
    assert.strictEqual(control.status, 200);
  });
});
