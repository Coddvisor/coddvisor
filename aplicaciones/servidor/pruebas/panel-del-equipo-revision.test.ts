// RF-TAL-25 y RF-TAL-04, por las rutas del panel del equipo: lo que salió de la
// revisión adversaria de R13, solicitud 3 (plan:
// arquitectura/talento/rondas/r13-el-panel-del-equipo, decisión 6). Lo que el
// rol no ve responde 404 aunque el pedido venga mal o falte el país; la lista
// de negocios dice cada día en la zona que regía ese día, y sin zona responde
// que el panel no está listo, sin dejar anotada una lectura que nadie recibió.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { texto } from "@coddvisor/textos";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Navegador } from "./apoyo.ts";
import { entornoDePrueba } from "./apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  negocio,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let conPais: Escenario;
let sinPais: Escenario;
const PANEL = "/api/equipo/talento";

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  conPais = await escenarioEnPGlite(google, {
    entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" },
  });
  sinPais = await escenarioEnPGlite(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

/** Una persona del equipo de Talento con ese rol, que entró con Google y dio su segundo paso. */
async function delEquipo(e: Escenario, rol: string): Promise<Navegador> {
  const { n, cuenta } = await entrar(e);
  await e.dueno(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, $2, now() - interval '1 minute', 'talento', 'piso')",
    [cuenta, rol],
  );
  const anotada = await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" });
  expect(anotada.status).toBe(201);
  const { direccion } = (await anotada.json()) as { direccion: string };
  const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
  const r = await n.pedir("/api/equipo/segundo-paso", {
    method: "POST",
    body: JSON.stringify({ codigo: codigoDelPaso(secreto, pasoDe(Date.now())) }),
  });
  expect(r.status).toBe(204);
  return n;
}

const lecturasDeNegocios = async (e: Escenario) =>
  (
    await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.lectura_del_equipo where puerta = 'negocios'",
    )
  )[0]?.n ?? 0;

const textoDe = (clave: string) => (clave ? texto(clave) : "");

describe("RF-TAL-25: lo que el rol no ve responde 404 aunque el pedido venga mal (decisión 6)", () => {
  it("RF-TAL-25: quien no es del equipo, con un cursor malo, recibe 404 como con uno bueno", async () => {
    const { n } = await entrar(conPais);
    const bueno = await n.pedir(`${PANEL}/negocios`);
    const malo = await n.pedir(`${PANEL}/negocios?cursor=x`);
    expect(bueno.status).toBe(404);
    expect(malo.status).toBe(bueno.status);
  });

  it("RF-TAL-25: quien solo ve las cifras, con un cursor malo en lo anotado, recibe 404 como con uno bueno", async () => {
    const n = await delEquipo(conPais, "solo_cifras");
    const bueno = await n.pedir(`${PANEL}/anotado`);
    const malo = await n.pedir(`${PANEL}/anotado?cursor=no-es-uuid`);
    expect(bueno.status).toBe(404);
    expect(malo.status).toBe(bueno.status);
  });

  it("RF-TAL-25: quien no es del equipo, con un período que no existe, recibe 404 como con uno válido", async () => {
    const { n } = await entrar(conPais);
    const valido = await n.pedir(`${PANEL}/cifras?periodo=semana`);
    const malo = await n.pedir(`${PANEL}/cifras?periodo=anio`);
    expect(valido.status).toBe(404);
    expect(malo.status).toBe(valido.status);
  });

  it("RF-TAL-25: un rol sin la parte «cifras» recibe 404, también cuando falta el país", async () => {
    // El rol y su parte en una sola sentencia: el rol nace con alguna parte.
    await sinPais.dueno(`
      with r as (
        insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
          values ('fuga_solo_cola', 'identidad.roles_del_equipo.revisor', 29, timestamptz '2026-12-01 00:00:00+00', 'talento')
          returning codigo)
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        select codigo, 'cola', timestamptz '2026-12-01 00:00:00+00' from r`);
    const n = await delEquipo(sinPais, "fuga_solo_cola");
    // Lo que su rol sí ve responde, para mostrar que está abierto.
    expect((await n.pedir(`${PANEL}/revisiones`)).status).toBe(200);
    const r = await n.pedir(`${PANEL}/cifras?periodo=semana`);
    expect(r.status).toBe(404);
  });
});

