// RF-TAL-07 y RF-TAL-03: lo que empleo calcula sin la base. El cursor de la
// lista pública se lee solo si es suyo, y el monto sale con los decimales de
// su moneda, sin pasar por un número de coma flotante.
import { describe, expect, it } from "vitest";
import { conDecimales, cursorDe, leerCursor } from "../servidor/rutas.ts";

describe("RF-TAL-07: el cursor de la lista pública", () => {
  it("RF-TAL-07: un cursor se lee de vuelta, y uno ajeno o roto no", () => {
    const id = "0190f0a4-6a4b-7c3d-8e9f-0123456789ab";
    const c = cursorDe("2026-12-07T15:04:05.123456Z", id);
    expect(leerCursor(c)).toEqual({ publicadoEn: "2026-12-07T15:04:05.123456Z", id });
    expect(leerCursor("basura")).toBeNull();
    expect(leerCursor(Buffer.from("no-es-fecha|x").toString("base64url"))).toBeNull();
    expect(
      leerCursor(Buffer.from(`2026-12-07T00:00:00Z|${id}|mas`).toString("base64url")),
    ).toBeNull();
    expect(
      leerCursor(Buffer.from("2026-12-07T00:00:00Z|'; drop table x").toString("base64url")),
    ).toBeNull();
  });
});

describe("RF-TAL-03: el sueldo con los decimales de su moneda", () => {
  it("RF-TAL-03: el monto de la base sale exacto, con los decimales de la moneda", () => {
    expect(conDecimales("1300.0000", 2)).toBe("1300.00");
    expect(conDecimales("37.6700", 2)).toBe("37.67");
    expect(conDecimales("1300", 2)).toBe("1300.00");
    expect(conDecimales("1300.5000", 0)).toBe("1300");
    expect(conDecimales(null, 2)).toBeNull();
  });
});
