// Las rutas del equipo de Coddvisor (RF-TAL-06, RF-TAL-47, RF-TAL-54): qué se lee antes de pintar y quién llega.
// Las pantallas y lo que solo usa el equipo, en su propio archivo: revision-del-equipo.tsx.
import type { CambioDeFicha, Caso, Catalogos } from "@coddvisor/empleo/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import { estadoDelEquipo } from "../estado-del-equipo.ts";
import { raiz } from "./raiz.tsx";

const pantallas = siYaNoEsta(() => import("./revision-del-equipo.tsx"));
const Equipo = lazyRouteComponent(pantallas, "Equipo");
const CasoDelEquipo = lazyRouteComponent(pantallas, "CasoDelEquipo");
const MensajeDelEquipo = lazyRouteComponent(pantallas, "MensajeDelEquipo");

const UnCambioDeFicha = lazyRouteComponent(pantallas, "UnCambioDeFicha");

export const equipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo",
  // Angosta, como en la maqueta: anotar la app y dar el código se llenan, y la cola entra en ese ancho.
  staticData: { lado: "equipo", pestana: "revision", ancho: "angosta" },
  loader: async () => {
    const estado = await estadoDelEquipo();
    if (estado.paso === "a_las_cifras") throw redirect({ to: "/equipo/cifras" });
    return estado;
  },
  // Al volver se lee de nuevo, sin mostrar antes la visita anterior: lo que se acaba de resolver ya no está.
  gcTime: 0,
  component: Equipo,
});

export const casoDelEquipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/$id",
  staticData: { lado: "equipo", pestana: "revision", ancho: "angosta" },
  loader: async ({ params }): Promise<{ caso: Caso; cat: Catalogos }> => {
    const [r, cat] = await Promise.all([
      pedir<Caso>(`/api/equipo/talento/revisiones/${params.id}`),
      catalogos(),
    ]);
    if (!r.ok) {
      // Sin el segundo paso vigente, o un caso que no existe, responde 404 (R13,
      // decisión 6): el panel dice cuál es, y si falta el código lo pide.
      if (r.estado === 404) throw redirect({ to: "/equipo" });
      throw new Error(r.clave);
    }
    return { caso: r.datos, cat };
  },
  component: CasoDelEquipo,
});

export const mensajeDelEquipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/mensaje/$id",
  staticData: { lado: "equipo", pestana: "revision", ancho: "angosta" },
  loader: async ({ params }) => (await pantallas()).leerElMensaje(params.id),
  // Lo que alguien escribió no se queda en la memoria de la página al salir de aquí.
  gcTime: 0,
  component: MensajeDelEquipo,
});

/** El cambio de nombre o de frase de un negocio (RF-TAL-54). Leerlo queda anotado. */
export const fichaDelEquipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/ficha/$id",
  staticData: { lado: "equipo", pestana: "revision", ancho: "angosta" },
  loader: async ({ params }): Promise<{ cambio: CambioDeFicha; cat: Catalogos }> => {
    const [r, cat] = await Promise.all([
      pedir<CambioDeFicha>(`/api/equipo/talento/cambios-de-ficha/${params.id}`),
      catalogos(),
    ]);
    if (!r.ok) {
      // Como un caso: ya no espera, o falta entrar. El panel dice cuál es.
      if (r.estado === 404) throw redirect({ to: "/equipo" });
      throw new Error(r.clave);
    }
    return { cambio: r.datos, cat };
  },
  // Lo que alguien escribió no se queda en la memoria de la página al salir de aquí.
  gcTime: 0,
  component: UnCambioDeFicha,
});
