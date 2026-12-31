// Cada ruta del enrutador, con su Marco y sin faltas de axe (RF-TAL-19, EX-18, EX-26).
//
// recorrido.e2e.ts revisa el Marco (el nombre, la línea de servicio privado y el enlace al libro) en cinco
// páginas, y las demás pruebas pasan axe por las suyas; ninguna recorre TODAS las rutas. Sin eso, una página
// nueva, o una que se saliera del Marco, no frenaría nada hasta que alguien la abriera. Esta prueba abre cada
// ruta de `DONDE` (rutas-por-quien.ts), a 375 y a 1280 px, con quien le toca:
// - la página se abre de verdad: no es la redirección a «Entrar» por falta de sesión, ni la pantalla de
//   «no pudimos mostrar esta página» ni la de «esta página no existe» (esas también llevan el Marco y un
//   título, y pasarían la revisión sin que nadie viera que la ruta no cargó);
// - dice Coddvisor Talento, la línea de servicio privado y el enlace al libro, y tiene un título;
// - tiene una sola franja de siete tonos a la vista: al pie de la portada, si la página la pone, o de la
//   cabecera; y la firma, la portada, la página y el pie empiezan en el mismo borde (R36);
// - la cabecera y el pie miden lo mismo que en las demás páginas: al ir de una a otra no se mueven (EX-33);
// - pasa axe en claro y en oscuro.
//
// Que `DONDE` tenga TODAS las rutas del enrutador, y solo esas, lo comprueba src/rutas-por-quien.test.ts
// con el enrutador de verdad (aquí no se puede importar: trae las imágenes de Vite, que Playwright no
// carga). Una ruta nueva sin declarar quién la ve frena esa prueba con su nombre.
//
// Los datos: la dueña registra su negocio y publica un aviso; quien del equipo lo aprueba (y de ahí sale su
// caso); quien busca trabajo postula. Todo por las rutas del servidor, como en entrevista.e2e.ts. Una sola
// siembra para todas las pruebas del archivo (van en serie, en una base común).
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos/pruebas";
import { type Browser, expect, type Locator, type Page, test } from "@playwright/test";
import { api, entrarComo, otraPagina, type Perfil } from "./escenario.ts";
import { yaCargo } from "./mientras-carga.ts";
import { ORIGEN } from "./personas.ts";
import { PERSONAS_DE_LAS_RUTAS as PERSONAS } from "./personas-de-las-rutas.ts";
import { revisarConAxe, revisarMarco } from "./revisar.ts";
import { type Datos, DONDE, IDENTIFICADOR, type Quien } from "./rutas-por-quien.ts";

const perfilDe = (p: { correo: string; nombre: string }): Perfil => ({
  sub: `sub-${crypto.randomUUID()}`,
  email: p.correo,
  email_verified: true,
  name: p.nombre,
});

/** Cada ruta de `DONDE`, mirada por quien le toca. */
interface Visita {
  readonly camino: string;
  readonly quien: Quien;
}

const VISITAS: readonly Visita[] = Object.entries(DONDE).flatMap(([camino, { quien }]) =>
  quien.map((q) => ({ camino, quien: q })),
);

/** La dirección que se abre: el camino, con su identificador en lugar de cada parámetro. */
function direccionDe(camino: string, datos: Datos): string {
  // La ficha de Postulantes lleva dos: el aviso y, dentro, la postulación.
  return camino
    .replace("$postulacion", datos.postulacion)
    .replace(/\$\w+/, IDENTIFICADOR[camino]?.(datos) ?? "");
}

