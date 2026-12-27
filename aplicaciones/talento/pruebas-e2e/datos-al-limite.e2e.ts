// Los datos al límite (EX-18): con lo más largo que el servidor acepta, nada se sale de su caja ni se
// parte donde no debe, a 360 y a 1280 px. Por ahora, Mis avisos, Publicar y Una postulación; cada pantalla
// suma aquí su caso.
import {
  type Catalogos,
  type Conversacion,
  LARGO_DEL_MENSAJE,
  LIMITES_DEL_PERFIL,
  type MiPostulacion,
} from "@coddvisor/empleo/contratos";
import { fechaCompleta, formatoDe } from "@coddvisor/textos";
import { texto } from "@coddvisor/textos/pruebas";
import { expect, type Page, test } from "@playwright/test";
import { entrar, puesto, SITUACIONES, verMisAvisos } from "./avisos-simulados.ts";
import { alPago, aRevisar, campo, irAPublicar, vista } from "./publicar-ayudas.ts";

// Cada texto largo termina en una palabra de 40 caracteres sin espacios, con su propia letra: es lo más
// difícil de partir, y la letra dice cuál se salió de su caja.
const PALABRA = 40;
const largo = (frase: string, n: number) => frase.repeat(Math.ceil(n / frase.length)).slice(0, n);
/** Un texto de `n` caracteres que termina en una palabra sin espacios hecha con `letra`. */
const conPalabraLarga = (frase: string, n: number, letra: string) =>
  `${largo(frase, n - PALABRA)}${letra.repeat(PALABRA)}`;
const LETRAS = {
  puesto: "p",
  nombre: "n",
  distrito: "d",
  experiencia: "e",
  local: "l",
  direccion: "r",
  presentacion: "w",
} as const;
/**
 * El puesto de 120 caracteres, con su última palabra sin espacios. Lo llevan el aviso publicado de Mis avisos
 * y Una postulación: si la celda o el título dejan de partir la palabra, la página se desliza de lado.
 */
const PUESTO_SIN_ESPACIOS = conPalabraLarga("Ayudante de cocina y atención ", 120, LETRAS.puesto);

const puestoAlLimite = (s: string) => (s === "publicado" ? PUESTO_SIN_ESPACIOS : puesto(s));

for (const ancho of [360, 1280]) {
  test(`RF-TAL-18, RF-TAL-51, EX-18: Mis avisos con un puesto de 120 caracteres y todos sus números, a ${ancho} px`, async ({
    page,
  }) => {
    expect(PUESTO_SIN_ESPACIOS).toHaveLength(120);
    await page.setViewportSize({ width: ancho, height: 800 });
    await verMisAvisos(
      page,
      ["talento.publicar_avisos", "talento.revisar_postulantes"],
      puestoAlLimite,
      (s) => ({
        postularon: 98765,
        esperanRespuesta: 87654,
        leEscribieron: 76543,
        ...(s === "publicado" ? { diasParaVencer: 3, porVencer: true } : {}),
      }),
    );
    await expect(
      page.getByRole("link", { name: texto("talento.avisos.postularon", { n: "98,765" }) }).first(),
    ).toBeVisible();

    // La página no se desliza de lado, y la tabla cabe en su caja: no hay nada que correr.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      ancho,
    );
    const caja = page.getByRole("region", { name: texto("talento.avisos.titulo") });
    expect(await caja.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);

    // El puesto baja de renglón sin salirse de su celda.
    const celda = page.getByRole("rowheader").filter({ hasText: PUESTO_SIN_ESPACIOS });
    const enlace = celda.getByRole("link", { name: PUESTO_SIN_ESPACIOS });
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
        .getByText(
          s === "publicado"
            ? texto("talento.avisos.vence_en", { n: "3" })
            : texto(`talento.situaciones.${s}`),
          { exact: true },
        );
      altos.add(Math.round((await estado.boundingBox())?.height ?? 0));
    }
    expect([...altos], "el alto de las pastillas").toHaveLength(1);
  });
}

// Una postulación al límite. La postulación apunta a UNA opción: las veinte que acepta un aviso no se
// muestran aquí, se miden en Mis avisos y en el aviso. Lo que esta pantalla sí trae al máximo, con los
// topes que dicen los contratos (LIMITES_DEL_PERFIL y LARGO_DEL_MENSAJE), es el puesto (120), el distrito
// (120), el nombre, la presentación y la experiencia de la copia (120, 500 y 500), los diez oficios y un
// mensaje de 1000 caracteres. El local y la dirección de la entrevista NO tienen tope en ningún
// contrato ni en la base: 120 y 160 son valores de prueba, largos a propósito, y no «el máximo».
const IDS = {
  postulacion: crypto.randomUUID(),
  aviso: crypto.randomUUID(),
  opcion: crypto.randomUUID(),
  entrevista: crypto.randomUUID(),
};

/** El «ahora» de la prueba de Una postulación: dos días después de la última visita al celular (24-dic-2026). */
const RELOJ_DE_LA_PRUEBA = "2026-12-26T15:00:00Z";

