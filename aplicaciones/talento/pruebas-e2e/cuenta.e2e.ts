// Mi cuenta acomodada como el lienzo de R36 (EX-08, EX-10, EX-18). Quién entró va en la portada. En la
// computadora, el botón de cada bloque mide lo suyo: el ámbar empieza donde empieza el texto de su tarjeta, y
// «Olvidar mis datos» va al lado de lo que dice. Los dos accesos de quien busca trabajo son filas de borde a
// borde, una debajo de otra, en una columna angosta al lado. En el teléfono todo va a todo el ancho, uno
// debajo de otro. Lo que cada pantalla lleva y lo que se ve al doble de letra lo mide cinco-pantallas.e2e.ts.
import { texto } from "@coddvisor/textos";
import { expect, type Locator, test } from "@playwright/test";
import { entrarComo, perfilDe } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisarConAxe, revisarReglasVisuales } from "./revisar.ts";

async function cajaDe(l: Locator) {
  const caja = await l.boundingBox();
  if (!caja) throw new Error("no está a la vista");
  return { ...caja, derecha: caja.x + caja.width, abajo: caja.y + caja.height };
}

test("RF-TAL-19, EX-08, EX-18: en Mi cuenta los botones y los accesos van alineados, en el teléfono y en la computadora, sin faltas de axe", async ({
  page,
}) => {
  const perfil = perfilDe(PERSONAS.cuentaOrdenada);
  await entrarComo(page, perfil);

  const bloque = (clave: Parameters<typeof texto>[0]) =>
    page.getByRole("region", { name: texto(clave), exact: true });
  const tituloDe = (b: Locator) => b.getByRole("heading", { level: 2 });
  const portada = page.locator("[data-portada]");
  await expect(portada).toContainText(perfil.name);
  await expect(portada).toContainText(perfil.email);

  const negocio = bloque("talento.cuenta.sin_negocio_titulo");
  const trabajo = bloque("talento.cuenta.busca_trabajo");
  const olvido = bloque("talento.olvidarme.titulo");
  const registrar = negocio.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") });
  const olvidar = olvido.getByRole("button", { name: texto("talento.olvidarme.boton") });
  const salir = page.getByRole("button", { name: texto("talento.cuenta.salir") });
  const apariencia = bloque("talento.apariencia.titulo");
  // La fila entera es el acceso: su enlace la cubre (cinco-pantallas.e2e.ts la toca en sus esquinas).
  const filaDe = (clave: Parameters<typeof texto>[0]) =>
    trabajo
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name: texto(clave), exact: true }) });
  const miPerfil = filaDe("talento.cuenta.mi_perfil");
  const postulaciones = filaDe("talento.cuenta.mis_postulaciones");

  await page.setViewportSize({ width: 1280, height: 800 });
  // Una columna angosta al lado: el texto no cruza la pantalla.
  const delTrabajo = await cajaDe(trabajo);
  expect(delTrabajo.width).toBeLessThanOrEqual(360);
  expect(delTrabajo.x).toBeGreaterThan((await cajaDe(negocio)).derecha);
  // El ámbar empieza donde empieza el texto de su tarjeta, y mide lo suyo.
  const ambar = await cajaDe(registrar);
  const delTitulo = await cajaDe(tituloDe(negocio));
  expect(ambar.x).toBeCloseTo(delTitulo.x, 0);
  expect(ambar.width).toBeLessThan(delTitulo.width * 0.75);
  // «Olvidar mis datos» mide lo suyo y termina en el borde de la página, al lado de lo que dice.
  const tonal = await cajaDe(olvidar);
  expect(tonal.x).toBeGreaterThanOrEqual((await cajaDe(tituloDe(olvido))).derecha);
  expect(tonal.derecha).toBeCloseTo(delTrabajo.derecha, 0);
  expect(tonal.width).toBeLessThan((await cajaDe(olvido)).width * 0.25);
  // Los accesos van de borde a borde del texto de su tarjeta, uno debajo de otro.
  const lugar = await cajaDe(tituloDe(trabajo));
  const uno = await cajaDe(miPerfil);
  const dos = await cajaDe(postulaciones);
  for (const fila of [uno, dos]) {
    expect(fila.x).toBeCloseTo(lugar.x, 0);
    expect(fila.width).toBeCloseTo(lugar.width, 0);
  }
  expect(dos.y).toBeGreaterThanOrEqual(uno.abajo - 1);
  // «Salir» no va en una tarjeta: empieza donde empieza la que tiene encima.
  expect((await cajaDe(salir)).x).toBeCloseTo(delTrabajo.x, 0);
  expect((await cajaDe(salir)).y).toBeGreaterThanOrEqual(delTrabajo.abajo);

  await page.setViewportSize({ width: 375, height: 812 });
  // El lado se llama como lo que lleva, que no es solo lo de quien busca trabajo: también cómo entra y salir.
  const lado = page.getByRole("complementary", {
    name: texto("talento.menu.su_cuenta"),
    exact: true,
  });
  await expect(lado).toContainText(texto("talento.cuenta.busca_trabajo"));
  await expect(lado).toContainText(texto("talento.cuenta.como_entra"));
  await expect(lado.getByRole("button")).toHaveText(texto("talento.cuenta.salir"));
  // Lo que borra se lee como zona aparte: el triple del aire que hay entre dos tarjetas.
  const aire = async () => (await cajaDe(olvido)).y - (await cajaDe(apariencia)).abajo;
  expect(await aire()).toBeCloseTo(72, 0);
  for (const [boton, donde] of [
    [registrar, tituloDe(negocio)],
    [miPerfil, tituloDe(trabajo)],
    [postulaciones, tituloDe(trabajo)],
    [olvidar, tituloDe(olvido)],
  ] as const)
    expect((await cajaDe(boton)).width).toBeCloseTo((await cajaDe(donde)).width, 0);
  expect((await cajaDe(postulaciones)).y).toBeGreaterThan((await cajaDe(miPerfil)).y);
  expect((await cajaDe(olvidar)).y).toBeGreaterThan((await cajaDe(tituloDe(olvido))).abajo);

  await revisarReglasVisuales(page, "Mi cuenta");
  expect(await aire()).toBeCloseTo(48, 0);
  await revisarConAxe(page, "Mi cuenta");
});
