// RF-TAL-32 (R20, T6): la ruta pública de la lista de distritos de un país,
// GET /api/talento/publico/paises/{pais}/distritos. La web la pide al registrar
// el negocio, cuando la persona aún no tiene ninguno abierto, así que va sin
// sesión y se guarda en el borde. Es lo único del local que se guarda: lo demás
// responde `private, no-store`. Los países de la prueba son inventados (XA, XB,
// XC, XD): la ruta no sabe de ninguno y un país sin lista responde vacío, no
// error (la lista del Perú llega con T19).
import { MAXIMO_DE_DISTRITOS } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { type Escenario, escenarioEnPGlite, negocio } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
  await e.dueno(
    `insert into nucleo.division_territorial
       (pais_codigo, codigo, nombre, nombre_a_la_vista, otros_nombres, fuente, fecha_de_la_fuente, estado)
     values
       ('XA', 'XA-0410', 'Miraflores', 'Miraflores, Arequipa', '{}', 'Lista de prueba', '2026-01-01', 'activo'),
       ('XA', 'XA-0115', 'La Victoria', 'La Victoria, Lima', '{Gamarra,"La Vic"}', 'Lista de prueba', '2026-01-01', 'activo'),
       ('XA', 'XA-0122', 'Miraflores', 'Miraflores, Lima', '{}', 'Lista de prueba', '2026-01-01', 'activo'),
       ('XA', 'XA-9999', 'Viejo', 'Viejo, Lima', '{}', 'Lista de prueba', '2026-01-01', 'inactivo'),
       ('XA', 'XA-9998', 'Borrado', 'Borrado, Lima', '{}', 'Lista de prueba', '2026-01-01', 'eliminado'),
       ('XD', 'XD-0001', 'Otro', 'Otro, Otra', '{}', 'Lista de prueba', '2026-01-01', 'activo')`,
  );
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

const anonimo = () => new Navegador(e.app);
const ruta = (pais: string) => `/api/talento/publico/paises/${pais}/distritos`;

interface Lista {
  pais: string;
  distritos: {
    codigo: string;
    nombre: string;
    nombreALaVista: string;
    otrosNombres: string[];
  }[];
}

describe("RF-TAL-32: la lista de distritos de un país, sin sesión y con caché", () => {
  it("RF-TAL-32: se entrega sin sesión, solo lo activo de ese país, en el orden de su código, con su cabecera de caché", async () => {
    const r = await anonimo().pedir(ruta("XA"));
    expect(r.status, await r.clone().text()).toBe(200);
    expect(r.headers.get("cache-control")).toMatch(/^public, max-age=\d+, s-maxage=\d+$/);
    // Nada que dependa de quién pide: la caché del borde la comparte con todos.
    expect(r.headers.getSetCookie()).toEqual([]);
    expect(await r.json()).toEqual({
      pais: "XA",
      distritos: [
        {
          codigo: "XA-0115",
          nombre: "La Victoria",
          nombreALaVista: "La Victoria, Lima",
          otrosNombres: ["Gamarra", "La Vic"],
        },
        {
          codigo: "XA-0122",
          nombre: "Miraflores",
          nombreALaVista: "Miraflores, Lima",
          otrosNombres: [],
        },
        {
          codigo: "XA-0410",
          nombre: "Miraflores",
          nombreALaVista: "Miraflores, Arequipa",
          otrosNombres: [],
        },
      ],
    });
  });

  it("RF-TAL-32: el país es un dato del pedido: cada uno recibe solo su lista", async () => {
    const otro = (await (await anonimo().pedir(ruta("XD"))).json()) as Lista;
    expect(otro.pais).toBe("XD");
    expect(otro.distritos.map((d) => d.codigo)).toEqual(["XD-0001"]);
  });

  it("RF-TAL-32: quien tiene sesión recibe la misma lista, con la misma cabecera", async () => {
    const g = await negocio(e);
    const con = await g.n.pedir(ruta("XA"));
    const sin = await anonimo().pedir(ruta("XA"));
    expect(con.status).toBe(200);
    expect(con.headers.get("cache-control")).toBe(sin.headers.get("cache-control"));
    expect(con.headers.getSetCookie()).toEqual([]);
    expect(await con.text()).toBe(await sin.text());
  });

  it("RF-TAL-32: un país sin lista responde vacío y no es un error", async () => {
    const r = await anonimo().pedir(ruta("XB"));
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toMatch(/^public, /);
    expect(await r.json()).toEqual({ pais: "XB", distritos: [] });
  });

  it("RF-TAL-32: un país que no es de dos letras mayúsculas se rechaza y no se guarda", async () => {
    for (const mal of ["xa", "XAA", "X", "X1", "%20%20"]) {
      const r = await anonimo().pedir(ruta(mal));
      expect(r.status, mal).toBe(400);
      expect(r.headers.get("cache-control"), mal).toBe("private, no-store");
    }
  });

  it("RF-TAL-32: lo demás del local no se guarda, con sesión y sin ella", async () => {
    const g = await negocio(e);
    for (const camino of ["/api/negocio", "/api/negocios"]) {
      for (const quien of [g.n, anonimo()]) {
        const r = await quien.pedir(camino);
        expect(r.headers.get("cache-control"), camino).toBe("private, no-store");
      }
    }
  });

  it("RF-TAL-32: una lista más larga que el tope no se entrega recortada: falla; con el tope justo, se entrega entera", async () => {
    const insertar = (pais: string, cuantas: number) =>
      e.dueno(
        `insert into nucleo.division_territorial
           (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente)
         select $1, $1 || '-' || lpad(n::text, 6, '0'), 'Lugar ' || n, 'Lugar ' || n || ', Zona', 'Lista de prueba', '2026-01-01'
           from generate_series(1, $2::int) n`,
        [pais, cuantas],
      );
    await insertar("XC", MAXIMO_DE_DISTRITOS);
    const justo = await anonimo().pedir(ruta("XC"));
    expect(justo.status).toBe(200);
    expect(((await justo.json()) as Lista).distritos).toHaveLength(MAXIMO_DE_DISTRITOS);

    await e.dueno(
      `insert into nucleo.division_territorial
         (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente)
       values ('XC', 'XC-999999', 'De más', 'De más, Zona', 'Lista de prueba', '2026-01-01')`,
    );
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const pasado = await anonimo().pedir(ruta("XC"));
      expect(pasado.status).toBe(500);
      expect(pasado.headers.get("cache-control")).toBe("private, no-store");
      expect(await pasado.text()).not.toContain("XC-000001");
    } finally {
      error.mockRestore();
    }
  });
});
