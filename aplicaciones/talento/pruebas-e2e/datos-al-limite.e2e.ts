// Los datos al límite (EX-18): con lo más largo que el servidor acepta, nada se sale de su caja ni se
// parte donde no debe, a 360 y a 1280 px. Por ahora, Mis avisos; cada pantalla suma aquí su caso.
import { texto } from "@coddvisor/textos";
import { expect, test } from "@playwright/test";
import { puesto, SITUACIONES, verMisAvisos } from "./avisos-simulados.ts";

/** El puesto más largo que acepta el aviso: 120 caracteres. */
const PUESTO_LARGO =
  "Ayudante de cocina y atención al público para el turno de la mañana en el local del centro, con ganas de aprender".padEnd(
    120,
    "a",
  );
const puestoAlLimite = (s: string) => (s === "publicado" ? PUESTO_LARGO : puesto(s));

for (const ancho of [360, 1280]) {
  // Falla esperada (T67): hoy «En revisión» y «No publicado» se parten en dos renglones. La quita el
  // arreglo de la tabla.
  test.fail(
    `RF-TAL-18, EX-18: Mis avisos con un puesto de 120 caracteres, a ${ancho} px`,
    async ({ page }) => {
      expect(PUESTO_LARGO).toHaveLength(120);
      await page.setViewportSize({ width: ancho, height: 800 });
      await verMisAvisos(page, ["talento.publicar_avisos"], puestoAlLimite);

      // La página no se desliza de lado, y la tabla cabe en su caja: no hay nada que correr.
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        ancho,
      );
      const caja = page.getByRole("region", { name: texto("talento.avisos.titulo") });
      expect(await caja.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);

      // El puesto baja de renglón sin salirse de su celda.
      const celda = page.getByRole("rowheader").filter({ hasText: PUESTO_LARGO });
      const enlace = celda.getByRole("link");
      const c = await celda.boundingBox();
      const e = await enlace.boundingBox();
      expect(e && c && e.x >= c.x && e.x + e.width <= c.x + c.width + 0.5).toBe(true);

      // En el teléfono, el nombre de la fila no se angosta más que su mínimo (6,5 rem), aunque un estado
      // baje de renglón para dejarle el ancho.
      if (ancho === 360) {
        expect(c?.width ?? 0).toBeGreaterThanOrEqual(104);
        return;
      }
      // Donde sobra ancho, cada estado va en un solo renglón: todas las pastillas miden lo mismo de alto.
      const altos = new Set<number>();
      for (const s of SITUACIONES) {
        const estado = page
          .getByRole("row")
          .filter({ hasText: puestoAlLimite(s) })
          .getByText(texto(`talento.situaciones.${s}`), { exact: true });
        altos.add(Math.round((await estado.boundingBox())?.height ?? 0));
      }
      expect([...altos], "el alto de las pastillas").toHaveLength(1);
    },
  );
}
