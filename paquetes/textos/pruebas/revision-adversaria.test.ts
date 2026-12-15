// Lo que la revisión adversaria de «La app arranca» (S2) demostró que se podía
// romper, ya arreglado y como prueba permanente. Cada prueba nombra el código que
// cumple: EX-19 (un solo formateador) y PL-04 (el dinero se muestra con los
// decimales de su moneda).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Dinero, dineroDesdeTexto, type Moneda, monedaDesdeCatalogo } from "@coddvisor/nucleo";
import { assert, describe, it } from "vitest";
import { crearCatalogo } from "../armar-catalogo.ts";
import { cualDia } from "../fechas.ts";
import { formatearImporte } from "../formato.ts";
import { leerFormatoDePais } from "../formato-de-pais.ts";

const base = (
  JSON.parse(readFileSync(join(import.meta.dirname, "../generado/formatos.json"), "utf8")) as {
    paises: Record<string, Record<string, unknown>>;
  }
).paises.PE as Record<string, unknown>;
const con = (cambio: Record<string, unknown>) => leerFormatoDePais({ ...base, ...cambio }, "xx");
const rechaza = (cambio: Record<string, unknown>) =>
  assert.throws(() => leerFormatoDePais({ ...base, ...cambio }, "xx"));

// La plantilla del Perú separa el símbolo con un espacio de no cortar.
const ESPACIO = "\u00a0";

const soles: Moneda = (() => {
  const r = monedaDesdeCatalogo("PEN", 2);
  if (!r.ok) assert.fail(r.error);
  return r.value;
})();
const cinco = (texto: string): Dinero => {
  const r = dineroDesdeTexto("PEN", texto);
  if (!r.ok) assert.fail(r.error);
  return r.value;
};

describe("EX-19: un formato de país mal escrito no se deja pasar", () => {
  it("EX-19: un negativo que se escribe igual que un positivo se rechaza", () => {
    rechaza({ importe: { positivo: "{simbolo} {numero}", negativo: "{simbolo} {numero}" } });
  });

  it("EX-19: una plantilla con {numero} o {simbolo} repetido se rechaza", () => {
    rechaza({
      importe: { positivo: "{simbolo} {numero} ({numero})", negativo: "-{simbolo} {numero}" },
    });
    rechaza({
      importe: { positivo: "{simbolo}{simbolo} {numero}", negativo: "-{simbolo} {numero}" },
    });
  });

  it("EX-19: un separador que es una cifra se rechaza (5.00 no puede verse 5050)", () => {
    rechaza({ separadorDecimal: "0" });
    rechaza({ separadorDeMiles: "1" });
    rechaza({ fecha: { orden: ["dia", "mes", "anio"], separador: "1" } });
  });
});

describe("PL-04: el símbolo de la moneda sale tal cual", () => {
  it("PL-04: un símbolo con «$$», «$&» o «$'» no se mezcla con la plantilla", () => {
    for (const simbolo of ["S$$", "$&", "$'", "R$"]) {
      const f = con({ simbolos: { PEN: simbolo } });
      assert.equal(formatearImporte(cinco("5.0000"), soles, f, "—"), `${simbolo}${ESPACIO}5.00`);
    }
  });
});

describe("EX-19: «Ayer» cuenta el día anterior también en años de dos cifras", () => {
  it("EX-19: el 2 de enero del año 50 tiene a «ayer» el 1 de enero del año 50", () => {
    assert.equal(cualDia("0050-01-01T12:00:00Z", "UTC", "0050-01-02T12:00:00Z"), "ayer");
    assert.equal(cualDia("0098-12-31T12:00:00Z", "UTC", "0099-01-01T12:00:00Z"), "ayer");
  });
});

describe("EX-19: el catálogo que se entrega a las pantallas no se cambia", () => {
  it("EX-19: todas() no deja que una pantalla cambie lo que ven las demás", () => {
    const catalogo = crearCatalogo([{ "formato.dato.falta": "—" }]);
    try {
      (catalogo.todas() as Record<string, string>)["formato.dato.falta"] = "X";
    } catch {
      // En modo estricto, escribir en un objeto congelado lanza: también vale.
    }
    assert.equal(catalogo.texto("formato.dato.falta"), "—");
  });
});
