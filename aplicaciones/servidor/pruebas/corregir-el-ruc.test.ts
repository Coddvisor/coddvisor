// RF-TAL-02 (R29 de Talento, T6): corregir el RUC por la ruta. La regla de la
// base (quién, cuándo y qué deja de valer) se prueba en PostgreSQL, en
// carreras/corregir-el-ruc.test.ts; aquí, lo que ve quien pide.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

const corregir = (g: Negocio, identificadorTributario: string) =>
  g.n.pedir("/api/negocio/identificador", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID(), identificadorTributario }),
  });

const sePuede = async (g: Negocio) =>
  (
    (await (await g.n.pedir("/api/negocio/identificador")).json()) as {
      sePuedeCorregir: boolean;
    }
  ).sePuedeCorregir;

const avisoDeCaja = (g: Negocio, id: string) => ({
  id,
  opId: crypto.randomUUID(),
  establecimientoId: g.localId,
  oficio: "caja",
  puesto: "Cajera o cajero",
  tareas: "Cobrar y cuadrar la caja.",
  pideExperiencia: false,
  opciones: [
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ],
});

const rucDe = async (g: Negocio) =>
  (
    await e.dueno<{ ruc: string }>(
      "select identificador_tributario as ruc from nucleo.empresa where tenant_id = $1",
      [g.negocioId],
    )
  )[0]?.ruc;

describe("RF-TAL-02: corregir mi RUC por el servidor", () => {
  it("RF-TAL-02: corrige y queda limpio, sin espacios ni guiones", async () => {
    const g = await negocio(e);
    const nuevo = rucDePrueba();

    const r = await corregir(g, ` ${nuevo.slice(0, 2)}-${nuevo.slice(2)} `);

    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toEqual({ identificadorTributario: nuevo });
    expect(await rucDe(g)).toBe(nuevo);
  });

  it("RF-TAL-02: un RUC mal escrito se rechaza igual que al abrir", async () => {
    const g = await negocio(e);

    const r = await corregir(g, "20131312956");

    expect(r.status).toBe(422);
    expect(await r.json()).toEqual({
      type: "about:blank",
      title: "identidad.errores.ruc_mal_escrito",
      status: 422,
      clave: "identidad.errores.ruc_mal_escrito",
      detalle: ["ruc"],
    });
    expect(await rucDe(g)).toBe(g.ruc);
  });

  it("RF-TAL-02: se puede corregir sin avisos enviados, y con uno ya no", async () => {
    const g = await negocio(e);
    expect(await sePuede(g)).toBe(true);
    await avisoVisible(e, g);

    expect(await sePuede(g)).toBe(false);
    const r = await corregir(g, rucDePrueba());
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.ruc_ya_no_se_corrige");
    expect(await rucDe(g)).toBe(g.ruc);
  });

  it("RF-TAL-02: al RUC de otro negocio responde como al registrar", async () => {
    const [g, otro] = [await negocio(e), await negocio(e)];

    const r = await corregir(g, otro.ruc ?? "");

    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("identidad.errores.identificador_con_otro_negocio");
  });

  it("RF-TAL-02: a quien no es la dueña principal no se le ofrece ni se le permite", async () => {
    const g = await negocio(e);
    const encargada = await integrante(e, g, "encargado");

    expect(await sePuede(encargada)).toBe(false);
    const r = await corregir(encargada, rucDePrueba());
    expect(r.status).toBe(403);
    expect(await rucDe(g)).toBe(g.ruc);
  });
  it("RF-TAL-04: con un RUC que no está en la lista, publicar dice que lo revise y se puede corregir", async () => {
    const g = await negocio(e);
    // Como un RUC guardado mal antes de que se revisara al registrar.
    await e.dueno(
      "update nucleo.empresa set identificador_tributario = '20000000000' where tenant_id = $1",
      [g.negocioId],
    );
    const id = crypto.randomUUID();
    const guardado = await g.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify(avisoDeCaja(g, id)),
    });
    expect(guardado.status, await guardado.clone().text()).toBe(201);

    const r = await g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });

    expect(r.status).toBe(422);
    expect((await problema(r)).clave).toBe("talento.errores.ruc_no_encontrado");
    expect(await sePuede(g)).toBe(true);
  });
});
