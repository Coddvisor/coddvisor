import { assert, describe, it } from "vitest";
import { grupoPedido, vioElGrupo, vueltaAMisAvisos } from "./vuelta-a-mis-avisos.ts";

describe("RF-TAL-51: el filtro de Mis avisos en la dirección", () => {
  it("RF-TAL-51: vale uno de los cuatro; cualquier otra cosa es como si no viniera", () => {
    for (const g of ["abiertos", "por_vencer", "cerrados", "todos"] as const)
      assert.strictEqual(grupoPedido(g), g);
    for (const otro of [undefined, null, "", "otro", "Abiertos", 1, ["todos"]])
      assert.isUndefined(grupoPedido(otro), JSON.stringify(otro));
  });

  it("RF-TAL-51: desde un aviso se vuelve al filtro que se tenía, y sin uno, a Mis avisos", () => {
    assert.strictEqual(vueltaAMisAvisos(), "/avisos");
    vioElGrupo("cerrados");
    assert.strictEqual(vueltaAMisAvisos(), "/avisos?grupo=cerrados");
    vioElGrupo(undefined);
    assert.strictEqual(vueltaAMisAvisos(), "/avisos");
  });
});
