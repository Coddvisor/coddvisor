// «Dejar este negocio», en Mi cuenta (RF-TAL-60, RF-TAL-18): un integrante lee dónde trabaja,
// lo deja con una pregunta antes, y su dueña lo ve de baja en Su equipo. La dueña principal no
// tiene la fila. A 375 px y en computadora, en claro y en oscuro.
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, test } from "@playwright/test";
import { alServidor, api, entrarComo, otraPagina, perfilDe, segundoPaso } from "./escenario.ts";
import { PERSONAS } from "./personas.ts";
import { revisar } from "./revisar.ts";

test("RF-TAL-60, RF-TAL-18, EX-02, EX-22: un integrante deja el negocio desde Mi cuenta y su dueña lo ve de baja; la dueña principal no puede", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const duena = await otraPagina(browser);
  const perfilDeLaDuena = perfilDe(PERSONAS.duenaDeQuienDeja);
  await entrarComo(duena, perfilDeLaDuena);
  const abierto = await api(duena, "/api/negocios", "POST", {
    opId: crypto.randomUUID(),
    nombre: "Panadería de Prueba",
    empresa: { identificadorTributario: rucDePrueba(), paisCodigo: "PE" },
    local: {
      nombre: "Local principal",
      direccion: "Calle de Prueba 123",
      distrito: "Comas",
      zonaHoraria: "America/Lima",
    },
  });
  expect(abierto.estado, JSON.stringify(abierto.datos)).toBe(201);
  await alServidor("/__prueba/plan", { correo: perfilDeLaDuena.email, plan: "varias_sedes" });
  await segundoPaso(duena, "/api/cuenta");
  await alServidor("/__prueba/app-que-vale", { correo: perfilDeLaDuena.email });
  const { locales } = (await api<{ locales: { id: string }[] }>(duena, "/api/negocio")).datos;

  // La invitan y acepta.
  const persona = perfilDe(PERSONAS.dejaElNegocio);
  await entrarComo(page, persona);
  const invitada = await api<{ enlace: string }>(duena, "/api/negocio/invitaciones", "POST", {
    opId: crypto.randomUUID(),
    correo: persona.email,
    rol: "encargado",
    localId: locales[0]?.id,
  });
  expect(invitada.estado, JSON.stringify(invitada.datos)).toBe(201);
  const aceptada = await api(page, "/api/invitaciones/aceptar", "POST", {
    codigo: new URL(invitada.datos.enlace).hash.slice(1),
  });
  expect(aceptada.estado, JSON.stringify(aceptada.datos)).toBe(200);

  const tarjeta = page.getByRole("region", { name: texto("talento.donde_trabaja.titulo") });
  const pregunta = page.getByRole("dialog", {
    name: texto("talento.donde_trabaja.pregunta", { negocio: "Panadería de Prueba" }),
  });
  await page.goto("/cuenta");
  await expect(tarjeta).toContainText("Panadería de Prueba");
  await expect(tarjeta).toContainText(texto("identidad.roles.encargado"));
  // El negocio no es suyo: no lee «Su negocio».
  await expect(
    page.getByRole("region", { name: texto("talento.cuenta.su_negocio"), exact: true }),
  ).toHaveCount(0);
  const boton = tarjeta.getByRole("button", { name: texto("talento.donde_trabaja.dejar") });
  for (const ancho of [
    { width: 1280, height: 800 },
    { width: 375, height: 812 },
  ]) {
    await page.setViewportSize(ancho);
    await revisar(page, `Mi cuenta, dónde trabaja, a ${ancho.width}`);
    await boton.click();
    await expect(pregunta).toContainText(texto("talento.donde_trabaja.para_volver"));
    // La regla de una cuenta para cada lado está apagada: no promete lo que no va a pasar.
    await expect(pregunta).not.toContainText(texto("talento.donde_trabaja.vuelve_a_buscar"));
    await revisar(page, `La pregunta antes de dejar el negocio, a ${ancho.width}`);
    await pregunta.getByRole("button", { name: texto("talento.donde_trabaja.no") }).click();
    await expect(pregunta).toHaveCount(0);
  }

  // La dueña le cambia algo mientras pregunta: lo lee, y al confirmar otra vez sale.
  await boton.click();
  const { integrantes } = (
    await api<{ integrantes: { id: string; correo: string; version: number }[] }>(
      duena,
      "/api/negocio/integrantes",
    )
  ).datos;
  const suyo = integrantes.find((i) => i.correo === persona.email);
  const suspendida = await api(duena, `/api/negocio/integrantes/${suyo?.id}/suspender`, "POST", {
    opId: crypto.randomUUID(),
    version: suyo?.version,
  });
  expect(suspendida.estado, JSON.stringify(suspendida.datos)).toBe(200);
  const si = pregunta.getByRole("button", { name: texto("talento.donde_trabaja.si") });
  await si.click();
  await expect(pregunta).toContainText(texto("identidad.errores.equipo_cambio"));
  await expect(pregunta).toContainText(texto("talento.donde_trabaja.sale_en_pausa"));
  await si.click();
  await expect(pregunta).toHaveCount(0);
  await expect(tarjeta).toContainText(
    texto("talento.donde_trabaja.dejado", { negocio: "Panadería de Prueba" }),
  );
  await expect(boton).toHaveCount(0);
  // Al volver a abrir la página, ya no hay nada que dejar.
  await page.goto("/cuenta");
  await expect(
    page.getByRole("heading", { level: 1, name: texto("talento.menu.mi_cuenta") }),
  ).toBeVisible();
  await expect(tarjeta).toHaveCount(0);

  // La dueña lo ve de baja, y ella no puede dejar el suyo.
  await duena.goto("/negocio/equipo");
  await expect(
    duena.getByRole("table", { name: texto("talento.integrantes.lista") }),
  ).toContainText(texto("talento.integrantes.situacion.de_baja"));
  await duena.goto("/cuenta");
  await expect(
    duena.getByRole("region", { name: texto("talento.cuenta.su_negocio"), exact: true }),
  ).toBeVisible();
  await expect(
    duena.getByRole("region", { name: texto("talento.donde_trabaja.titulo") }),
  ).toHaveCount(0);
  await duena.context().close();
});