function postulacionAlLimite(oficios: readonly string[]): MiPostulacion {
  const dia = (n: number) => `2026-12-${String(n).padStart(2, "0")}T15:00:00Z`;
  return {
    id: IDS.postulacion,
    avisoId: IDS.aviso,
    opcionId: IDS.opcion,
    puesto: PUESTO_SIN_ESPACIOS,
    distrito: conPalabraLarga("Distrito de Prueba ", LIMITES_DEL_PERFIL.distrito, LETRAS.distrito),
    situacion: "me_interesa",
    motivo: null,
    enviadaEn: dia(1),
    venceEn: "2027-01-15T15:00:00Z",
    respondidaEn: dia(2),
    ocupaCupo: true,
    copia: {
      nombre: conPalabraLarga("Nombre Apellido ", LIMITES_DEL_PERFIL.nombre, LETRAS.nombre),
      distrito: conPalabraLarga(
        "Distrito de Prueba ",
        LIMITES_DEL_PERFIL.distrito,
        LETRAS.distrito,
      ),
      oficios: oficios.slice(0, LIMITES_DEL_PERFIL.oficios),
      experiencia: conPalabraLarga(
        "Trabajé en cocina y en el mostrador. ",
        LIMITES_DEL_PERFIL.experiencia,
        LETRAS.experiencia,
      ),
      presentacion: conPalabraLarga(
        "Me gusta aprender. ",
        LIMITES_DEL_PERFIL.presentacion,
        LETRAS.presentacion,
      ),
    },
    situacionALaVista: "me_interesa",
    sePuedeRetirar: true,
    eventos: [
      { hacia: "enviada", quien: "persona", motivo: null, ocurridoEn: dia(1) },
      { hacia: "me_interesa", quien: "negocio", motivo: null, ocurridoEn: dia(2) },
      { hacia: "entrevista_propuesta", quien: "negocio", motivo: null, ocurridoEn: dia(3) },
      { hacia: "entrevista_aceptada", quien: "persona", motivo: null, ocurridoEn: dia(4) },
    ],
    entrevista: {
      id: IDS.entrevista,
      situacion: "aceptada",
      version: 2,
      modalidad: "en_local",
      iniciaEn: "2026-12-28T15:00:00Z",
      zonaHoraria: "America/Lima",
      distrito: conPalabraLarga(
        "Distrito de Prueba ",
        LIMITES_DEL_PERFIL.distrito,
        LETRAS.distrito,
      ),
      // Valores de prueba, sin tope en el contrato (ver arriba).
      local: conPalabraLarga("Local del Centro ", 120, LETRAS.local),
      direccion: conPalabraLarga("Avenida de la Prueba 1234, piso 2, ", 160, LETRAS.direccion),
      direccionPorRevisar: false,
      yaPaso: false,
      procesoDetenido: false,
      canceladaPor: null,
      propuestaEn: dia(3),
      aceptadaEn: dia(4),
      canceladaEn: null,
      horasCelularDespues: 24,
    },
    celularVistoEn: Array.from({ length: 20 }, (_, i) => dia(5 + i)),
    celularVistoVeces: 20,
    silenciada: false,
    negocioBloqueado: false,
  };
}

const MENSAJE_LARGO: Conversacion = {
  mensajes: [
    {
      id: crypto.randomUUID(),
      quien: "negocio",
      texto: `${largo("Buenas tardes, le escribimos para coordinar. ", LARGO_DEL_MENSAJE.maximo - 60)}${"https://ejemplo.pe/".padEnd(60, "x")}`,
      escritoEn: "2026-12-05T15:00:00Z",
    },
  ],
  siguiente: null,
};

/** Ningún elemento de la página es más ancho que su caja ni que la pantalla (lo oculto, de 1 px, no cuenta). */
async function nadaSeSale(page: Page, ancho: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    ancho,
  );
  const rotos = await page.evaluate(() =>
    [...document.querySelectorAll("main *")]
      .filter(
        (e) =>
          e.scrollWidth > e.clientWidth + 1 &&
          e.getBoundingClientRect().width > 1 &&
          getComputedStyle(e).display !== "inline",
      )
      .map((e) => `${e.tagName.toLowerCase()}: ${(e.textContent ?? "").slice(0, 40)}`),
  );
  expect(rotos, "elementos más anchos que su caja").toEqual([]);
}

