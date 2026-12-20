// Cada ruta del enrutador, con su Marco y sin faltas de axe (RF-TAL-19, EX-18, EX-26).
//
// recorrido.e2e.ts revisa el Marco (el nombre, la línea de servicio privado y el enlace al libro) en cinco
// páginas, y las demás pruebas pasan axe por las suyas; ninguna recorre TODAS las rutas. Sin eso, una página
// nueva, o una que se saliera del Marco, no frenaría nada hasta que alguien la abriera. Esta prueba lee
// `src/enrutador.ts` y las rutas que importa (no una lista a mano), y por cada una, a 375 y a 1280 px:
// - la página se abre de verdad (no es la que lleva a «Entrar» porque faltó una sesión);
// - dice Coddvisor Talento, la línea de servicio privado y el enlace al libro, y tiene un título;
// - pasa axe en claro y en oscuro.
//
// Quién mira cada ruta lo dice `DONDE`. Una ruta nueva que no esté ahí se abre como visita, con un
// identificador cualquiera donde lo pida: el Marco sale igual en una redirección o en un error, así que
// también se frena. Al sumarla a `DONDE` se revisa con los datos de verdad. Una entrada de `DONDE` que ya no
// es ruta del enrutador falla: la ruta cambió de lugar y esta prueba también.
//
// Los datos: la dueña registra su negocio y publica un aviso; quien del equipo lo aprueba (y de ahí sale su
// caso); quien busca trabajo postula. Todo por las rutas del servidor, como en entrevista.e2e.ts. Una sola
// siembra para todas las pruebas del archivo (van en serie, en una base común).
import { readFileSync } from "node:fs";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { api, entrarComo, otraPagina, type Perfil } from "./escenario.ts";
import { ORIGEN } from "./personas.ts";
import { PERSONAS_DE_LAS_RUTAS as PERSONAS } from "./personas-de-las-rutas.ts";
import { revisarConAxe, revisarMarco } from "./revisar.ts";

const perfilDe = (p: { correo: string; nombre: string }): Perfil => ({
  sub: `sub-${crypto.randomUUID()}`,
  email: p.correo,
  email_verified: true,
  name: p.nombre,
});

type Quien = "visita" | "persona" | "duena" | "equipo";

/** Lo que la siembra deja: los identificadores que piden las rutas con `$id`. */
interface Datos {
  readonly aviso: string;
  readonly postulacion: string;
  readonly caso: string;
}

/** Cada ruta con `$id`, y de qué cosa es ese identificador. */
const IDENTIFICADOR: Readonly<Record<string, (d: Datos) => string>> = {
  "/trabajos/$id": (d) => d.aviso,
  "/avisos/$id": (d) => d.aviso,
  "/avisos/$id/postulaciones": (d) => d.aviso,
  "/postulaciones/$id": (d) => d.postulacion,
  "/mis-postulaciones/$id": (d) => d.postulacion,
  "/equipo/$id": (d) => d.caso,
};

/** Quién mira cada ruta del enrutador. Una ruta puede mirarla más de una persona: se muestra distinta. */
const DONDE: Readonly<Record<string, readonly Quien[]>> = {
  "/": ["visita", "persona"],
  "/entrar": ["visita"],
  "/invitacion": ["visita"],
  "/trabajos/$id": ["visita", "persona"],
  "/cuenta": ["persona", "duena"],
  "/abrir-negocio": ["persona"],
  "/perfil": ["persona"],
  "/mis-postulaciones": ["persona"],
  "/mis-postulaciones/$id": ["persona"],
  "/avisos": ["duena"],
  "/avisos/nuevo": ["duena"],
  "/avisos/$id": ["duena"],
  "/avisos/$id/postulaciones": ["duena"],
  "/postulaciones/$id": ["duena"],
  "/negocio/equipo": ["duena"],
  "/equipo": ["equipo"],
  "/equipo/$id": ["equipo"],
};

/**
 * Las rutas del enrutador, leídas de su código: las que importa de `./rutas/` (la raíz no es una página) y el
 * `path` de cada `createRoute`. El enrutador no se importa porque trae las imágenes y los estilos de Vite,
 * que Playwright no sabe cargar; por eso, además, se comprueba que salgan tantas como hijas declara.
 */