describe("RF-TAL-04: la lista de negocios y la zona del país", () => {
  it("RF-TAL-04: una consulta de hace 30 días sale en el día que tenía el país ese día", async () => {
    const e = await escenarioEnPGlite(google, {
      entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" },
    });
    const g = await negocio(e);
    await avisoVisible(e, g);
    // Hace 30 días, a las 03:00 del reloj universal: en Lima era el día anterior.
    const [{ instante, diaEnLima } = { instante: "", diaEnLima: "" }] = await e.dueno<{
      instante: string;
      diaEnLima: string;
    }>(
      `select x.t::text as instante, (x.t at time zone 'America/Lima')::date::text as "diaEnLima"
         from (select (date_trunc('day', now() at time zone 'UTC') - interval '30 days' + interval '3 hours') at time zone 'UTC' as t) x`,
    );
    await e.dueno(
      "insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente, consultado_en) values (nucleo.uuid_nuevo(), $1, 'activo_y_habido', false, 'prueba', $2::timestamptz)",
      [g.negocioId, instante],
    );
    // La zona del país cambia hoy. Lo de hace 30 días sigue en su zona de entonces (03).
    await e.dueno(
      "insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, norma_fuente) values ('PE', 'pais.zona_horaria', (now() at time zone 'UTC')::date, 'texto', 'Asia/Tokyo', 'prueba')",
    );
    const n = await delEquipo(e, "revisor");
    const r = await n.pedir(`${PANEL}/negocios`);
    expect(r.status, await r.clone().text()).toBe(200);
    const { negocios } = (await r.json()) as { negocios: { id: string; desde: string | null }[] };
    expect(negocios.find((x) => x.id === g.negocioId)?.desde).toBe(diaEnLima);
  });

  it("RF-TAL-04: sin la zona del país, la lista responde que el panel no está listo, sin hablar de publicar", async () => {
    // XB no tiene pais.zona_horaria en la base: parametro_vigente da CV040.
    const e = await escenarioEnPGlite(google, {
      entorno: { ...entornoDePrueba(), TALENTO_PAIS: "XB" },
    });
    const n = await delEquipo(e, "revisor");
    const antes = await lecturasDeNegocios(e);
    const r = await n.pedir(`${PANEL}/negocios`);
    expect(r.status, await r.clone().text()).toBe(503);
    const { clave } = (await r.json()) as { clave?: string };
    expect(clave).toBe("talento.errores.panel_sin_pais");
    expect(textoDe(clave ?? ""), clave).not.toMatch(/publicar|aviso/i);
    expect(await lecturasDeNegocios(e)).toBe(antes);
  });

  it("RF-TAL-25: si la ruta no entrega la lista de negocios, la lectura no queda anotada", async () => {
    const e = await escenarioEnPGlite(google, {
      entorno: { ...entornoDePrueba(), TALENTO_PAIS: "XC" },
    });
    // Una zona que la base acepta como dato (parametro_legal no la revisa) y
    // que Intl no conoce.
    await e.dueno(
      "insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values ('XC', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Limaa', null, 'prueba')",
    );
    const g = await negocio(e);
    await avisoVisible(e, g);
    const n = await delEquipo(e, "revisor");
    const antes = await lecturasDeNegocios(e);
    const r = await n.pedir(`${PANEL}/negocios`);
    const despues = await lecturasDeNegocios(e);
    // Una zona que no existe es un dato mal puesto: el panel no está listo, y
    // la lectura se deshace con la transacción.
    expect(r.status, await r.clone().text()).toBe(503);
    expect(((await r.json()) as { clave?: string }).clave).toBe("talento.errores.panel_sin_pais");
    expect(despues - antes, "la lectura quedó anotada sin entregar la lista").toBe(0);
  });
});

describe("RF-TAL-25: el 404 del panel no habla de un aviso", () => {
  it("RF-TAL-25: el 404 de quién ve el panel no habla de un aviso", async () => {
    const e = await escenarioEnPGlite(google, {
      entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" },
    });
    const n = await delEquipo(e, "revisor");
    for (const ruta of ["quienes", "anotado"]) {
      const r = await n.pedir(`${PANEL}/${ruta}`);
      expect(r.status).toBe(404);
      const { clave } = (await r.json()) as { clave?: string };
      expect(textoDe(clave ?? ""), `${ruta}: ${clave}`).not.toMatch(/aviso/i);
    }
  });
});
