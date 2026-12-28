// Arreglo de Talento (RF-TAL-09, RF-TAL-14): con el proceso detenido y la ficha
// abierta, aceptar no dice que la entrevista no existe.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { texto } from "@coddvisor/textos";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  aceptar,
  cancelarDelNegocio,
  cancelarMia,
  miEntrevista,
  postulacionCon,
  propuesta,
} from "./entrevistas-apoyo.ts";
import { type Escenario, escenarioEnPGlite, problema } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

describe("RF-TAL-09 y RF-TAL-14: aceptar con el proceso detenido", () => {
  it("RF-TAL-14: la persona lee que por ahora no puede aceptar; un extraño, que no la encontramos", async () => {
    const { g, p, id, aviso } = await postulacionCon(e);
    const entrevista = await propuesta(g, id);
    const vista = await miEntrevista(p, id);
    const extrano = await postulacionCon(e);
    await e.dueno(
      `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
         select nucleo.uuid_nuevo(), d.negocio_id, d.aviso_publicado_id, 'aviso_retirado'
           from control.aviso_publicado_de d where d.aviso_publicado_id = $1`,
      [aviso],
    );
    const r = await aceptar(p, entrevista, vista?.version ?? 0);
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.entrevista.proceso_detenido");

    const ajena = await aceptar(extrano.p, entrevista, vista?.version ?? 0);
    expect(ajena.status).toBe(404);
    expect((await problema(ajena)).clave).toBe("talento.errores.entrevista_no_encontrada");
  });
});

const detener = (aviso: string) =>
  e.dueno(
    `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
       select nucleo.uuid_nuevo(), d.negocio_id, d.aviso_publicado_id, 'aviso_retirado'
         from control.aviso_publicado_de d where d.aviso_publicado_id = $1`,
    [aviso],
  );

describe("RF-TAL-09 y RF-TAL-14: lo que se lee al aceptar lo que ya no se puede", () => {
  // Un aviso detenido queda en la cola del equipo y el siguiente ya no se aprueba: cola nueva,
  // y la prueba que detiene va al final.
  beforeAll(async () => {
    e = await escenarioEnPGlite(google);
  });

  it("RF-TAL-14: con la hora pasada, el aviso no dice que no se cancela, porque sí se cancela", async () => {
    const { g, p, id } = await postulacionCon(e);
    const entrevista = await propuesta(g, id);
    await e.dueno(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour' where id = $1",
      [entrevista],
    );
    const vista = await miEntrevista(p, id);
    const r = await aceptar(p, entrevista, vista?.version ?? 0);
    expect(r.status).toBe(422);
    expect(texto((await problema(r)).clave)).not.toContain("cancelar");
    const c = await cancelarMia(p, entrevista, vista?.version ?? 0);
    expect(c.status, await c.clone().text()).toBe(200);
  });

  it("RF-TAL-14: el negocio la canceló y el proceso se detuvo: la entrevista cambió", async () => {
    const { g, p, id, aviso } = await postulacionCon(e);
    const entrevista = await propuesta(g, id);
    const vista = await miEntrevista(p, id);
    const c = await cancelarDelNegocio(g, entrevista, vista?.version ?? 0);
    expect(c.status, await c.clone().text()).toBe(200);
    await detener(aviso);
    const r = await aceptar(p, entrevista, vista?.version ?? 0);
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.entrevista_cambio");
  });
});
