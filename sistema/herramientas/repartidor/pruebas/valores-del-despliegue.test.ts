// Revisión adversaria de «La web se publica sola», solicitud 1 (T1 y T2). Falló con el commit 8e41ee89, y queda como prueba permanente.
//
// 03-nada-fijo-en-el-codigo.md, «Lo que sí va en el código»: los valores
// técnicos «van con nombre, en un solo archivo de configuración por módulo, no
// regados». El nombre del Worker ya tiene el suyo (DESPLIEGUE.nombre, y
// nombreDelWorker lo lee de lo publicado) y el dominio de Supabase también
// (SUPABASE.dominio, en herramientas/desplegar/supabase.ts, del que despliegue.ts
// ya arma la dirección de gestion). La solicitud los vuelve a escribir a mano:
// la expresión que lee el proyecto del sitio y su mensaje dicen «supabase.co», y
// el aviso de «no se pudo retirar» dice «coddvisor-app». Si cambia uno de los
// dos, esas líneas siguen diciendo el de antes y nadie lo ve.
//
// La guardia de valores fijos no los mira (no son de VF-01 a VF-07): esta prueba
// lee el código como lo lee la guardia, sin los comentarios.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { SUPABASE } from "../../desplegar/supabase.ts";
import { DESPLIEGUE, SISTEMA } from "../despliegue.ts";

const ARCHIVO = path.join(SISTEMA, "herramientas/repartidor/despliegue.ts");

/** Las líneas de código, sin las de comentario, con su número. */
function lineasDeCodigo(): Array<{ numero: number; texto: string }> {
  return readFileSync(ARCHIVO, "utf8").split("\n").map((texto, i) => ({ numero: i + 1, texto }))
    .filter(({ texto }) => !/^\s*(\/\/|\/\*\*?|\*)/.test(texto));
}

const escapar = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

describe("03, nada fijo (revisión adversaria): el nombre del Worker y el dominio de Supabase, una sola vez", () => {
  it("el dominio de Supabase no se escribe a mano en despliegue.ts: sale de SUPABASE.dominio", () => {
    // «supabase.co» o «supabase\.co», como se escribe dentro de una expresión.
    const aMano = new RegExp(escapar(SUPABASE.dominio).replace("\\.", "\\\\?\\."));
    const encontradas = lineasDeCodigo().filter(({ texto }) => aMano.test(texto)).map(({ numero }) => numero);
    assert.deepEqual(encontradas, [], `despliegue.ts escribe «${SUPABASE.dominio}» a mano en las líneas ${encontradas.join(", ")}`);
  });

  it("el nombre del Worker no se escribe a mano en despliegue.ts fuera de DESPLIEGUE.nombre", () => {
    const encontradas = lineasDeCodigo()
      .filter(({ texto }) => texto.includes(DESPLIEGUE.nombre) && !/^\s*nombre:\s*['"]/.test(texto))
      .map(({ numero }) => numero);
    assert.deepEqual(encontradas, [], `despliegue.ts escribe «${DESPLIEGUE.nombre}» a mano en las líneas ${encontradas.join(", ")}`);
  });
});
