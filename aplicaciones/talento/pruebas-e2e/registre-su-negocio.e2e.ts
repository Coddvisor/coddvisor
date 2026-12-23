// Registre su negocio como lo hace quien nunca lo hizo (R36, T12): en el teléfono, con el teclado abierto, dejando
// datos sin llenar y con un RUC que ya tiene negocio (RF-TAL-02). La vista previa sigue lo que escribe y dice lo
// mismo que dirá el aviso (RF-TAL-07). Cómo se arma la pantalla lo mide cinco-pantallas.e2e.ts.
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { expect, type Page, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisarConAxe } from "./revisar.ts";

/** Un teléfono con el teclado abierto: queda poco más de la mitad de la pantalla. */
const CON_TECLADO = { width: 375, height: 440 };
const NOMBRE = "Bodega de Prueba";

const campo = (page: Page, clave: string) =>
  page.getByRole("textbox", { name: texto(`talento.abrir.${clave}`), exact: true });
const enviar = (page: Page) =>
  page.getByRole("button", { name: texto("talento.abrir.enviar"), exact: true });
const vista = (page: Page) =>
  page.getByRole("complementary", { name: texto("talento.abrir.vista") });
const sinLlenar = (page: Page) =>
  page.getByText(texto("talento.abrir.errores.obligatorio"), { exact: true });

/** Que lo enfocado se vea entero: ni la cabecera ni la barra de abajo lo tapan. */
async function seVeLoEnfocado(page: Page, que: string) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const el = document.activeElement;
          const c = el?.getBoundingClientRect();
          if (!el || !c) return false;
          const x = c.left + c.width / 2;
          return [c.top + 2, c.bottom - 2].every((y) =>
            el.contains(document.elementFromPoint(x, y)),
          );
        }),
      { message: `${que}: se ve entero con el foco` },
    )
    .toBe(true);
}

test("RF-TAL-02, RF-TAL-07, EX-04, EX-18: en el teléfono y solo con el teclado, dice qué falta, lo desmarca al corregirlo y registra", async ({
  page,
}) => {
  await page.setViewportSize(CON_TECLADO);
  await entrarComo(page, perfilDe(PERSONAS.registroConTeclado));
  await page.goto("/abrir-negocio");
  await expect(vista(page)).toContainText(texto("talento.abrir.vista_nombre"));
  await expect(vista(page)).toContainText(texto("talento.abrir.vista_distrito"));

  // Lo envía vacío: el foco va al primero que falta, y cada uno lo dice.
  await campo(page, "distrito").press("Enter");
  await expect(campo(page, "ruc")).toBeFocused();
  await expect(sinLlenar(page)).toHaveCount(4);
  await expect(page.getByText(texto("talento.abrir.errores.faltan"))).toBeVisible();
  await revisarConAxe(page, "Registre su negocio, con lo que falta marcado");

  // Con el tabulador pasa por todos, en orden, y cada uno se desmarca al escribir.
  const datos = [
    ["ruc", rucDePrueba("personaNatural")],
    ["razon_social", NOMBRE],
    ["local_nombre", null],
    ["direccion", "Calle de Prueba 123"],
    ["distrito", "Comas"],
  ] as const;
  let faltan = 4;
  for (const [clave, valor] of datos) {
    await expect(campo(page, clave)).toBeFocused();
    await seVeLoEnfocado(page, clave);
    if (valor) {
      await page.keyboard.type(valor);
      faltan -= 1;
    }
    await expect(sinLlenar(page), clave).toHaveCount(faltan);
    await page.keyboard.press("Tab");
  }
  await expect(page.getByText(texto("talento.abrir.errores.faltan"))).toHaveCount(0);

  // El RUC de una persona: quien busca trabajo no verá el nombre. Con el de una empresa, sí.
  await expect(vista(page)).toContainText(texto("talento.publico.negocio_persona"));
  await expect(vista(page)).not.toContainText(NOMBRE);
  await expect(vista(page)).toContainText("Comas");
  await campo(page, "ruc").fill(rucDePrueba());
  await expect(vista(page)).toContainText(NOMBRE);

  await enviar(page).focus();
  await seVeLoEnfocado(page, "el botón");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toContainText(NOMBRE);
});

test("RF-TAL-02: un RUC que ya tiene negocio no registra otro, lo dice y conserva lo escrito", async ({
  browser,
  page,
}) => {
  const ruc = rucDePrueba();
  async function registrar(p: Page, nombre: string) {
    await p.goto("/abrir-negocio");
    await campo(p, "ruc").fill(ruc);
    await campo(p, "razon_social").fill(nombre);
    await campo(p, "direccion").fill("Calle de Prueba 123");
    await campo(p, "distrito").fill("Comas");
    await enviar(p).click();
  }
  const otra = await browser.newContext({ locale: "es-PE" });
  const primera = await otra.newPage();
  await entrarComo(primera, perfilDe(PERSONAS.registroPrimero));
  await registrar(primera, NOMBRE);
  await expect(primera).toHaveURL(/\/cuenta$/);
  await otra.close();

  await entrarComo(page, perfilDe(PERSONAS.registroRepetido));
  await registrar(page, "Otra Bodega de Prueba");
  await expect(page.getByRole("alert")).toContainText(
    texto("identidad.errores.identificador_con_otro_negocio"),
  );
  await expect(page).toHaveURL(/\/abrir-negocio$/);
  await expect(campo(page, "ruc")).toHaveValue(ruc);
  await expect(vista(page)).toContainText("Otra Bodega de Prueba");
  // Y no quedó ningún negocio a medias en su cuenta.
  await page.goto("/cuenta");
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.sin_negocio_titulo") }),
  ).toBeVisible();
});
