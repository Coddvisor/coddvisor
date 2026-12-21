// La web no lleva Zod (RF-TAL-27): es casi la mitad de lo que bajaba el
// celular y la web solo necesita unos límites. Zod entra de rebote, así que se
// revisa lo que la web construida lleva dentro, no lo que sus archivos escriben.
import { describe, expect, it } from "vitest";
import { porDondeEntroZod, zodEnLaWeb } from "../herramientas/zod-en-la-web.ts";

/**
 * Construir la web tardó de 2 a 26 s con la máquina cargada y vitest da 5 s por
 * defecto. Si este tiempo se agota, la falla dice que se agotó el tiempo, no que
 * entró Zod: se sube aquí, en una solicitud a la vista (plan de R23, decisión 3).
 */
const TIEMPO_MAXIMO_DE_CONSTRUCCION = 120_000;

describe("RF-TAL-27: la web sin Zod", () => {
  it(
    "RF-TAL-27: lo que baja el celular no lleva Zod, y si lo lleva se dice por dónde entró",
    async () => {
      const entradas = await zodEnLaWeb();
      expect(entradas, porDondeEntroZod(entradas)).toEqual([]);
    },
    TIEMPO_MAXIMO_DE_CONSTRUCCION,
  );

  it(
    "RF-TAL-27: una web que importa un esquema hace que la guardia diga el contrato",
    async () => {
      const entradas = await zodEnLaWeb(
        'import { Aviso } from "@coddvisor/empleo/contratos";\nObject.assign(globalThis, { Aviso });\n',
      );
      const delAviso = entradas.find((e) =>
        e.porDonde.endsWith("modulos/empleo/contratos/aviso.ts"),
      );
      expect(delAviso?.paquetes).toContain("@hono/zod-openapi");
      expect(delAviso?.desde).toEqual(["src/entrada-de-la-guardia.ts"]);
      expect(porDondeEntroZod(entradas)).toContain("modulos/empleo/contratos/aviso.ts");
    },
    TIEMPO_MAXIMO_DE_CONSTRUCCION,
  );

  // vitest corre con NODE_ENV en «test» y Vite, con ese valor, armaría la web de
  // desarrollo: lo que solo entra en la que se publica pasaría sin verse.
  it(
    "RF-TAL-27: la guardia construye la web que se publica y ve lo que solo entra ahí",
    async () => {
      const antes = process.env.NODE_ENV;
      const entradas = await zodEnLaWeb(
        "Object.assign(globalThis, { web: true });\n" +
          "if (import.meta.env.PROD) {\n" +
          '  void import("@coddvisor/empleo/contratos").then(({ Aviso }) => Object.assign(globalThis, { Aviso }));\n' +
          "}\n",
      );
      expect(entradas.map((e) => e.porDonde).join()).toContain("modulos/empleo/contratos/aviso.ts");
      expect(process.env.NODE_ENV).toBe(antes);
    },
    TIEMPO_MAXIMO_DE_CONSTRUCCION,
  );
});
