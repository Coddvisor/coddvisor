// Mirar la pantalla mientras la página se vuelve a leer o pasa a otra. Lo
// comparten las pruebas de «una cosa a la vez»: el botón que se tocó sigue
// ocupado hasta que la pantalla muestra lo nuevo, y mientras tanto ni él ni
// los demás mandan otro pedido.
//
// La prueba retiene una lectura hasta soltarla: así mira la pantalla en ese
// momento sin depender de lo rápida que sea la máquina.
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Locator, type Page, type Route } from "@playwright/test";

/**
 * Retiene las lecturas (GET) cuya dirección calza con `patron` hasta
 * `soltar()`. `llego` se cumple con la primera: para entonces, la pantalla ya
 * hizo lo que hace antes de volver a leer. Lo que no es una lectura pasa.
 */
export async function retenerLaLectura(page: Page, patron: RegExp) {
  let avisar = () => {};
  const llego = new Promise<void>((listo) => {
    avisar = listo;
  });
  let soltar = () => {};
  const suelta = new Promise<void>((listo) => {
    soltar = listo;
  });
  await page.route(patron, async (ruta: Route) => {
    if (ruta.request().method() === "GET") {
      avisar();
      await suelta;
    }
    await ruta.fallback();
  });
  return { llego, soltar };
}

/**
 * Espera la página entera. Que se vea su título no lo dice: el de la portada
 * sale antes de que llegue nada (EX-20). Está entera cuando ya no dice que está
 * cargando y la barra de abajo no guarda sitio para lo que depende de la cuenta.
 */
export async function yaCargo(page: Page) {
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByText(texto("talento.cargando"), { exact: true })).toHaveCount(0);
  await expect(page.locator("[data-barra-de-abajo] > span[aria-hidden]")).toHaveCount(0);
}

/**
 * Cuántos botones con estos textos se pueden tocar ahora mismo. Se mira una
 * sola vez, sin esperar: es lo que hay en la pantalla en este momento.
 */
export const aLaMano = (donde: Page | Locator, claves: readonly string[]) =>
  Promise.all(
    claves.map((clave) =>
      donde.getByRole("button", { name: texto(clave), exact: true, disabled: false }).count(),
    ),
  );
