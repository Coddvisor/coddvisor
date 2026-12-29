import type { Cola } from "@coddvisor/empleo/contratos";
import { describe, expect, it } from "vitest";
import { enOrden } from "./cola-en-orden.ts";

const caso = (id: string, entroEn: string, reportes = 0): Cola["casos"][number] => ({
  id,
  motivoDeEntrada: reportes ? "reporte" : "primer_aviso",
  puesto: "Ayudante",
  distrito: "Lince",
  entroEn,
  reportes,
});
const mensaje = (id: string, enviadoEn: string) => ({ id, asunto: "una_consulta", enviadoEn });
const ids = (c: Cola) =>
  enOrden(c).map((f) =>
    f.que === "caso" ? f.caso.id : f.que === "ficha" ? f.cambio.id : f.mensaje.id,
  );

describe("RF-TAL-47: el orden de la cola del equipo", () => {
  it("RF-TAL-47, RF-TAL-17: los reportes primero, como vienen; después, avisos y mensajes del más antiguo al más nuevo", () => {
    expect(
      ids({
        casos: [
          caso("grave", "2026-12-23T10:00:00.000Z", 1),
          caso("leve", "2026-12-20T10:00:00.000Z", 3),
          caso("aviso", "2026-12-22T10:00:00.000Z"),
        ],
        mensajes: [
          mensaje("viejo", "2026-12-21T10:00:00.000Z"),
          mensaje("nuevo", "2026-12-23T09:00:00.000Z"),
        ],
      }),
    ).toEqual(["grave", "leve", "viejo", "aviso", "nuevo"]);
  });

  it("RF-TAL-54: un cambio de nombre o de frase espera con los demás, según cuándo entró", () => {
    const cambio = { cambiaNombre: true, cambiaFrase: false };
    expect(
      ids({
        casos: [caso("aviso", "2026-12-22T10:00:00.000Z")],
        mensajes: [mensaje("mensaje", "2026-12-24T10:00:00.000Z")],
        cambiosDeFicha: [{ id: "ficha", entroEn: "2026-12-23T10:00:00.000Z", ...cambio }],
      }),
    ).toEqual(["aviso", "ficha", "mensaje"]);
  });

  it("RF-TAL-47: un servidor de antes, sin mensajes, muestra sus casos", () => {
    expect(ids({ casos: [caso("aviso", "2026-12-22T10:00:00.000Z")] })).toEqual(["aviso"]);
  });
});
