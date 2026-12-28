// Mis avisos con la lista y los permisos simulados en la respuesta del servidor: así salen las seis
// situaciones a la vez, con el puesto que cada prueba necesita. Lo usan mis-avisos.e2e.ts y
// datos-al-limite.e2e.ts.
import { texto } from "@coddvisor/textos";
import { expect, type Page } from "@playwright/test";
import { ORIGEN, PERSONAS } from "./personas.ts";

export const SITUACIONES = [
  "borrador",
  "en_revision",
  "publicado",
  "pausado",
  "rechazado",
  "cerrado",
] as const;

/** El puesto de cada aviso simulado, si la prueba no pide otro. */
export const puesto = (s: string) => `Puesto ${s}`;

/** Las que ya salieron a la vista: pueden tener quienes postulan. */
const YA_SALIO: ReadonlySet<string> = new Set(["publicado", "pausado", "cerrado"]);
export const MOTIVO = "no_es_un_trabajo";

/** Lo que va tras /aviso/ en el aviso publicado. */
export const DIRECCION = "ayudante-de-cocina-ab23cd";
/** Sin nadie que espere, y sin plazo a la vista. */
const SIN_NUMEROS = {
  esperanRespuesta: null as number | null,
  leEscribieron: null as number | null,
  postularon: null as number | null,
  vencido: false,
  diasParaVencer: null as number | null,
  porVencer: false,
  zonaHoraria: "America/Lima",
};

const ids = SITUACIONES.map(() => crypto.randomUUID());
export const local = crypto.randomUUID();

export const avisos = (puestoDe: (s: string) => string) =>
  SITUACIONES.map((situacion, i) => ({
    id: ids[i] ?? "",
    establecimientoId: local,
    oficio: "cocina",
    puesto: puestoDe(situacion),
    tareas: "Ayudar en la cocina.",
    pideExperiencia: false,
    situacion,
    version: 1,
    motivoDelEquipo: situacion === "rechazado" ? MOTIVO : null,
    publicadoEn: YA_SALIO.has(situacion) ? "2026-12-01T12:00:00Z" : null,
    venceEn: situacion === "publicado" ? "2027-01-15T12:00:00Z" : null,
    opciones: [],
    direccion: situacion === "publicado" ? DIRECCION : null,
    ...SIN_NUMEROS,
  }));

/** Un aviso con lo que la prueba necesita, sobre el publicado. */
export const avisoCon = (cambios: Record<string, unknown>) => ({
  ...avisos(puesto).find((a) => a.situacion === "publicado"),
  id: crypto.randomUUID(),
  ...cambios,
});

export async function entrar(page: Page) {
  await page.route("https://accounts.google.com/**", async (ruta) => {
    const pedido = new URL(ruta.request().url());
    const r = await fetch(`${ORIGEN}/__prueba/codigo`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sub: "sub-duena-de-mis-avisos",
        email: PERSONAS.duenaMisAvisos.correo,
        email_verified: true,
        name: PERSONAS.duenaMisAvisos.nombre,
      }),
    });
    const { codigo } = (await r.json()) as { codigo: string };
    const vuelta = new URL(pedido.searchParams.get("redirect_uri") ?? "");
    vuelta.searchParams.set("code", codigo);
    vuelta.searchParams.set("state", pedido.searchParams.get("state") ?? "");
    await ruta.fulfill({ status: 302, headers: { location: vuelta.toString() } });
  });
  await page.goto("/entrar");
  await page.getByRole("button", { name: texto("talento.entrar.boton") }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
}

/** Lo que responde Mis avisos según lo pedido: el filtro y el cursor. */
export type Respuesta = (pedido: URLSearchParams) => unknown;

/** Todos los avisos en una página, bajo el filtro que se pida. */
const enUnaPagina =
  (lista: readonly unknown[]): Respuesta =>
  (q) => ({
    avisos: lista,
    grupo: q.get("grupo") ?? "todos",
    cuentas: { abiertos: 0, porVencer: 0, cerrados: 0, todos: lista.length },
    siguiente: null,
  });

/** Entra y deja a Mis avisos con lo que se le pasa, sin abrirlo todavía. */
export async function simular(page: Page, permisos: readonly string[], responde: Respuesta) {
  await entrar(page);
  await page.route(
    (u) => u.pathname === "/api/talento/avisos",
    (ruta) => ruta.fulfill({ json: responde(new URL(ruta.request().url()).searchParams) }),
  );
  await page.route("**/api/negocio/permisos", (ruta) =>
    ruta.fulfill({ json: { permisos: permisos.map((codigo) => ({ codigo, locales: null })) } }),
  );
}

/** Lo que responde el servidor del plan: cuántas publicaciones usó este mes y cuántas trae. */
export const usoDelPlan = (usadas: number, delMes = 3) => ({
  plan: "talento.planes.gratis",
  usadas,
  delMes,
  vuelven: "2027-01-01",
});
export const simularUso = (page: Page, uso: ReturnType<typeof usoDelPlan>) =>
  page.route("**/api/talento/publicaciones-del-mes", (ruta) => ruta.fulfill({ json: uso }));

/** Abre Mis avisos con un aviso en cada situación y los permisos que se le pasan. */
export async function verMisAvisos(
  page: Page,
  permisos: readonly string[],
  puestoDe: (s: string) => string = puesto,
  /** Lo que llevan además los que ya salieron a la vista. */
  conNumeros: (s: string) => Record<string, unknown> = () => ({}),
) {
  const lista = avisos(puestoDe).map((a) =>
    YA_SALIO.has(a.situacion) ? { ...a, ...conNumeros(a.situacion) } : a,
  );
  await simular(page, permisos, enUnaPagina(lista));
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: puestoDe("publicado") })).toBeVisible();
}

/** Abre Mis avisos de un negocio que todavía no publicó ninguno. */
export async function verMisAvisosSinAvisos(page: Page, permisos: readonly string[]) {
  await simular(page, permisos, enUnaPagina([]));
  await page.goto("/avisos");
  await expect(page.getByRole("heading", { name: texto("talento.avisos.titulo") })).toBeVisible();
}
