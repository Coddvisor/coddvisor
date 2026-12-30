// El aviso que Mi negocio muestra como sale en la lista (RF-TAL-54, R46): el último publicado que sigue a la vista.
import type { AvisoEnMisAvisos } from "@coddvisor/empleo/contratos";
import { assert, describe, it } from "vitest";
import { ultimoALaVista } from "./avisos-del-negocio.ts";

const aviso = (id: string, cambios: Partial<AvisoEnMisAvisos>) =>
  ({
    id,
    situacion: "publicado",
    vencido: false,
    publicadoEn: "2026-12-01T10:00:00Z",
    ...cambios,
  }) as AvisoEnMisAvisos;

describe("el último aviso a la vista", () => {
  it("RF-TAL-54: de varios a la vista, el último publicado, no el último creado", () => {
    const lista = [
      aviso("creado-despues", { publicadoEn: "2026-12-10T10:00:00Z" }),
      aviso("publicado-despues", { publicadoEn: "2026-12-20T10:00:00Z" }),
    ];
    assert.strictEqual(ultimoALaVista(lista)?.id, "publicado-despues");
  });

  it("RF-TAL-54: un borrador, un pausado, uno en revisión, uno vencido o uno cerrado no salen", () => {
    const nuevo = "2026-12-28T10:00:00Z";
    const lista = [
      aviso("borrador", { situacion: "borrador", publicadoEn: null }),
      aviso("en-revision", { situacion: "en_revision", publicadoEn: null }),
      aviso("pausado", { situacion: "pausado", publicadoEn: nuevo }),
      aviso("cerrado", { situacion: "cerrado", publicadoEn: nuevo }),
      aviso("vencido", { vencido: true, publicadoEn: nuevo }),
    ];
    assert.isNull(ultimoALaVista(lista));
    assert.strictEqual(ultimoALaVista([...lista, aviso("a-la-vista", {})])?.id, "a-la-vista");
  });
});
