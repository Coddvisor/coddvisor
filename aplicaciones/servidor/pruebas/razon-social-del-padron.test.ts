// RF-TAL-04 (R29 de Talento, T8): la carga del padrón guarda la razón social de
// los RUC de empresa que tienen negocio, y nada de una persona natural. Contrato:
// - Antes de leer el archivo pide la lista; un RUC cuya última consulta dice
//   persona natural, o que no tiene ninguna, no sale de la base.
// - Lo que no pudo leer queda mirado y sin razón social.
// - Aunque los bloques no cambien, guarda la de un negocio nuevo.
// Corre con PGlite, por las rutas del servidor y con el rol de la carga. Dos a
// la vez, en carreras/razon-social-a-la-vez.test.ts.
import { Readable } from "node:stream";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { cargarPadron } from "../src/cargar-padron.ts";
import { Navegador } from "./apoyo.ts";
import {
  baseDelPadronEnPGlite,
  CONOCIDO,
  haceDias,
  linea,
  rucInventado,
  zipDeLineas,
} from "./padron-apoyo.ts";
import {
  avisoEnviado,
  avisoVisible,
  cerrarAviso,
  type Escenario,
  escenarioEnPGlite,
  type Negocio,
  negocio,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario & { s: { pg: PGlite } };
// Cada carga con una fecha más nueva que la anterior, hasta llegar a hoy; desde
// ahí, otro archivo del mismo día.
let dia = 7;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

/** Filas de relleno: con ellas, sumar o quitar un RUC no cambia más de un 5 % de una carga a otra. */
const RELLENO = Array.from({ length: 100 }, (_, i) => linea([rucInventado("20", 60000100 + i)]));

const conNombre = (ruc: string, nombre: string) =>
  linea([ruc]).replace("EMPRESA INVENTADA SAC", nombre);

function cargar(lineas: readonly string[]) {
  dia = Math.max(0, dia - 1);
  return cargarPadron({
    zip: Readable.from([zipDeLineas([linea([CONOCIDO]), ...RELLENO, ...lineas])]),
    fechaDelPadron: haceDias(dia),
    base: baseDelPadronEnPGlite(e.s.pg),
    conocidos: [CONOCIDO],
  });
}

const guardada = async (g: Negocio) =>
  (
    await e.dueno<{ razon: string | null; mirada: boolean }>(
      `select razon_social as razon, razon_social_mirada_en is not null as mirada
         from nucleo.empresa where tenant_id = $1`,
      [g.negocioId],
    )
  )[0];

/** Una sentencia con el rol de la carga, como la corre la carga. */
const comoLaCarga = (sql: string, params: unknown[] = []) =>
  baseDelPadronEnPGlite(e.s.pg).enTransaccion((preguntar) => preguntar(sql, params));

const lista = async () =>
  (
    (await comoLaCarga(
      "select identificador from empleo.padron_identificadores_con_negocio('PE') as identificador",
    )) as { identificador: string }[]
  ).map((f) => f.identificador);

/** Lo que lee cualquiera en la ficha pública del aviso. */
async function ficha(aviso: string) {
  const r = await new Navegador(e.app).pedir(`/api/talento/publico/avisos/${aviso}`);
  expect(r.status).toBe(200);
  const f = (await r.json()) as { nombrePublico: string | null; razonSocial: string | null };
  return { nombre: f.nombrePublico, razon: f.razonSocial };
}

/** Un negocio que ya consultó su RUC al publicar. */
async function consultado(familia?: Parameters<typeof rucDePrueba>[0]) {
  const g = await negocio(e, familia);
  await avisoVisible(e, g);
  return g;
}

describe("RF-TAL-04: la carga del padrón trae la razón social de las empresas con negocio", () => {
  it("RF-TAL-04: guarda la del RUC 20 y no la del RUC 10", async () => {
    const empresa = await consultado();
    const persona = await consultado("personaNatural");

    const r = await cargar([
      conNombre(empresa.ruc ?? "", "PANADERÍA LA ÑUSTA S.A.C."),
      conNombre(persona.ruc ?? "", "PERSONA INVENTADA DE PRUEBA"),
    ]);

    expect(await guardada(empresa)).toEqual({ razon: "PANADERÍA LA ÑUSTA S.A.C.", mirada: true });
    expect(await guardada(persona)).toEqual({ razon: null, mirada: false });
    // Cuántas filas son de empresa, para la hipótesis de la decisión 4: todas menos una.
    expect(r).toMatchObject({ resultado: "cargado", filas: 103, filasDeEmpresa: 102 });
  });

  it("RF-TAL-04: la lista no trae ningún RUC de persona natural ni uno sin consultar", async () => {
    const empresa = await consultado();
    const persona = await consultado("personaNatural");
    const sinConsultar = await negocio(e);

    const rucs = await lista();

    expect(rucs).toContain(empresa.ruc);
    expect(rucs).not.toContain(persona.ruc);
    expect(rucs).not.toContain(sinConsultar.ruc);
    expect(rucs.every((r) => r.startsWith("20"))).toBe(true);
  });

  it("RF-TAL-04: una línea con un «|» de más, o un RUC que no está, no guarda razón social y anota la mirada", async () => {
    const [conBarra, ausente] = [await consultado(), await consultado()];

    await cargar([conNombre(conBarra.ruc ?? "", "EMPRESA | PARTIDA SAC")]);

    expect(await guardada(conBarra)).toEqual({ razon: null, mirada: true });
    expect(await guardada(ausente)).toEqual({ razon: null, mirada: true });
  });

  it("RF-TAL-04: un nombre cortado por un «|», en una línea con una columna de menos, no se guarda", async () => {
    const g = await consultado();
    const cortada = conNombre(g.ruc ?? "", "BANCO INVENTADO | FERRETERIA PEREZ SAC").replace(
      /\|$/,
      "",
    );
    expect(cortada.split("|")).toHaveLength(16);

    await cargar([cortada]);

    expect(await guardada(g)).toEqual({ razon: null, mirada: true });
  });

  it("RF-TAL-04: un DNI guardado como RUC antes de R29 no sale de la base hacia la carga", async () => {
    const g = await negocio(e);
    // Antes de R29 se guardaba cualquier texto de 1 a 40 letras.
    const dni = "20123456";
    await e.dueno("update nucleo.empresa set identificador_tributario = $2 where tenant_id = $1", [
      g.negocioId,
      dni,
    ]);
    // Publicar lo consulta y lo anota como no_existe, aunque no deje publicar.
    await avisoEnviado(g).catch(() => undefined);
    expect(
      await e.dueno("select situacion from control.verificacion_negocio where negocio_id = $1", [
        g.negocioId,
      ]),
    ).toEqual([{ situacion: "no_existe" }]);

    expect(await lista()).not.toContain(dni);
  });

  it("RF-TAL-04: la puerta no escribe la de una persona natural ni la de uno sin consulta", async () => {
    const persona = await consultado("personaNatural");
    const sinConsultar = await negocio(e);

    await comoLaCarga(
      "select empleo.padron_anotar_razones_sociales('PE', $1::text[], $2::text[])",
      [
        [persona.ruc, sinConsultar.ruc],
        ["NOMBRE INVENTADO", "OTRO INVENTADO"],
      ],
    );

    expect(await guardada(persona)).toEqual({ razon: null, mirada: false });
    expect(await guardada(sinConsultar)).toEqual({ razon: null, mirada: false });
  });

  it("RF-TAL-04: con los bloques sin cambios guarda la de un negocio nuevo", async () => {
    const ruc = rucDePrueba();
    const lineas = [conNombre(ruc, "BODEGA INVENTADA E.I.R.L.")];
    await cargar(lineas);
    const g = await negocio(e);
    await e.dueno("update nucleo.empresa set identificador_tributario = $2 where tenant_id = $1", [
      g.negocioId,
      ruc,
    ]);
    await avisoVisible(e, g);

    expect(await cargar(lineas)).toMatchObject({ resultado: "cargado", bloques: 0 });

    expect(await guardada(g)).toEqual({ razon: "BODEGA INVENTADA E.I.R.L.", mirada: true });
  });

  it("RF-TAL-04: la carga dice su propio límite de tiempo, y no depende del que traiga la base", async () => {
    const g = await consultado();
    const limites: unknown[] = [];
    const deVerdad = baseDelPadronEnPGlite(e.s.pg);
    dia = Math.max(0, dia - 1);
    await cargarPadron({
      zip: Readable.from([zipDeLineas([linea([CONOCIDO]), ...RELLENO, linea([g.ruc ?? ""])])]),
      fechaDelPadron: haceDias(dia),
      base: {
        enTransaccion: (fn) =>
          deVerdad.enTransaccion((preguntar) =>
            fn(async (sql, params) => {
              if (sql.includes("empleo.padron_"))
                limites.push(
                  ...(await preguntar("select current_setting('statement_timeout') as t", [])),
                );
              return preguntar(sql, params);
            }),
          ),
      },
      conocidos: [CONOCIDO],
    });
    expect(limites).toEqual([{ t: "15min" }, { t: "15min" }, { t: "15min" }]);
  });

  it("RF-TAL-04: los mensajes no llevan RUC ni nombre", async () => {
    const g = await consultado();
    const lineas = [conNombre(g.ruc ?? "", "SECRETA INVENTADA SAC")];

    const bien = JSON.stringify(await cargar(lineas));
    const mal = await cargar([...lineas, "ROTA", "ROTA", "ROTA"]).catch((x: unknown) => x);

    for (const mensaje of [bien, String((mal as Error).message)]) {
      expect(mensaje).not.toMatch(/\d{11}/);
      expect(mensaje).not.toContain("SECRETA");
    }
    expect(mal).toBeInstanceOf(Error);
  });
});

describe("RF-TAL-04: la ficha pública muestra la razón social debajo del nombre", () => {
  it("RF-TAL-04: la ficha de una empresa muestra su razón social y la de una persona natural ningún nombre", async () => {
    const [empresa, persona] = [await negocio(e), await negocio(e, "personaNatural")];
    const [deEmpresa, dePersona] = [await avisoVisible(e, empresa), await avisoVisible(e, persona)];
    await cargar([
      conNombre(empresa.ruc ?? "", "CEVICHERÍA INVENTADA S.A.C."),
      conNombre(persona.ruc ?? "", "PERSONA INVENTADA DE PRUEBA"),
    ]);

    const f = await ficha(deEmpresa);
    expect(f.razon).toBe("CEVICHERÍA INVENTADA S.A.C.");
    expect(f.nombre).toBeTruthy();
    expect(await ficha(dePersona)).toEqual({ nombre: null, razon: null });
    // El aviso que se publica después la copia al salir.
    expect((await ficha(await avisoVisible(e, empresa))).razon).toBe("CEVICHERÍA INVENTADA S.A.C.");
  });

  it("RF-TAL-04: la carga cambia la razón social y la ficha publicada la muestra cambiada", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    await cargar([conNombre(g.ruc ?? "", "NOMBRE VIEJO S.A.C.")]);
    expect((await ficha(aviso)).razon).toBe("NOMBRE VIEJO S.A.C.");

    await cargar([conNombre(g.ruc ?? "", "NOMBRE NUEVO S.A.C.")]);

    expect((await ficha(aviso)).razon).toBe("NOMBRE NUEVO S.A.C.");
  });

  it("RF-TAL-04: la carga no toca un aviso cerrado: su última fecha decide cuándo se vacía", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const cerrado = await cerrarAviso(g, aviso);
    expect(cerrado.status, await cerrado.clone().text()).toBe(200);
    const fila = () =>
      e.dueno("select version, razon_social from empleo.aviso_publicado where id = $1", [aviso]);
    const antes = await fila();

    await cargar([conNombre(g.ruc ?? "", "CERRADA INVENTADA S.A.C.")]);

    expect(await fila()).toEqual(antes);
  });

  it("RF-TAL-04 y RF-TAL-23: el que se cerró para corregir vuelve con la razón social de hoy y deja de estar en corrección", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const cerrado = await cerrarAviso(g, aviso, { motivo: "corregir" });
    expect(cerrado.status, await cerrado.clone().text()).toBe(200);
    const fila = async () =>
      (
        await e.dueno(
          "select situacion, corregir_hasta is null as sin_plazo, razon_social from empleo.aviso_publicado where id = $1",
          [aviso],
        )
      )[0];
    expect(await fila()).toMatchObject({ situacion: "cerrado", sin_plazo: false });
    await cargar([conNombre(g.ruc ?? "", "CORREGIDA INVENTADA S.A.C.")]);

    const r = await g.n.pedir(`/api/talento/avisos/${aviso}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });

    expect(r.status, await r.clone().text()).toBe(200);
    expect(await fila()).toEqual({
      situacion: "visible",
      sin_plazo: true,
      razon_social: "CORREGIDA INVENTADA S.A.C.",
    });
  });
});
