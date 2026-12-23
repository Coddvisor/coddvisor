// El borrador, la carga y las rutas de «Publicar un aviso» (RF-TAL-03 a 06, EX-12). Lo que se ve está en
// editor-de-aviso.tsx, que baja aparte: lo pide solo quien publica, y así quien busca trabajo no lo descarga
// (RF-TAL-27). Si al llegar una versión nueva ese archivo ya no está, el enrutador recarga la página una vez.
import type { Aviso, AvisoGuardado } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, notFound, redirect } from "@tanstack/react-router";
import { catalogos } from "../catalogos.ts";
import { operar, pedir, quedoSinSaberse, type Respuesta } from "../cliente.ts";
import { misPermisos, sinNegocio } from "../negocio.ts";
import { raiz } from "./raiz.tsx";

export interface OpcionEnPantalla {
  readonly clave: string;
  sueldo: string;
  unidad: string;
  horas: string;
  dias: string;
  personas: string;
}
export type CampoDeOpcion = "sueldo" | "unidad" | "horasPorSemana" | "diasPorSemana" | "personas";

/** Un guardado que salió y no tuvo respuesta: puede que el servidor ya lo haya hecho. */
export interface Envio {
  readonly metodo: "POST" | "PUT";
  readonly ruta: string;
  readonly cuerpo: Record<string, unknown>;
  /** Lo que decía el aviso, para saber si ahora se manda otra cosa. */
  readonly firma: string;
  /** La huella de lo escrito al enviarlo, para saber si después se escribió más. */
  readonly escrito: string;
}

/**
 * Los guardados que van en camino, por aviso. Quien sale del editor y vuelve antes de que
 * terminen espera a saber cómo quedaron: si no, el editor nuevo no sabría que el aviso quizá ya
 * existe, guardaría encima con otro op_id y diría que otra persona lo cambió.
 */
const enCamino = new Map<string, Promise<void>>();

/**
 * Envía un guardado. Cada guardado sube una versión: si el servidor responde otra, alguien
 * más cambió el aviso después, y esa versión no se toma por la nuestra (se pisaría).
 */
export async function enviarGuardado(id: string, e: Envio): Promise<Respuesta<AvisoGuardado>> {
  const enviado = operar<AvisoGuardado>(`guardar:${id}`, e.ruta, {
    metodo: e.metodo,
    cuerpo: e.cuerpo,
  });
  const fin = enviado.then(
    () => {},
    () => {},
  );
  enCamino.set(id, fin);
  void fin.then(() => {
    if (enCamino.get(id) === fin) enCamino.delete(id);
  });
  const r = await enviado;
  const esperada = Number(e.cuerpo.version ?? 0) + 1;
  if (r.ok && r.datos.version !== esperada)
    return { ok: false, estado: 409, clave: "talento.errores.aviso_cambio" };
  return r;
}

/** Lo que se escribe fuera de las opciones, con el nombre de cada campo del formulario. */
export interface Campos {
  readonly local: string;
  readonly oficio: string;
  readonly puesto: string;
  readonly tareas: string;
  readonly experiencia: string;
}

/** Lo escrito, para saber si ya es lo guardado. La clave de cada opción no cuenta. */
export const huella = (campos: Campos, opciones: readonly OpcionEnPantalla[]) =>
  JSON.stringify([campos, opciones.map(({ clave: _, ...o }) => o)]);

/** Lo escrito y sin guardar, con la versión del aviso que se veía al escribirlo. */
export interface Borrador {
  readonly id: string;
  readonly version: number | null;
  readonly campos: Campos;
  readonly opciones: OpcionEnPantalla[];
  readonly sinGuardar: Envio | null;
  /** El paso en que se quedó: al volver se sigue ahí. */
  readonly paso: NumeroDePaso;
}

/**
 * En la memoria de la página, por membresía (una cuenta en un negocio) y aviso: un recargo lo
 * borra y nada queda en el navegador. Si en otra pestaña entra otra cuenta, lo escrito por la
 * primera no se le muestra a la segunda.
 */
export const borradores = new Map<string, Borrador>();

/** Al salir de la cuenta o al olvidarla: no queda nada escrito de ella. */
export function olvidarBorradoresDeAvisos() {
  borradores.clear();
}

/**
 * Los editores abiertos, por aviso («nuevo» el del formulario nuevo). El cargador puede correr otra
 * vez con el editor abierto (al volver a la pestaña, si al-volver.ts decide releer): entonces no
 * toca lo escrito, porque el editor mismo repite su envío y, si se le adelantan, creería que otra
 * persona cambió el aviso.
 */
export const abiertos = new Set<string>();

/**
 * Un guardado sin respuesta que sí llegó deja el aviso en otra versión. Repetirlo con su
 * op_id no escribe nada (el aviso ya pasó la versión que lleva) y dice si esa versión es la
 * nuestra: entonces lo escrito después se conserva sobre ella; si no, guardó otra persona.
 */
