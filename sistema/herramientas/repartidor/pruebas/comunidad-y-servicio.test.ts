// El Worker y el servicio dicen lo mismo de la comunidad: son dos programas que
// se despliegan aparte, y ninguno importa al otro (capas.json). Si uno cambia un
// nombre y el otro no, la comunidad deja de llegar a sus páginas, o la memoria de
// Cloudflare arma una página por cada enlace compartido. Esta prueba, fuera del
// producto, los pone lado a lado.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CAMINO_DE_BUSCAR, LIMITES_DEL_REPARTIDOR, PARAMETROS_DE_LA_COMUNIDAD, PREFIJO_DE_LA_COMUNIDAD as PREFIJO_DEL_WORKER,
} from "../../../aplicaciones/repartidor/publico.ts";
import { CAMINOS, PARAMETROS } from "../../../aplicaciones/servicio/comunidad/paginas.ts";
import { LIMITES_DE_LAS_PAGINAS, PREFIJO_DE_LA_COMUNIDAD as PREFIJO_DEL_SERVICIO } from "../../../aplicaciones/servicio/comunidad/rutas.ts";

describe("el Worker y el servicio, de acuerdo en la comunidad", () => {
  it("el camino con que el Worker le pasa la comunidad a la función es el que atiende el servicio", () => {
    assert.equal(PREFIJO_DEL_WORKER, PREFIJO_DEL_SERVICIO);
  });

  it("de la consulta, el Worker deja pasar justo lo que leen las páginas: ni menos (se romperían) ni más (saltaría la memoria)", () => {
    assert.deepEqual([...PARAMETROS_DE_LA_COMUNIDAD].sort(), Object.values(PARAMETROS).sort());
  });

  it("la búsqueda que frena el Worker es la del servicio", () => {
    assert.equal(CAMINO_DE_BUSCAR, CAMINOS.buscar);
  });

  it("lo que el servicio pide guardar cabe en lo más que guarda el Worker", () => {
    assert.ok(LIMITES_DE_LAS_PAGINAS.guardarEnCloudflareS <= LIMITES_DEL_REPARTIDOR.guardarComoMuchoS);
  });
});
