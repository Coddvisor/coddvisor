// La versión del aviso de privacidad que anota el servicio al crear una cuenta
// es la misma que muestra la página (privacidad.version del catálogo). Si el
// aviso cambia y esta copia no, las cuentas nuevas guardarían una versión que
// nadie vio.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { AVISO_DE_PRIVACIDAD } from "../aviso.ts";

const SISTEMA = fileURLToPath(new URL("../../../", import.meta.url));
const archivo = path.join(SISTEMA, "diseno/textos", `${AVISO_DE_PRIVACIDAD.idioma}.json`);

describe("la versión del aviso de privacidad", () => {
  it("el catálogo de su idioma existe y dice la misma versión que anota el servicio", () => {
    assert.ok(existsSync(archivo), archivo);
    const catalogo = JSON.parse(readFileSync(archivo, "utf8")) as Record<string, string>;
    assert.equal(AVISO_DE_PRIVACIDAD.version, catalogo["privacidad.version"]);
  });

  it("tiene la forma de la base (control.cuenta.aviso_version) y del sitio", () => {
    assert.match(AVISO_DE_PRIVACIDAD.version, /^[0-9]{4}-[0-9]{2}-[0-9]{2}([.][0-9]+)?$/);
  });
});
