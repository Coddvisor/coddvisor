// Mi cuenta acomodada como la maqueta aprobada (EX-08, EX-18): en la computadora cada botón mide lo suyo
// y empieza donde empieza el texto de su tarjeta; los dos accesos de quien busca trabajo van en una fila.
// En el teléfono van a todo el ancho, uno debajo de otro.
import { texto } from "@coddvisor/textos";
import { expect, type Locator, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisarConAxe, revisarReglasVisuales } from "./revisar.ts";

async function cajaDe(l: Locator) {
  const caja = await l.boundingBox();
  if (!caja) throw new Error("no está a la vista");
  return caja;
}

test("RF-TAL-19, EX-08, EX-18: en Mi cuenta los botones y los accesos van alineados, en el teléfono y en la computadora, sin faltas de axe", async ({
  page,
}) => {
  const perfil = perfilDe(PERSONAS.cuentaOrdenada);
  await entrarComo(page, perfil);

  const tarjeta = (clave: Parameters<typeof texto>[0]) =>
    page.getByRole("region", { name: texto(clave) });
  const entra = tarjeta("talento.cuenta.como_entra");
  await expect(entra).toContainText(perfil.name);
  await expect(entra).toContainText(perfil.email);

  const trabajo = tarjeta("talento.cuenta.busca_trabajo");
  const registrar = page.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") });
  const miPerfil = trabajo.getByRole("link", { name: texto("talento.cuenta.mi_perfil") });
  const postulaciones = trabajo.getByRole("link", {
    name: texto("talento.cuenta.mis_postulaciones"),
  });
  const olvidar = page.getByRole("button", { name: texto("talento.olvidarme.boton") });
  const salir = page.getByRole("button", { name: texto("talento.cuenta.salir") });
  const titulo = trabajo.getByRole("heading", { level: 2 });

  await page.setViewportSize({ width: 1280, height: 800 });
  // Una columna angosta, como la maqueta: el texto no cruza la pantalla.
  expect((await cajaDe(trabajo)).width).toBeLessThanOrEqual(520);
  const izquierda = (await cajaDe(titulo)).x;
  for (const boton of [registrar, miPerfil, olvidar]) {
    const caja = await cajaDe(boton);
    expect(caja.x).toBeCloseTo(izquierda, 0);
    expect(caja.width).toBeLessThan((await cajaDe(titulo)).width * 0.75);
  }
  const uno = await cajaDe(miPerfil);
  const dos = await cajaDe(postulaciones);
  expect(dos.y).toBeCloseTo(uno.y, 0);
  expect(dos.x).toBeGreaterThan(uno.x + uno.width);
  // «Salir» no va en una tarjeta: empieza donde empiezan ellas.
  expect((await cajaDe(salir)).x).toBeCloseTo((await cajaDe(trabajo)).x, 0);

  await page.setViewportSize({ width: 375, height: 812 });
  const ancho = (await cajaDe(titulo)).width;
  for (const boton of [registrar, miPerfil, postulaciones, olvidar])
    expect((await cajaDe(boton)).width).toBeCloseTo(ancho, 0);
  expect((await cajaDe(postulaciones)).y).toBeGreaterThan((await cajaDe(miPerfil)).y);

  await expect(entra).toContainText(texto("talento.cuenta.con_google"));
  await revisarReglasVisuales(page, "Mi cuenta");
  await revisarConAxe(page, "Mi cuenta");
});
