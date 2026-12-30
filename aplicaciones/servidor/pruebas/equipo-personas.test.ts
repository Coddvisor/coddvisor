// R44, T29 a T31 (RF-TAL-52, RF-TAL-25, EX-04): las rutas con que quien administra ve y
// cambia el equipo de Coddvisor. Lo que su rol no ve responde 404, como a quien no es
// del equipo. Quien decide es la base; aquí se prueba que la ruta le pasa lo correcto,
// que un código malo cuenta y no hace nada, y que cada rechazo llega con sus palabras.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Navegador } from "./apoyo.ts";
import {
  correoNuevo,
  type DelEquipo,
  delEquipo,
  type EscenarioDelEquipo,
  escenarioDelEquipo,
} from "./equipo-apoyo.ts";
import { entrar, problema } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: EscenarioDelEquipo;
let marta: DelEquipo;
const PERSONAS = "/api/equipo/personas";
const LISTAS = [PERSONAS, `${PERSONAS}/invitaciones`, `${PERSONAS}/historial`];

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioDelEquipo(google);
  marta = await delEquipo(e);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

const mandar = (n: Navegador, ruta: string, cuerpo: unknown) =>
  n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
const leer = async <T>(n: Navegador, ruta: string): Promise<T> => {
  const r = await n.pedir(ruta);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as T;
};

interface Persona {
  lugarId: string;
  nombreId: string | null;
  nombre: string;
  correo: string;
  rol: string;
  tieneAcceso: boolean;
  desde: string;
  hasta: string | null;
  esDelPiso: boolean;
  esUnoMismo: boolean;
  ultimaVez: string | null;
}
interface Pagina<T> {
  filas: T[];
  cursor: string | null;
}

describe("RF-TAL-52, RF-TAL-25: quién ve el equipo", () => {
  it("RF-TAL-25: quien revisa, quien solo ve cifras y quien no es del equipo reciben 404 en las tres listas; sin sesión, 401", async () => {
    const otros = [
      (await delEquipo(e, "revisor")).n,
      (await delEquipo(e, "solo_cifras")).n,
      (await entrar(e)).n,
    ];
    for (const ruta of LISTAS) {
      for (const n of otros) {
        const r = await n.pedir(ruta);
        expect(r.status, ruta).toBe(404);
        expect((await problema(r)).clave).toBe("identidad.errores.no_encontrado");
      }
      const suelto = await e.app.request(`https://talento.coddvisor.test${ruta}`, {});
      expect(suelto.status, ruta).toBe(401);
      expect((await marta.n.pedir(ruta)).status, ruta).toBe(200);
    }
  });

  it("RF-TAL-25: abiertas desde otro sitio no cuentan con la sesión", async () => {
    for (const ruta of LISTAS)
      for (const sitio of ["cross-site", "same-site"])
        expect(
          (await marta.n.pedir(ruta, { headers: { "sec-fetch-site": sitio } })).status,
          `${ruta} ${sitio}`,
        ).toBe(401);
  });

  it("RF-TAL-52: de cada persona dice lo que muestra la pantalla, y nada de su cuenta", async () => {
    const todas: Persona[] = [];
    let cursor: string | null = null;
    let roles: unknown;
    do {
      const p: Pagina<Persona> & { rolesQueSeDan: unknown } = await leer(
        marta.n,
        `${PERSONAS}?limite=2${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
      );
      expect(p.filas.length).toBeLessThanOrEqual(2);
      todas.push(...p.filas);
      cursor = p.cursor;
      roles = p.rolesQueSeDan;
    } while (cursor);
    expect(new Set(todas.map((p) => p.lugarId)).size).toBe(todas.length);
    const ella = todas.find((p) => p.correo === marta.correo);
    expect(ella).toMatchObject({
      nombre: "Marta Quispe",
      rol: "administrador",
      tieneAcceso: true,
      esDelPiso: true,
      esUnoMismo: true,
      hasta: null,
    });
    expect(ella?.desde).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
    expect(ella?.ultimaVez).toMatch(/Z$/);
    expect(Object.keys(ella ?? {})).not.toContain("cuentaId");
    // Los que se pueden dar al invitar son un dato, con su nombre del catálogo.
    expect(roles).toEqual([
      { codigo: "solo_cifras", clave: "identidad.roles_del_equipo.solo_cifras" },
      { codigo: "revisor", clave: "identidad.roles_del_equipo.revisor" },
      { codigo: "administrador", clave: "identidad.roles_del_equipo.administrador" },
    ]);
  });

  it("RF-TAL-52: un cursor de otra lista o un límite fuera de lugar es un dato inválido", async () => {
    for (const ruta of LISTAS)
      for (const consulta of ["cursor=no-es-de-aqui", "limite=0", "limite=101", "limite=muchas"]) {
        const r = await marta.n.pedir(`${ruta}?${consulta}`);
        expect(r.status, `${ruta}?${consulta}`).toBe(400);
        expect((await problema(r)).clave).toBe("identidad.errores.datos_invalidos");
      }
  });
});
