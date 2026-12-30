// La carga y las rutas de «Publicar un aviso» (RF-TAL-03 a 06, EX-12). Lo que se ve está en
// editor-de-aviso.tsx, que baja aparte: lo pide solo quien publica, y así quien busca trabajo no lo descarga
// (RF-TAL-27). Si al llegar una versión nueva ese archivo ya no está, el enrutador recarga la página una vez.
import type { Aviso, ParaPublicar } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, notFound, redirect } from "@tanstack/react-router";
import { aLoMas } from "../a-lo-mas.ts";
import { conSuPantalla, siYaNoEsta } from "../archivo-aparte.ts";
import {
  abrirElQueYaSeCreo,
  enCamino,
  enUnPaso,
  type NumeroDePaso,
  ponerAlDiaElBorrador,
} from "../borradores-de-avisos.ts";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import { misPermisos, sinNegocio } from "../negocio.ts";
import { puestosDelPais } from "../puestos/cargar.ts";
import { raiz } from "./raiz.tsx";

/** Cuánto se espera a lo que solo ayuda: las publicaciones que quedan y la lista de puestos. */
const ESPERA_DE_LAS_AYUDAS = 2_000;

async function cargar(id: string | null) {
  const [negocio, cat, antes] = await Promise.all([
    pedir<MiNegocio>("/api/negocio"),
    catalogos(),
    aLoMas(pedir<ParaPublicar>("/api/talento/para-publicar"), ESPERA_DE_LAS_AYUDAS),
  ]);
  if (!negocio.ok) {
    if (negocio.estado === 401) throw redirect({ to: "/entrar" });
    if (negocio.estado === 404) return sinNegocio();
    throw new Error(negocio.clave);
  }
  const [permisos, puestos] = await Promise.all([
    misPermisos(),
    aLoMas(puestosDelPais(negocio.datos.empresa.paisCodigo), ESPERA_DE_LAS_AYUDAS),
  ]);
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
  // Lo que se sabe antes de publicar y la lista de puestos ayudan: si no llegan, se publica igual.
  return {
    negocio: negocio.datos,
    catalogos: cat,
    aviso,
    permisos,
    puestos,
    paraPublicar: antes?.ok ? antes.datos : null,
  };
}

/** El editor, que baja junto con los datos de su página: al abrir ya está. */
const Editor = lazyRouteComponent(
  siYaNoEsta(() => import("./editor-de-aviso.tsx")),
  "Editor",
);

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
  component: conSuPantalla(Editor, function NuevoAviso() {
    const datos = nuevoAviso.useLoaderData();
    return <Editor key={datos.permisos.membresiaId} {...datos} />;
  }),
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
  component: conSuPantalla(Editor, function EditarAviso() {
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
  }),
});
