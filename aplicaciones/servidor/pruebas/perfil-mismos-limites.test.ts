// RF-TAL-08: el contrato del perfil y la base dicen los mismos límites
// (LIMITES_DEL_PERFIL). Lo que el contrato y la pantalla aceptan, la base lo
// guarda; lo que la base rechaza, el contrato ya lo rechazó (revisión adversaria de R3).
import { LIMITES_DEL_PERFIL, PerfilParaGuardar } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  entrar,
  escenarioEnPGlite,
  guardarPerfil,
  PERFIL_COMPLETO,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

describe("RF-TAL-08: el perfil acepta en la base lo mismo que en el contrato", () => {
  it.each([500, 501])(
    "RF-TAL-08: una experiencia de %i caracteres: el contrato y la base dicen lo mismo",
    async (largo) => {
      const experiencia = "a".repeat(largo);
      const cuerpo = { ...PERFIL_COMPLETO, experiencia, opId: crypto.randomUUID(), version: null };
      const e = await escenarioEnPGlite(google);
      const p = await entrar(e);
      const r = await guardarPerfil(p, { ...PERFIL_COMPLETO, experiencia });
      expect(r.status === 200, await r.clone().text()).toBe(
        PerfilParaGuardar.safeParse(cuerpo).success,
      );
      expect(r.status === 200).toBe(largo <= LIMITES_DEL_PERFIL.experiencia);
    },
  );

  it("RF-TAL-08: el contrato rechaza un oficio repetido", () => {
    const cuerpo = {
      ...PERFIL_COMPLETO,
      oficios: ["cocina", "cocina"],
      opId: crypto.randomUUID(),
      version: null,
    };
    expect(PerfilParaGuardar.safeParse(cuerpo).success).toBe(false);
  });

  it("RF-TAL-08: once oficios, válidos para el contrato, se guardan o el contrato los rechaza", async () => {
    const oficios = Array.from({ length: 11 }, () => "cocina");
    const cuerpo = { ...PERFIL_COMPLETO, oficios, opId: crypto.randomUUID(), version: null };
    const e = await escenarioEnPGlite(google);
    const p = await entrar(e);
    const r = await guardarPerfil(p, { ...PERFIL_COMPLETO, oficios });
    // O los dos lo aceptan, o los dos lo rechazan.
    expect(r.status === 200, await r.clone().text()).toBe(
      PerfilParaGuardar.safeParse(cuerpo).success,
    );
  });
});
