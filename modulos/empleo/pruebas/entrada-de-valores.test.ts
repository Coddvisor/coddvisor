// RF-TAL-27: la entrada sin Zod. La web toma de aquí los límites que antes le
// llegaban con los contratos, que arman sus esquemas al cargarse. Los esquemas
// leen de la misma entrada, así cada límite sigue escrito en un solo lugar.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as contratos from "../contratos/publico.ts";

// El nombre va en una variable para que la prueba compile antes de que la
// entrada exista, y la pida por el paquete, como la web.
const ENTRADA: string = "@coddvisor/empleo/contratos/valores";

describe("RF-TAL-27: la entrada de empleo sin Zod", () => {
  it("RF-TAL-27: se llega por el nombre del paquete y trae los valores de la web", async () => {
    const valores = (await import(ENTRADA)) as Record<string, unknown>;
    expect(Object.keys(valores).sort()).toEqual([
      "CELULAR",
      "CLAVE_DEL_MOTIVO_DE_ENTRADA",
      "ETAPAS_DE_POSTULACION",
      "HORAS_DE_UN_DIA",
      "HORA_DE_ENTREVISTA",
      "LARGO_DEL_MENSAJE",
      "LIMITES_DEL_PERFIL",
      "LIMITES_DE_OPCION",
      "MODALIDADES_DE_ENTREVISTA",
      "MOTIVOS_DE_ENTRADA",
      "SIN_EXPERIENCIA",
      "SITUACIONES_DEL_IDENTIFICADOR",
      "esModalidadDeEntrevista",
      "horasCabenEnLosDias",
    ]);
  });

  it("RF-TAL-27: cada nombre es el mismo valor que dan los contratos", async () => {
    const valores = (await import(ENTRADA)) as Record<string, unknown>;
    const todos = contratos as Record<string, unknown>;
    for (const [nombre, valor] of Object.entries(valores))
      expect(todos[nombre], nombre).toBe(valor);
  });

  it("RF-TAL-27: valores.ts no importa nada", () => {
    const fuente = readFileSync(new URL("../contratos/valores.ts", import.meta.url), "utf8");
    const sinComentarios = fuente.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
    expect(sinComentarios).not.toMatch(/\bimport\b|\bfrom\s*["']/);
  });
});