for (const ancho of [360, 1280]) {
  test(`RF-TAL-09, EX-18: Una postulación con el perfil y el mensaje al tope y el local y la dirección muy largos, a ${ancho} px`, async ({
    page,
  }) => {
    expect(PUESTO_SIN_ESPACIOS).toHaveLength(120);
    await page.setViewportSize({ width: ancho, height: 900 });
    await entrar(page);
    const catalogos = (await (
      await page.request.get("/api/talento/publico/catalogos")
    ).json()) as Catalogos;
    const oficios = catalogos.oficios.map((o) => o.codigo);
    expect(oficios.length, "oficios del catálogo").toBeGreaterThanOrEqual(
      LIMITES_DEL_PERFIL.oficios,
    );
    const ruta = `/api/talento/mis-postulaciones/${IDS.postulacion}`;
    await page.route(
      (url) => url.pathname === ruta,
      (r) => r.fulfill({ json: postulacionAlLimite(oficios) }),
    );
    await page.route(
      (url) => url.pathname === `${ruta}/mensajes`,
      (r) => r.fulfill({ json: MENSAJE_LARGO }),
    );
    // El reloj queda después de la última fecha de la postulación: «Hoy» y «Ayer» no dependen del día en que corre
    // la prueba, y ninguna visita al celular queda en el futuro.
    await page.clock.setFixedTime(RELOJ_DE_LA_PRUEBA);
    await page.goto(`/mis-postulaciones/${IDS.postulacion}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(PUESTO_SIN_ESPACIOS);
    await expect(page.getByText(MENSAJE_LARGO.mensajes[0]?.texto ?? "")).toBeVisible();

    await nadaSeSale(page, ancho);
    // Cada palabra larga se ve y su borde derecho queda dentro de la pantalla: si una no cabe, la letra dice cuál.
    for (const letra of Object.values(LETRAS)) {
      const palabras = await page.getByText(letra.repeat(PALABRA)).all();
      expect(palabras.length, `dónde se ve la palabra de «${letra}»`).toBeGreaterThan(0);
      for (const palabra of palabras) {
        const caja = await palabra.boundingBox();
        expect(caja && caja.x + caja.width, `la palabra de «${letra}»`).toBeLessThanOrEqual(
          ancho + 0.5,
        );
      }
    }

    // El título baja de renglón dentro de su caja, también el del teléfono.
    const caja = await page.getByRole("main").boundingBox();
    const titulo = await page.getByRole("heading", { level: 1 }).boundingBox();
    expect(
      caja &&
        titulo &&
        titulo.x >= caja.x - 0.5 &&
        titulo.x + titulo.width <= caja.x + caja.width + 0.5,
    ).toBe(true);
  });
}

for (const ancho of [360, 1280]) {
  test(`RF-TAL-03, EX-18: publicar un puesto de 120 caracteres con 20 opciones, a ${ancho} px`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: ancho, height: 800 });
    await irAPublicar(
      page,
      ancho === 360 ? "duenaPublicarEnCelular" : "duenaPublicarAncho",
      `San Juan ${"d".repeat(40)}`,
    );
    const puesto = `${"Ayudante de cocina y atención ".repeat(4).slice(0, 80)}${"p".repeat(40)}`;
    await campo(page, "talento.editor.puesto").fill(puesto);
    await alPago(page);
    const agregar = page.getByRole("button", { name: texto("talento.editor.agregar_opcion") });
    for (let i = 1; i < 20; i++) await agregar.click();
    const sueldos = page.getByLabel(texto("talento.editor.sueldo"));
    for (let i = 0; i < 20; i++) await sueldos.nth(i).fill("999999999");
    const sinDesliz = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        ancho,
      );
    await sinDesliz();
    await aRevisar(page);
    await sinDesliz();
    await expect(vista(page)).toContainText(puesto);
    await page.getByRole("button", { name: texto("talento.editor.guardar") }).click();
    await expect(page.getByText(texto("talento.editor.guardado"))).toBeVisible();
    await sinDesliz();
  });
}

for (const ancho of [360, 375, 1280]) {
  test(`RF-TAL-09, EX-18: Mis postulaciones con el puesto de 120 caracteres y la entrevista por responder, a ${ancho} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await entrar(page);
    const base = postulacionAlLimite([]);
    const iniciaEn = "2026-12-28T15:00:00Z";
    await page.route(
      (url) => url.pathname === "/api/talento/mis-postulaciones",
      (r) =>
        r.fulfill({
          json: {
            postulaciones: [
              {
                id: base.id,
                avisoId: base.avisoId,
                opcionId: base.opcionId,
                puesto: base.puesto,
                distrito: base.distrito,
                situacion: "me_interesa",
                motivo: null,
                enviadaEn: base.enviadaEn,
                venceEn: base.venceEn,
                respondidaEn: base.respondidaEn,
                ocupaCupo: false,
                entrevista: { situacion: "propuesta", iniciaEn, zonaHoraria: "America/Lima" },
                ultimoMensajeDe: null,
                loPrimero: "responder_entrevista",
              },
            ],
            siguiente: null,
            cupo: { cupo: 5, ocupadas: 0, seLiberaEn: null },
          },
        }),
    );
    await page.clock.setFixedTime(RELOJ_DE_LA_PRUEBA);
    await page.goto("/mis-postulaciones");
    await expect(
      page.getByText(
        texto("talento.mis_postulaciones.responder_entrevista", {
          fecha: fechaCompleta(iniciaEn, "America/Lima", formatoDe("PE")),
          hora: "10:00",
        }),
      ),
    ).toBeVisible();
    await nadaSeSale(page, ancho);
  });
}