async function ponerAlDiaElBorrador(membresiaId: string, aviso: Aviso) {
  const clave = `${membresiaId}:${aviso.id}`;
  const quedo = borradores.get(clave);
  const envio = quedo?.sinGuardar;
  // Si sigue en la versión sobre la que salió, no llegó: lo escrito vale tal cual.
  if (abiertos.has(aviso.id) || !quedo || !envio) return;
  if (aviso.version === Number(envio.cuerpo.version ?? 0)) return;
  const r = await enviarGuardado(aviso.id, envio);
  // Sin saberlo no se decide: se vuelve a intentar la página y lo escrito sigue.
  if (!r.ok && quedoSinSaberse(r)) throw new Error(r.clave);
  if (!r.ok) return;
  if (huella(quedo.campos, quedo.opciones) === envio.escrito) borradores.delete(clave);
  else borradores.set(clave, { ...quedo, version: r.datos.version, sinGuardar: null });
}

/**
 * El aviso nuevo que quedó sin respuesta puede existir ya. Entonces no se escribe «otro»
 * encima (al guardar se repetiría aquel envío y este lo pisaría): se abre el suyo, con lo
 * escrito.
 */
async function abrirElQueYaSeCreo(membresiaId: string) {
  const claveNueva = `${membresiaId}:nuevo`;
  const antes = borradores.get(claveNueva);
  if (antes) await enCamino.get(antes.id);
  const quedo = borradores.get(claveNueva);
  if (abiertos.has("nuevo") || !quedo?.sinGuardar) return;
  const r = await pedir<Aviso>(`/api/talento/avisos/${quedo.id}`);
  if (!r.ok) {
    if (r.estado === 404) return;
    throw new Error(r.clave);
  }
  borradores.delete(claveNueva);
  borradores.set(`${membresiaId}:${quedo.id}`, quedo);
  throw redirect({ to: "/avisos/$id", params: { id: quedo.id }, search: { guardado: true } });
}

async function cargar(id: string | null) {
  const [negocio, cat] = await Promise.all([
    pedir<MiNegocio>("/api/negocio"),
    catalogos(),
    Editor.preload?.(),
  ]);
  if (!negocio.ok) {
    if (negocio.estado === 401) throw redirect({ to: "/entrar" });
    if (negocio.estado === 404) return sinNegocio();
    throw new Error(negocio.clave);
  }
  const permisos = await misPermisos();
  let aviso: Aviso | null = null;
  if (id) {
    await enCamino.get(id);
    const r = await pedir<Aviso>(`/api/talento/avisos/${id}`);
    if (!r.ok) {
      if (r.estado === 403) throw redirect({ to: "/entrar" });
      if (r.estado === 404) throw notFound();
      throw new Error(r.clave);
    }
    aviso = r.datos;
    await ponerAlDiaElBorrador(permisos.membresiaId, aviso);
  }
  return { negocio: negocio.datos, catalogos: cat, aviso, permisos };
}

export type NumeroDePaso = 1 | 2 | 3;
export const enUnPaso = (n: unknown): NumeroDePaso => (n === 2 || n === 3 ? n : 1);

/** El editor, que baja junto con los datos de su página: al abrir ya está. */
const Editor = lazyRouteComponent(() => import("./editor-de-aviso.tsx"), "Editor");

export const nuevoAviso = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos/nuevo",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "ancha" },
  loader: async () => {
    const datos = await cargar(null);
    await abrirElQueYaSeCreo(datos.permisos.membresiaId);
    return datos;
  },
  // Sin mostrar antes la visita anterior: ese editor volvería a anotar lo escrito como
  // de un aviso nuevo justo cuando se descubre que ya existe.
  gcTime: 0,
  // Otra cuenta, u otro negocio, es otro editor: lo escrito en este no pasa al de la otra.
  component: function NuevoAviso() {
    const datos = nuevoAviso.useLoaderData();
    return <Editor key={datos.permisos.membresiaId} {...datos} />;
  },
});

export const editarAviso = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos/$id",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "ancha" },
  // Recién guardado desde «Publicar un aviso»: la página lo dice al abrir, en el paso donde se guardó.
  validateSearch: (s: Record<string, unknown>): { guardado?: true; paso?: NumeroDePaso } => ({
    ...(s.guardado === true ? { guardado: true } : {}),
    ...(s.paso === 2 || s.paso === 3 ? { paso: s.paso } : {}),
  }),
  loader: ({ params }) => cargar(params.id),
  // Al volver se lee de nuevo, sin mostrar antes lo de la visita anterior: el editor parte
  // de la versión vigente y con ella decide si lo escrito todavía vale.
  gcTime: 0,
  component: function EditarAviso() {
    const datos = editarAviso.useLoaderData();
    const { guardado, paso } = editarAviso.useSearch();
    return (
      <Editor
        key={`${datos.permisos.membresiaId}-${datos.aviso?.id}-${datos.aviso?.situacion}`}
        {...datos}
        recienGuardado={guardado === true}
        pasoInicial={enUnPaso(paso)}
      />
    );
  },
});