function rutasDelEnrutador(): string[] {
  const aqui = (archivo: string) => new URL(`../src/${archivo}`, import.meta.url);
  const enrutador = readFileSync(aqui("enrutador.ts"), "utf8");
  const archivos = [...enrutador.matchAll(/from "\.\/rutas\/([\w-]+)\.tsx"/g)]
    .map((m) => m[1] ?? "")
    .filter((a) => a !== "raiz");
  const caminos = archivos.flatMap((a) =>
    [
      ...readFileSync(aqui(`rutas/${a}.tsx`), "utf8").matchAll(
        /createRoute\(\{[^}]*?path:\s*"([^"]+)"/gs,
      ),
    ].map((m) => m[1] ?? ""),
  );
  const hijas = (enrutador.match(/addChildren\(\[([^\]]*)\]/s)?.[1] ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  if (caminos.length !== hijas.length)
    throw new Error(
      `El enrutador declara ${hijas.length} rutas y se leyeron ${caminos.length}: ${caminos.join(", ")}`,
    );
  if (new Set(caminos).size !== caminos.length)
    throw new Error(`Una ruta repetida entre ${caminos.join(", ")}`);
  return caminos;
}

const CAMINOS = rutasDelEnrutador();

interface Visita {
  readonly camino: string;
  readonly quien: Quien;
  /** La ruta está en `DONDE`: se abre con sus datos y debe quedarse donde se la abrió. */
  readonly conocida: boolean;
}

const VISITAS: readonly Visita[] = CAMINOS.flatMap((camino): Visita[] => {
  const quienes = DONDE[camino];
  return quienes
    ? quienes.map((quien) => ({ camino, quien, conocida: true }))
    : [{ camino, quien: "visita", conocida: false }];
});

/** La dirección que se abre: el camino, con su identificador si lo pide. */
function direccionDe(camino: string, datos: Datos | null): string {
  if (!camino.includes("$id")) return camino;
  return camino.replace("$id", IDENTIFICADOR[camino]?.(datos as Datos) ?? crypto.randomUUID());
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

  return {
    paginas: { visita, persona, duena, equipo },
    datos: { aviso, postulacion: postulada.datos.id, caso },
  };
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
  if (visita.conocida)
    expect(new URL(page.url()).pathname, `${donde}: se abrió la página y no otra`).toBe(direccion);
  for (const ancho of [375, 1280]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    try {
      await revisarMarco(page);
    } catch (falta) {
      throw new Error(`${donde}, a ${ancho}: falta algo del Marco. ${String(falta)}`);
    }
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

  test("RF-TAL-19: el enrutador se leyó entero y cada ruta de DONDE existe en él", () => {
    for (const camino of ["/", "/entrar", "/cuenta", "/avisos", "/mis-postulaciones", "/equipo"])
      expect(CAMINOS).toContain(camino);
    const sobran = Object.keys(DONDE).filter((c) => !CAMINOS.includes(c));
    expect(sobran, "rutas de DONDE que el enrutador ya no tiene").toEqual([]);
    const sinIdentificador = CAMINOS.filter((c) => c.includes("$id") && !(c in IDENTIFICADOR));
    // Una ruta nueva con $id se abre con un identificador cualquiera hasta que se sume a IDENTIFICADOR.
    expect(
      Object.keys(IDENTIFICADOR).filter((c) => !CAMINOS.includes(c)),
      "rutas de IDENTIFICADOR que el enrutador ya no tiene",
    ).toEqual([]);
    test.info().annotations.push(
      ...CAMINOS.filter((c) => !(c in DONDE)).map((c) => ({
        type: "ruta nueva",
        description: `${c}: se abre como visita; súmela a DONDE para verla con sus datos`,
      })),
      ...sinIdentificador.map((c) => ({
        type: "ruta nueva con $id",
        description: `${c}: se abre con un identificador cualquiera; súmela a IDENTIFICADOR`,
      })),
    );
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
