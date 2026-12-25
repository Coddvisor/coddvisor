// RF-TAL-34: el texto de cada versión de la privacidad y de los términos queda
// congelado por su huella en el registro. Un texto que cambia sin subir su
// versión pondría a todas las aceptaciones viejas a decir otra cosa. La huella
// de la privacidad, que no entra a la base, la cuida solo esta prueba
// (decisión 4 del plan de R21).
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, assert, describe, it } from "vitest";
import { CARPETA_DE_DOCUMENTOS, leerDocumentos } from "../documentos.ts";
import { huellaDelTexto } from "../huella.ts";

const DE_PRUEBA = fileURLToPath(new URL("./documentos-de-prueba/", import.meta.url));

const copias: string[] = [];
afterEach(() => {
  for (const c of copias.splice(0)) rmSync(c, { recursive: true, force: true });
});

interface Fila {
  documento: string;
  numero: number;
  rigeDesde: string;
  deFondo: boolean;
  queCambio?: string;
}

/** Una copia de los documentos de prueba, con su registro cambiado. */
function copia(cambiar: (filas: Fila[]) => void = () => {}): string {
  const carpeta = mkdtempSync(join(tmpdir(), "documentos-"));
  copias.push(carpeta);
  cpSync(DE_PRUEBA, carpeta, { recursive: true });
  const registro = join(carpeta, "registro.json");
  const filas = JSON.parse(readFileSync(registro, "utf8")) as Fila[];
  cambiar(filas);
  writeFileSync(registro, JSON.stringify(filas));
  return carpeta;
}

describe("RF-TAL-34: los documentos legales están congelados", () => {
  it("RF-TAL-34: cada documento da la huella de su registro", () => {
    const leidos = leerDocumentos(DE_PRUEBA);
    assert.lengthOf(leidos, 4);
    for (const d of leidos) assert.strictEqual(huellaDelTexto(d.texto), d.huella);
  });

  it("RF-TAL-34: los textos bajan con el fin de línea de su huella, también en Windows", () => {
    for (const carpeta of [DE_PRUEBA, CARPETA_DE_DOCUMENTOS]) {
      // git responde por la regla aunque el archivo todavía no exista.
      const regla = execFileSync(
        "git",
        ["check-attr", "eol", "--", join(carpeta, "es-PE/privacidad/1.md")],
        { cwd: carpeta, encoding: "utf8" },
      );
      assert.match(regla, /eol: lf/);
    }
  });

  it("RF-TAL-34: el registro real se lee entero", () => {
    assert.isArray(leerDocumentos(CARPETA_DE_DOCUMENTOS));
  });

  it("RF-TAL-34: un texto que cambió sin subir su versión hace fallar", () => {
    const carpeta = copia();
    writeFileSync(join(carpeta, "es-PE/terminos-negocio/1.md"), "Otro texto.\n");
    assert.throws(() => leerDocumentos(carpeta), /terminos-negocio.*huella/s);
  });

  it("RF-TAL-34: un documento que nadie registró hace fallar", () => {
    const carpeta = copia();
    writeFileSync(join(carpeta, "es-PE/terminos-negocio/2.md"), "Sin registrar.\n");
    assert.throws(() => leerDocumentos(carpeta), /terminos-negocio.*2\.md/s);
  });

  it("RF-TAL-34: la versión 1 de cada serie es de fondo", () => {
    const carpeta = copia((f) => {
      (f[0] as Fila).deFondo = false;
    });
    assert.throws(() => leerDocumentos(carpeta), /de fondo/);
  });

  it("RF-TAL-34: cada serie va de la 1 en adelante, sin saltos, y cada versión rige después", () => {
    const salto = copia((f) => f.splice(0, 1));
    assert.throws(() => leerDocumentos(salto), /privacidad/);
    const atras = copia((f) => {
      (f[1] as Fila).rigeDesde = "2026-11-01T00:00:00-05:00";
    });
    assert.throws(() => leerDocumentos(atras), /después/);
  });

  it("RF-TAL-34: la fecha desde la que rige lleva su hora y su huso", () => {
    const carpeta = copia((f) => {
      (f[0] as Fila).rigeDesde = "2026-12-01";
    });
    assert.throws(() => leerDocumentos(carpeta), /rigeDesde/);
  });

  it("RF-TAL-34: un cambio de fondo posterior a la 1 dice la clave de qué cambió", () => {
    const carpeta = copia((f) => {
      delete (f[1] as Fila).queCambio;
    });
    assert.throws(() => leerDocumentos(carpeta), /queCambio/);
  });
});
