// Quien vuelve a esta pestaña puede haber cambiado de cuenta en otra: se lee quién mira, para que el marco
// no siga diciendo el nombre de la primera (raiz.tsx). La página se vuelve a leer solo si cambió la cuenta o
// el negocio elegido, o si el menú quedó sin lo del negocio porque los permisos fallaron y ya responden.
//
// Si no cambiaron, o la cuenta no responde, no se toca nada: volver a correr los cargadores gastaba una
// lectura del día y anotaba un acceso a los datos de quien postuló que nadie hizo (RF-TAL-12), devolvía las
// listas a la primera página y, sin red, cambiaba por un error lo que se estaba escribiendo. No sirve filtrar
// qué rutas se invalidan: el enrutador vuelve a leer igual las demás.
import type { CuentaActual, MisPermisos } from "@coddvisor/identidad/contratos";
import { pedir, type Respuesta } from "./cliente.ts";
import { loQueLlego } from "./en-camino.ts";
import type { DatosDeLaRuta } from "./menu.ts";

/**
 * Quién es y con qué negocio. Vacía si no hay sesión; null si la cuenta no respondió (sin red, caída, o un
 * portal cautivo que contesta 200 con HTML): entonces no se sabe, y no es un cambio.
 */
export function huellaDe(r: Respuesta<CuentaActual>): string | null {
  if (r.ok)
    return typeof r.datos?.id === "string" ? `${r.datos.id} ${r.datos.negocioActivo}` : null;
  return r.estado === 401 ? "" : null;
}

/** La cuenta de una huella, para decir en un pedido de quién es (cliente.ts, `deLaCuenta`). */
export const cuentaDe = (huella: string): string => huella.split(" ", 1)[0] ?? "";
/** Y su negocio elegido, para lo mismo (`delNegocio`). */
export const negocioDe = (huella: string): string => huella.split(" ")[1] ?? "";

/** Si los permisos ya responden: con la lista, o con un 404 (ya no hay lado del negocio que ofrecer). */
async function yaRespondenLosPermisos(): Promise<boolean> {
  const r = await pedir<MisPermisos>("/api/negocio/permisos", { sinCache: true });
  return r.ok ? Array.isArray(r.datos?.permisos) : r.estado === 404;
}

/** Lo que de `document` y de `window` se usa: la prueba pone los suyos. */
export interface DeLaPagina {
  readonly documento: EventTarget & { readonly visibilityState: string };
  readonly ventana: EventTarget;
}

type ALaQueQueda = NonNullable<DatosDeLaRuta["siCambiaQuienMira"]>;

export interface EnrutadorDelMarco {
  /** La primera ruta es la raíz: lo que leyó dice quién se está mostrando. */
  readonly state: {
    readonly matches: readonly {
      readonly loaderData?: unknown;
      readonly staticData?: Pick<DatosDeLaRuta, "siCambiaQuienMira">;
    }[];
  };
  navigate(a: { to: ALaQueQueda; params: true; replace: true }): Promise<void>;
  invalidate(opciones?: { readonly sync?: boolean }): Promise<void>;
  clearCache(): void;
}

let cambiando = false;

/** Se vio que entró otra cuenta en otra pestaña y todavía no llega lo suyo. */
export function avisarQueCambia(si: boolean): void {
  cambiando = si;
}

/**
 * Quién mira en este momento, fuera de una pantalla: para lo que llega cuando ya se cerró. null si no se sabe:
 * la cuenta no respondió, todavía viene en camino (en-camino.ts), o está cambiando y el marco dice la de antes.
 */
export function quienMira(router: Pick<EnrutadorDelMarco, "state">): string | null {
  if (cambiando) return null;
  return loQueDiceElMarco(router)?.huella ?? null;
}

/** Lo que la raíz leyó de quien mira; null si no leyó nada todavía o si viene en camino (la portada). */
const loQueDiceElMarco = (router: Pick<EnrutadorDelMarco, "state">) =>
  loQueLlego(
    router.state.matches[0]?.loaderData as
      | { huella?: string | null; faltanPermisos?: boolean }
      | undefined,
  );

/** Corre `hacer` cada vez que la persona vuelve a la pestaña. Devuelve cómo dejar de escuchar. */
export function alVolverALaPestana(
  hacer: () => Promise<void>,
  { documento, ventana }: DeLaPagina = { documento: document, ventana: window },
): () => void {
  // Volver avisa dos veces (se ve y recibe el foco): se hace una.
  let haciendo = false;
  const alVolver = async () => {
    if (documento.visibilityState !== "visible" || haciendo) return;
    haciendo = true;
    try {
      await hacer();
    } finally {
      haciendo = false;
    }
  };
  const escuchar = () => void alVolver();
  documento.addEventListener("visibilitychange", escuchar);
  ventana.addEventListener("focus", escuchar);
  return () => {
    documento.removeEventListener("visibilitychange", escuchar);
    ventana.removeEventListener("focus", escuchar);
  };
}

/**
 * Al volver, lee quién mira y vuelve a leer la página solo si cambió. Devuelve cómo dejar de escuchar.
 * `cambiando` se llama con true al ver que mira otra cuenta u otro negocio, y con false cuando la página ya es
 * la suya: mientras tanto, lo de la primera no se pinta.
 */
export function seguirElRegreso(
  router: EnrutadorDelMarco,
  pagina?: DeLaPagina,
  cambiando: (si: boolean) => void = () => {},
): () => void {
  return alVolverALaPestana(async () => {
    const hoy = huellaDe(await pedir<CuentaActual>("/api/cuenta", { sinCache: true }));
    const marco = loQueDiceElMarco(router);
    // Si la primera página todavía carga, o la cuenta viene en camino, no hay nada a la vista con qué comparar.
    if (!marco || hoy === null) return;
    const otro = hoy !== marco.huella;
    // Con otra cuenta u otro negocio, lo leído antes no vuelve a la vista con «Atrás» (RF-TAL-10): invalidar
    // solo vuelve a leer la página abierta, así que lo demás se borra de la memoria.
    // Si el marco no sabía quién miraba, no se sabe que sea otra: esconder la página borraría lo que se escribe.
    if (otro && typeof marco.huella === "string") {
      cambiando(true);
      router.clearCache();
      try {
        // Una postulación abierta no se abre otra vez a nombre de quien no la tocó: queda la lista en su lugar.
        const to = router.state.matches.at(-1)?.staticData?.siCambiaQuienMira;
        if (to) await router.navigate({ to, params: true, replace: true });
        // Con `sync` espera a que lo nuevo llegue: sin él, termina antes y lo de la primera seguiría a la vista.
        await router.invalidate({ sync: true });
      } finally {
        cambiando(false);
      }
    } else if (otro || (marco.faltanPermisos && (await yaRespondenLosPermisos()))) {
      if (otro) router.clearCache();
      await router.invalidate();
    }
  }, pagina);
}
