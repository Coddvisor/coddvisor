// R60, T5 (RF-TAL-32, RF-TAL-18, RF-TAL-54): los locales en Mi negocio, por sus rutas y
// con el servidor entero. Contrato:
// - Los lee cualquiera del negocio; los corrige solo quien administra todo.
// - Van con la ficha, en un solo «Guardar cambios»: todo o nada.
// - Cada error dice su campo.
// - Quien ya postuló lee el distrito de antes y el de ahora.
import type {
  FichaDelNegocio,
  LocalesDelNegocio,
  MiPostulacion,
} from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { entornoDePrueba } from "./apoyo.ts";
import { direccionVerificada, postulacionCon, proponer } from "./entrevistas-apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google, { entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" } });
  await e.dueno(
    `insert into nucleo.division_territorial (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente) values
       ('PE', '999901', 'Prueba Uno', 'Prueba Uno, Provincia', 'prueba', '2026-01-01'),
       ('PE', '999902', 'Prueba Dos', 'Prueba Dos, Provincia', 'prueba', '2026-01-01') on conflict do nothing`,
  );
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

const FICHA = "/api/talento/negocio/ficha";
const LOCALES = "/api/talento/negocio/locales";
const locales = async (p: Persona) => {
  const r = await p.n.pedir(LOCALES);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  return (await r.json()) as LocalesDelNegocio;
};
const primero = async (p: Persona) => {
  const [l] = (await locales(p)).locales;
  if (!l) throw new Error("el negocio de prueba no tiene un local");
  return l;
};
/** «Guardar cambios»: la ficha como está, con lo que se cambie, y el local. */
async function guardar(p: Persona, local: object | undefined, cambios: object = {}) {
  const f = (await (await p.n.pedir(FICHA)).json()) as FichaDelNegocio;
  return p.n.pedir(FICHA, {
    method: "PUT",
    body: JSON.stringify({
      opId: crypto.randomUUID(),
      version: f.version,
      nombre: f.nombre,
      giro: f.giro,
      desdeAnio: f.desdeAnio,
      tamano: f.tamano,
      frase: f.frase,
      ...(local ? { local: { opId: crypto.randomUUID(), ...local } } : {}),
      ...cambios,
    }),
  });
}
/** El local como está, con lo que se cambie. */
const corregido = async (g: Negocio, cambios: object) => {
  const { id, version, nombre, direccion } = await primero(g);
  return { id, version, nombre, direccion, ...cambios };
};
const giro = async (p: Persona) =>
  ((await (await p.n.pedir(FICHA)).json()) as FichaDelNegocio).giro;

