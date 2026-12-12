// EX-08: el escenario con el que se mira la web con datos de verdad. Esta prueba lo siembra por las rutas de
// siempre y comprueba que quedó todo: el aviso de 120 caracteres con varias opciones, una postulación en cada
// situación, una entrevista aceptada y una conversación.
import { expect, test } from "@playwright/test";
import { api, entrarComo, otraPagina, PUESTO_LARGO, sembrarEscenario } from "./escenario.ts";

test("RF-TAL-12 y EX-08: el escenario deja el aviso largo, una postulación en cada situación, la entrevista aceptada y la conversación", async ({
  browser,
  page,
}) => {
  test.setTimeout(240_000);
  const e = await sembrarEscenario(browser, page);

  // El aviso: 120 caracteres justos y varias opciones, a la vista de cualquiera.
  expect(PUESTO_LARGO).toHaveLength(120);
  const publico = await api<{ puesto: string; opciones: unknown[] }>(
    page,
    `/api/talento/publico/avisos/${e.aviso}`,
  );
  expect(publico.estado).toBe(200);
  expect(publico.datos.puesto).toBe(e.puesto);
  expect(publico.datos.opciones).toHaveLength(e.opciones);
  expect(e.opciones).toBeGreaterThanOrEqual(3);

  // Lo que ve cada persona: su situación de hoy.
  const situaciones = {
    enviada: e.postulaciones.enviada,
    me_interesa: e.postulaciones.meInteresa,
    para_la_proxima: e.postulaciones.paraLaProxima,
    esta_vez_no: e.postulaciones.estaVezNo,
    retirada: e.postulaciones.retirada,
  };
  for (const [situacion, { persona, id }] of Object.entries(situaciones)) {
    const otra = await otraPagina(browser);
    await entrarComo(otra, persona);
    const suya = await api<{
      situacion: string;
      entrevista: { situacion: string } | null;
    }>(otra, `/api/talento/mis-postulaciones/${id}`);
    expect(suya.datos.situacion, `la postulación de ${persona.name}`).toBe(situacion);
    if (situacion === "me_interesa") {
      // La entrevista aceptada y la conversación de dos mensajes.
      expect(suya.datos.entrevista?.situacion).toBe("aceptada");
      const mensajes = await api<{ mensajes: unknown[] }>(
        otra,
        `/api/talento/mis-postulaciones/${id}/mensajes`,
      );
      expect(mensajes.datos.mensajes).toHaveLength(2);
    }
    await otra.context().close();
  }
});
