// Un acuerdo con el sitio (herramientas/acuerdos-con-el-sitio.mjs): el armado del
// repartidor lee el proyecto de la base del sitio de servidor/supabase.js de
// Coddvisor/web, para negarse a encender la web nueva con la función de ese
// proyecto (RNF-SEG-06). Si el sitio mueve o cambia ese archivo, esta prueba lo
// dice en la revisión «Acuerdos con el sistema» del sitio, antes de que el
// armado deje de poder encender.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
// @ts-expect-error: la herramienta es JavaScript y no declara tipos.
import { carpetaDelSitio as carpetaSinTipos } from "../../sitio.mjs";
import { FORMA_DEL_PROYECTO } from "../../desplegar/supabase.ts";
import { ARCHIVO_DEL_PROYECTO_DEL_SITIO, proyectoDelSitio } from "../despliegue.ts";

const carpetaDelSitio = carpetaSinTipos as (...partes: string[]) => string;

describe("RNF-SEG-06: el proyecto de la base del sitio", () => {
  it("RNF-SEG-06: se lee de la copia del sitio, y tiene la forma de un proyecto de Supabase", () => {
    const proyecto = proyectoDelSitio(readFileSync(carpetaDelSitio(ARCHIVO_DEL_PROYECTO_DEL_SITIO), "utf8"));
    assert.match(proyecto, FORMA_DEL_PROYECTO);
  });
});