describe("RF-TAL-32: los locales en Mi negocio", () => {
  it("RF-TAL-32: corrige un local junto con la ficha", async () => {
    const g = await negocio(e);
    const local = await corregido(g, {
      nombre: "Tienda",
      direccion: "Av. Nueva 12",
      distrito: { codigo: "999901" },
    });
    const r = await guardar(g, local, { giro: "ferreteria" });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await giro(g)).toBe("ferreteria");
    expect(await primero(g)).toMatchObject({
      nombre: "Tienda",
      direccion: "Av. Nueva 12",
      distrito: "Prueba Uno, Provincia",
      divisionTerritorial: "999901",
    });
  });

  it("RF-TAL-32: suma otro ahí mismo, y repetir el pedido no suma dos", async () => {
    const g = await negocio(e);
    const otro = {
      opId: crypto.randomUUID(),
      nombre: "Taller",
      direccion: "Jr. Dos 2",
      distrito: { codigo: "999902" },
      zonaHoraria: "America/Lima",
    };
    for (let i = 0; i < 2; i++) expect((await guardar(g, otro)).status).toBe(200);
    expect((await locales(g)).locales.map((l) => l.nombre)).toContain("Taller");
    expect((await locales(g)).locales).toHaveLength(2);
  });

  it("RF-TAL-32, RF-TAL-54: si el local no pasa, la ficha tampoco, y el error dice su campo", async () => {
    const g = await negocio(e);
    const antes = await primero(g);
    const casos: [object, number, string, string[] | undefined][] = [
      [{ nombre: "  " }, 422, "nombre_vacio", ["local.nombre"]],
      [{ direccion: " " }, 422, "direccion_vacia", ["local.direccion"]],
      [{ distrito: { codigo: "000000" } }, 422, "distrito_no_existe", ["local.distrito"]],
      [{ version: antes.version + 5 }, 409, "cambio", undefined],
      [{ id: crypto.randomUUID() }, 404, "no_encontrado", undefined],
    ];
    for (const [cambios, estado, clave, detalle] of casos) {
      const r = await guardar(g, await corregido(g, cambios), { giro: "ferreteria" });
      expect(r.status, clave).toBe(estado);
      const p = await problema(r);
      expect(p.clave).toBe(`talento.errores.local.${clave}`);
      expect(p.detalle).toEqual(detalle);
    }
    expect(await giro(g)).toBeNull();
    expect(await primero(g)).toEqual(antes);
  });

  it("RF-TAL-32, RF-TAL-54: si la ficha no pasa, el local tampoco", async () => {
    const g = await negocio(e);
    const antes = await primero(g);
    const r = await guardar(g, await corregido(g, { nombre: "Otro" }), { nombre: " " });
    expect(r.status).toBe(422);
    expect(await primero(g)).toEqual(antes);
  });

  it("RF-TAL-32: dos locales no se llaman igual, por ninguna ruta", async () => {
    const g = await negocio(e);
    const { nombre } = await primero(g);
    const datos = {
      nombre: nombre.toUpperCase(),
      direccion: "Jr. Dos 2",
      zonaHoraria: "America/Lima",
    };
    const r = await guardar(g, { ...datos, distrito: { codigo: "999902" } });
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.local.nombre_repetido",
      detalle: ["local.nombre"],
    });
    const s = await g.n.pedir("/api/negocio/locales", {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), ...datos, distrito: "Prueba" }),
    });
    expect(s.status).toBe(409);
    expect((await problema(s)).clave).toBe("identidad.errores.local_con_ese_nombre");
  });

  it("RF-TAL-18: el encargado y el vendedor los leen y no los cambian; sin sesión, nada", async () => {
    const g = await negocio(e);
    for (const rol of ["encargado", "vendedor"]) {
      const p = await integrante(e, g, rol);
      expect((await locales(p)).puedeCambiar, rol).toBe(false);
      const r = await guardar(p, await corregido(g, { nombre: "X" }));
      expect(r.status).toBe(403);
      expect((await problema(r)).clave).toBe("identidad.errores.sin_permiso");
    }
    expect((await locales(g)).puedeCambiar).toBe(true);
    const ajeno = await negocio(e);
    expect((await guardar(ajeno, await corregido(g, { nombre: "X" }))).status).toBe(404);
  });

  it("RF-TAL-32: con una entrevista en el local que no pasó, dice por qué no cambia la dirección", async () => {
    const c = await postulacionCon(e);
    await direccionVerificada(e, c.g);
    const cita = await proponer(c.g, c.id, undefined, undefined, undefined, "en_local");
    expect(cita.status, await cita.clone().text()).toBe(201);
    const r = await guardar(c.g, await corregido(c.g, { direccion: "Otra 5" }));
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.local.con_entrevista");
    expect((await guardar(c.g, await corregido(c.g, { nombre: "Otro nombre" }))).status).toBe(200);
  });
});

describe("RF-TAL-32, RF-TAL-07: el distrito corregido", () => {
  it("RF-TAL-32: el aviso muestra el nuevo, y quien ya postuló lee los dos", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const ana = await personaConPerfil(e);
    const id = await postulada(e, ana, aviso);
    const mia = async (p: Persona, cual: string) =>
      (await (await p.n.pedir(`/api/talento/mis-postulaciones/${cual}`)).json()) as MiPostulacion;
    const antes = await mia(ana, id);
    expect(antes.distritoAlPostular).toBeNull();
    const local = await corregido(g, { distrito: { codigo: "999902" } });
    expect((await guardar(g, local)).status).toBe(200);
    const publico = await (await ana.n.pedir(`/api/talento/publico/avisos/${aviso}`)).json();
    expect(publico).toMatchObject({ distrito: "Prueba Dos, Provincia" });
    expect(JSON.stringify(publico)).not.toContain(local.direccion);
    expect(await mia(ana, id)).toMatchObject({
      distrito: "Prueba Dos, Provincia",
      distritoAlPostular: antes.distrito,
    });
    const luis = await personaConPerfil(e);
    expect((await mia(luis, await postulada(e, luis, aviso))).distritoAlPostular).toBeNull();
  });
});