async function alServidor(ruta: string, cuerpo: unknown): Promise<void> {
  await fetch(`${ORIGEN}${ruta}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
}

/** Da el segundo paso del equipo con la app de códigos. */
async function segundoPaso(page: Page) {
  const app = await api<{ direccion: string }>(page, "/api/equipo/segundo-paso/app", "POST");
  expect(app.estado).toBe(201);
  const secreto = deBase32(new URL(app.datos.direccion).searchParams.get("secret") ?? "");
  const paso = await api(page, "/api/equipo/segundo-paso", "POST", {
    codigo: codigoDelPaso(secreto, pasoDe(Date.now())),
  });
  expect(paso.estado).toBe(204);
}

const PUESTO = "Ayudante de todas las rutas";

const PERFIL = {
  fechaNacimiento: "1998-04-12",
  distrito: "San Juan de Lurigancho",
  celular: "987654321",
  presentacion: "Trabajé dos años en una pollería.",
  oficios: ["cocina"],
  experiencia: "Dos años en cocina.",
};

/** Las páginas de cada quien, abiertas en su propio navegador: su sesión no toca la de las demás. */
type Paginas = Readonly<Record<Quien, Page>>;

/**
 * La dueña registra su negocio y publica; quien del equipo aprueba el aviso (y deja su caso); quien busca
 * trabajo postula. Cada quien queda adentro, con su sesión abierta, en su propia página.
 */
async function sembrar(browser: Browser): Promise<{ paginas: Paginas; datos: Datos }> {
  const visita = await otraPagina(browser);
  const duena = await otraPagina(browser);
  await entrarComo(duena, perfilDe(PERSONAS.duenaDeLasRutas));
  await duena.getByRole("link", { name: texto("talento.cuenta.abrir_negocio") }).click();
  await duena.getByLabel(texto("talento.abrir.ruc")).fill(rucDePrueba());
  await duena.getByLabel(texto("talento.abrir.razon_social")).fill("Pollería de las Rutas S.A.C.");
  await duena.getByLabel(texto("talento.abrir.direccion")).fill("Calle de Prueba 123");
  await duena.getByLabel(texto("talento.abrir.distrito")).fill("San Juan de Lurigancho");
  await duena.getByRole("button", { name: texto("talento.abrir.enviar") }).click();
  await expect(
    duena.getByRole("region", { name: texto("talento.cuenta.su_negocio") }),
  ).toBeVisible();

  const negocio = await api<{ locales: { id: string }[] }>(duena, "/api/negocio");
  const aviso = crypto.randomUUID();
  const guardado = await api(duena, "/api/talento/avisos", "POST", {
    id: aviso,
    opId: crypto.randomUUID(),
    establecimientoId: negocio.datos.locales[0]?.id,
    oficio: "cocina",
    puesto: PUESTO,
    tareas: "Picar, lavar y ordenar la cocina.",
    pideExperiencia: false,
    opciones: [
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ],
  });
  expect(guardado.estado, JSON.stringify(guardado.datos)).toBe(201);
  const publicado = await api<{ situacion: string }>(
    duena,
    `/api/talento/avisos/${aviso}/publicar`,
    "POST",
    { opId: crypto.randomUUID() },
  );
  expect(publicado.estado, JSON.stringify(publicado.datos)).toBe(200);
  expect(publicado.datos.situacion).toBe("en_revision");

  // Quien del equipo aprueba el aviso de este negocio, por su puesto: la cola puede traer casos de otros.
  const equipo = await otraPagina(browser);
  const delEquipo = perfilDe(PERSONAS.equipoDeLasRutas);
  await entrarComo(equipo, delEquipo);
  await alServidor("/__prueba/equipo", { correo: delEquipo.email });
  await segundoPaso(equipo);
  // La carga del día trae la razón social: sin ella, el primer aviso de una empresa no se aprueba.
  await alServidor("/__prueba/razones-sociales", {});
  const cola = await api<{ casos: { id: string; puesto: string }[] }>(
    equipo,
    "/api/equipo/talento/revisiones",
  );
  const caso = cola.datos.casos.find((c) => c.puesto === PUESTO)?.id ?? "";
  expect(caso, "el caso del aviso, en la cola del equipo").not.toBe("");
  const aprobado = await api(equipo, `/api/equipo/talento/revisiones/${caso}/resolver`, "POST", {
    decision: "aprobar",
  });
  expect(aprobado.estado, JSON.stringify(aprobado.datos)).toBe(200);

  // Quien busca trabajo guarda su perfil y postula a la primera opción.
  const persona = await otraPagina(browser);
  const buscaTrabajo = perfilDe(PERSONAS.personaDeLasRutas);
  await entrarComo(persona, buscaTrabajo);
  const perfil = await api(persona, "/api/talento/perfil", "PUT", {
    ...PERFIL,
    nombre: buscaTrabajo.name,
    opId: crypto.randomUUID(),
    version: null,
  });
  expect(perfil.estado, JSON.stringify(perfil.datos)).toBe(200);
  const ficha = await api<{ numeroDeVersion: number; opciones: { id: string }[] }>(
    persona,
    `/api/talento/publico/avisos/${aviso}`,
  );
  const catalogos = await api<{ consentimiento: { numero: number } }>(
    persona,
    "/api/talento/publico/catalogos",
  );
  const postulada = await api<{ id: string }>(persona, "/api/talento/postulaciones", "POST", {
    opId: crypto.randomUUID(),
    opcionId: ficha.datos.opciones[0]?.id,
    numeroDeVersion: ficha.datos.numeroDeVersion,
    consentimiento: catalogos.datos.consentimiento.numero,
  });
  expect(postulada.estado, JSON.stringify(postulada.datos)).toBe(201);

  // Le escribe a Coddvisor: su mensaje queda en la cola del equipo (RF-TAL-47).
  const escrito = await api(persona, "/api/talento/mensajes", "POST", {
    opId: crypto.randomUUID(),
    pais: "PE",
    asunto: "una_consulta",
    texto: "¿Cómo cambio mi correo?",
  });
  expect(escrito.estado, JSON.stringify(escrito.datos)).toBe(201);
  const conMensaje = await api<{ mensajes: { id: string }[] }>(
    equipo,
    "/api/equipo/talento/revisiones",
  );
  const mensaje = conMensaje.datos.mensajes.at(-1)?.id ?? "";
  expect(mensaje, "el mensaje, en la cola del equipo").not.toBe("");

  // Cambia el nombre de su negocio: con un aviso aprobado, espera al equipo (RF-TAL-54).
  const suFicha = await api<{ version: number }>(duena, "/api/talento/negocio/ficha");
  const cambiada = await api<{ enEspera: { id: string } | null }>(
    duena,
    "/api/talento/negocio/ficha",
    "PUT",
    {
      opId: crypto.randomUUID(),
      version: suFicha.datos.version,
      nombre: "Pollería de las Rutas y Caminos",
      giro: "restaurante",
      desdeAnio: 2014,
      tamano: null,
      frase: null,
    },
  );
  const cambioDeFicha = cambiada.datos.enEspera?.id ?? "";
  expect(cambioDeFicha, "el nombre nuevo, en espera").not.toBe("");

  return {
    paginas: { visita, persona, duena, equipo },
    datos: { aviso, postulacion: postulada.datos.id, caso, mensaje, cambioDeFicha },
  };
}

/**
 * La franja y la portada (RF-TAL-19, EX-17, R36). La portada la pone la página, no la raíz: una que la
 * olvide, que la ponga dentro de su columna o que deje la franja de la cabecera a la vista se ve rota.
 */
async function revisarPortada(page: Page, conPortada: boolean, donde: string) {
  await expect(page.getByRole("heading", { level: 1 }), `${donde}: un solo título`).toHaveCount(1);
  const franjas = page.locator("[aria-hidden='true']:has(> span:nth-child(7)):visible");
  const deArriba = await franjas.evaluateAll((es) =>
    es
      .filter((e) => e.closest("header, [data-portada]"))
      .map((e) => ({
        dePortada: e.closest("[data-portada]") !== null,
        tonos: new Set([...e.children].map((c) => getComputedStyle(c).backgroundColor)).size,
      })),
  );
  expect(deArriba, `${donde}: una sola franja`).toEqual([{ dePortada: conPortada, tonos: 7 }]);
  if (!conPortada) return;
  const borde = (l: Locator) =>
    l.evaluate((e) => {
      const { left } = e.getBoundingClientRect();
      return left + Number.parseFloat(getComputedStyle(e).paddingLeft);
    });
  const portada = page.locator("main > [data-portada]");
  const ancho = page.viewportSize()?.width;
  expect((await portada.boundingBox())?.width, `${donde}: la portada va a todo el ancho`).toBe(
    ancho,
  );
  // El borde común es el de la caja de la portada, no el del título: en la de una persona van primero sus
  // iniciales. Lo primero que se ve en ella (el título, «Volver» o las iniciales) empieza justo ahí.
  const caja = portada.locator("[data-tema='oscuro'] > div");
  const comun = await borde(caja);
  const loPrimero = await caja.evaluate((e) =>
    Math.min(
      ...[...e.querySelectorAll("*")]
        .filter(
          (x) =>
            x.matches("svg") ||
            [...x.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()),
        )
        .map((x) => x.getBoundingClientRect())
        .filter((c) => c.width > 0)
        .map((c) => c.left),
    ),
  );
  expect(loPrimero, `${donde}: la portada empieza en el borde de la página`).toBe(comun);
  expect(
    await borde(page.locator("main > [data-portada] + div")),
    `${donde}: la página empieza donde la portada`,
  ).toBe(comun);
}

/** Dónde empiezan la firma y el pie, y dónde termina la cabecera, en la primera página que se abrió a cada ancho. */
const DEL_MARCO = new Map<number, { readonly donde: string; readonly bordes: readonly number[] }>();

/**
 * La cabecera y el pie miden lo mismo en todas las páginas (EX-33): al ir de una a otra, la firma, el menú y la
 * cuenta no se mueven. Con dos anchos, el logotipo saltaba al pasar de Avisos a Para negocios.
 */
async function revisarQueNoSeMueva(page: Page, ancho: number, donde: string) {
  const bordes = await page.evaluate(() => {
    const caja = (q: string) => document.querySelector(q)?.getBoundingClientRect();
    const cabecera = document.querySelector("header a")?.parentElement?.getBoundingClientRect();
    return [
      caja("header a")?.left ?? -1,
      cabecera?.left ?? -1,
      cabecera?.right ?? -1,
      caja("footer p")?.left ?? -1,
    ];
  });
  // De lado a lado de la pantalla, y el pie empieza donde la firma (RF-TAL-66, EX-33).
  expect(bordes, `${donde}: la cabecera y el pie, de lado a lado`).toEqual([
    bordes[0],
    0,
    ancho,
    bordes[0],
  ]);
  const primera = DEL_MARCO.get(ancho);
  if (!primera) return void DEL_MARCO.set(ancho, { donde, bordes });
  expect(bordes, `${donde}: la cabecera y el pie, donde en «${primera.donde}»`).toEqual(
    primera.bordes,
  );
}

/**
 * Si la página que se está viendo pone su portada. Una dirección que lleva a otra (`llevaA`) termina en la
 * otra: la que se mira es esa, con su portada, y no la que se abrió.
 */
function ponePortada(camino: string): boolean {
  const ruta =
    DONDE[camino] ??
    Object.entries(DONDE).find(([c]) =>
      new RegExp(`^${c.replaceAll(/\$\w+/g, "[^/]+")}$`).test(camino),
    )?.[1];
  return ruta?.portada === true;
}

/** Abre una página y revisa el Marco a los dos anchos y axe en claro y en oscuro. */
async function revisarLaRuta(page: Page, visita: Visita, datos: Datos, quien: string) {
  const direccion = direccionDe(visita.camino, datos);
  const donde = `${quien} en ${visita.camino}`;
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(direccion);
  await expect(
    page.getByRole("heading", { level: 1 }).first(),
    `${donde}: su título`,
  ).toBeVisible();
  await yaCargo(page);
  // Debe quedarse donde se la abrió; una redirección vieja que se declara (`llevaA`) puede terminar en la
  // dirección nueva.
  const llevaA = DONDE[visita.camino]?.llevaA;
  const camino = new URL(page.url()).pathname;
  expect(
    camino === direccion || (llevaA !== undefined && camino.startsWith(llevaA)),
    `${donde}: se abrió la página y no otra (terminó en ${camino})`,
  ).toBe(true);
  // Las pantallas de error y de «no existe» llevan el Marco y un título: sin esto, una ruta que no cargó
  // pasaría todo lo demás.
  for (const clave of ["talento.error.titulo", "talento.no_existe.titulo"] as const)
    await expect(
      page.getByRole("heading", { name: texto(clave) }),
      `${donde}: la página no cargó («${texto(clave)}»)`,
    ).toHaveCount(0);
  for (const ancho of [375, 1280]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    try {
      await revisarMarco(page);
    } catch (falta) {
      throw new Error(`${donde}, a ${ancho}: falta algo del Marco. ${String(falta)}`);
    }
    await revisarPortada(page, ponePortada(camino), `${donde}, a ${ancho}`);
    await revisarQueNoSeMueva(page, ancho, `${donde}, a ${ancho}`);
  }
  await revisarConAxe(page, donde);
}

test.describe("RF-TAL-19: cada ruta del enrutador", () => {
  test.describe.configure({ mode: "serial" });

  let paginas: Paginas;
  let datos: Datos;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(240_000);
    ({ paginas, datos } = await sembrar(browser));
  });

  test.afterAll(async () => {
    for (const page of Object.values(paginas ?? {})) await page.context().close();
  });

  for (const quien of ["visita", "persona", "duena", "equipo"] as const) {
    const suyas = VISITAS.filter((v) => v.quien === quien);
    const nombre = {
      visita: "una visita, sin cuenta",
      persona: "quien busca trabajo",
      duena: "la dueña de un negocio",
      equipo: "quien es del equipo de Coddvisor",
    }[quien];
    test(`RF-TAL-19: ${nombre} ve el Marco completo y pasa axe en ${suyas.length} rutas`, async () => {
      test.setTimeout(60_000 * Math.max(suyas.length, 1));
      for (const v of suyas) await revisarLaRuta(paginas[quien], v, datos, nombre);
    });
  }
});
