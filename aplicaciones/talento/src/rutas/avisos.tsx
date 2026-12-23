// Mis avisos (RF-TAL-03 a 06): la ruta, lo que carga y lo que otras páginas usan de un aviso. Sin sesión, a entrar.
// Solo los de los locales donde la cuenta publica o revisa (RF-TAL-18); si ya no es parte del negocio, se dice.
// Lo que se ve está en lista-de-mis-avisos.tsx, que baja aparte: lo pide solo un negocio, y así quien busca
// trabajo no lo descarga (RF-TAL-27).
import type { Aviso, GrupoDeAvisos, MisAvisos } from "@coddvisor/empleo/contratos";
import type { MiNegocio, MisPermisos } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { pedir } from "../cliente.ts";
import { misPermisos, sinNegocio } from "../negocio.ts";
import { grupoPedido } from "../vuelta-a-mis-avisos.ts";
import { raiz } from "./raiz.tsx";

/** El nombre de cada situación del aviso, en el catálogo. */
export const SITUACIONES: Readonly<Record<Aviso["situacion"], string>> = {
  borrador: "talento.situaciones.borrador",
  en_revision: "talento.situaciones.en_revision",
  publicado: "talento.situaciones.publicado",
  pausado: "talento.situaciones.pausado",
  rechazado: "talento.situaciones.rechazado",
  cerrado: "talento.situaciones.cerrado",
};

/** Los avisos que ya salieron a la vista: pueden tener quienes postulan. */
export const CON_POSTULACIONES: ReadonlySet<Aviso["situacion"]> = new Set([
  "publicado",
  "pausado",
  "cerrado",
]);

export const ruta = (grupo?: GrupoDeAvisos, cursor?: string): string => {
  const q = new URLSearchParams({ ...(grupo ? { grupo } : {}), ...(cursor ? { cursor } : {}) });
  return `/api/talento/avisos${q.size > 0 ? `?${q}` : ""}`;
};

/** La primera página del filtro; sin uno, la que elige el servidor: los abiertos o, si no hay, todos. */
async function misAvisos(grupo?: GrupoDeAvisos): Promise<MisAvisos> {
  const r = await pedir<MisAvisos>(ruta(grupo));
  if (r.ok) return r.datos;
  if (r.estado === 403) throw redirect({ to: "/entrar" });
  if (r.estado === 404) return sinNegocio();
  throw new Error(r.clave);
}

/** El local de un aviso, si el negocio tiene más de uno: con uno solo no hace falta decirlo. */
export function localDelAviso(locales: MiNegocio["locales"], a: Aviso): string {
  if (locales.length < 2) return "";
  return locales.find((l) => l.id === a.establecimientoId)?.nombre ?? "";
}

/** Lo que el negocio tiene que saber de un aviso que no está a la vista. */
export function notaDelAviso(a: Aviso, publica: boolean): string | null {
  if (a.situacion === "en_revision") return texto("talento.avisos.en_revision_texto");
  // Quien no publica en ese local se entera de lo que pasó, sin pedirle lo que no puede hacer.
  if (a.situacion === "pausado")
    return texto(publica ? "talento.avisos.pausado_texto" : "talento.avisos.pausado_sin_publicar");
  if (a.situacion === "rechazado" && a.motivoDelEquipo)
    return texto(
      publica ? "talento.avisos.rechazado_texto" : "talento.avisos.rechazado_sin_publicar",
      {
        motivo: texto(`talento.motivos_del_equipo.${a.motivoDelEquipo}`),
      },
    );
  return null;
}

/** La pantalla, que baja junto con sus datos: al abrir ya está. */
const Lista = lazyRouteComponent(() => import("./lista-de-mis-avisos.tsx"), "ListaDeMisAvisos");

export interface LoCargado {
  readonly lista: MisAvisos;
  readonly permisos: MisPermisos;
  readonly locales: MiNegocio["locales"];
}

/** Lo que la pantalla ya leyó al tocar un filtro: la ruta no lo pide otra vez. Se usa una vez. */
let recienLeido: { readonly grupo: GrupoDeAvisos; readonly datos: LoCargado } | null = null;
export function dejarLeido(grupo: GrupoDeAvisos, datos: LoCargado): void {
  recienLeido = { grupo, datos };
}

const avisos_ = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "ancha" },
  // Siempre escrito, aunque vacío: si falta, el enrutador deja pasar lo que llegó en la dirección.
  validateSearch: (s: Record<string, unknown>): { grupo?: GrupoDeAvisos | undefined } => ({
    grupo: grupoPedido(s.grupo),
  }),
  loaderDeps: ({ search }) => ({ grupo: search.grupo }),
  loader: async ({ deps: { grupo } }): Promise<LoCargado> => {
    const leido = recienLeido;
    recienLeido = null;
    if (leido && leido.grupo === grupo) return leido.datos;
    const [lista] = await Promise.all([misAvisos(grupo), Lista.preload?.()]);
    // Sin los nombres de los locales, la lista se ve igual, solo que sin decirlos.
    const [permisos, negocio] = await Promise.all([
      misPermisos(),
      pedir<MiNegocio>("/api/negocio"),
    ]);
    return { lista, permisos, locales: negocio.ok ? negocio.datos.locales : [] };
  },
  component: function Avisos() {
    const datos = avisos_.useLoaderData();
    return <Lista {...datos} pedido={avisos_.useSearch().grupo} />;
  },
});

export { avisos_ as avisos };
