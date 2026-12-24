// Las rutas del equipo de Coddvisor (RF-TAL-06). Sus pantallas (pantallas-del-equipo.tsx) bajan aparte:
// quien busca trabajo y quien contrata no las descargan (RF-TAL-27). Quien no es del equipo no ve nada.
import type { Caso, Catalogos, Cola, MensajeACoddvisor } from "@coddvisor/empleo/contratos";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import type { Estado } from "./pantallas-del-equipo.tsx";
import { raiz } from "./raiz.tsx";

/** Las pantallas, que bajan junto con los datos de su página: al abrir ya están. */
const Equipo = lazyRouteComponent(() => import("./pantallas-del-equipo.tsx"), "Equipo");
const CasoDelEquipo = lazyRouteComponent(
  () => import("./pantallas-del-equipo.tsx"),
  "CasoDelEquipo",
);
const MensajeDelEquipo = lazyRouteComponent(
  () => import("./pantallas-del-equipo.tsx"),
  "MensajeDelEquipo",
);

type SituacionDeLaApp = "sin_anotar" | "pendiente" | "activo";
type PasoDeLaApp = Extract<Estado, { paso: "anotar" | "codigo" }>;

const pasoDeLaApp = (situacion: SituacionDeLaApp): PasoDeLaApp =>
  situacion === "sin_anotar"
    ? { paso: "anotar" }
    : { paso: "codigo", direccion: null, pendiente: situacion === "pendiente" };

async function estadoDelEquipo(): Promise<Estado> {
  const cola = await pedir<Cola>("/api/equipo/talento/revisiones");
  if (cola.ok) return { paso: "cola", cola: cola.datos, cat: await catalogos() };
  // Sin el segundo paso, sin ser del equipo o con un rol que no ve la cola, la
  // cola responde que no existe (R13, decisión 6). El segundo paso dice si es del
  // equipo, y la cuenta, qué partes ve su rol.
  if (cola.estado !== 404) throw new Error(cola.clave);
  const app = await pedir<{ situacion: SituacionDeLaApp }>("/api/equipo/segundo-paso");
  if (app.estado === 401) throw redirect({ to: "/entrar" });
  if (!app.ok) return { paso: "fuera" };
  // Es del equipo. Si su rol no ve la cola, el código no se la abre: se dice y no
  // se le pide, o lo pediría sin fin. Si la cuenta no responde, se sigue al código.
  const cuenta = await pedir<CuentaActual>("/api/cuenta", { sinCache: true });
  if (cuenta.ok && cuenta.datos.partesDelEquipo?.includes("cola") === false)
    return { paso: "sin_la_cola" };
  return pasoDeLaApp(app.datos.situacion);
}

/**
 * Lo que falta para abrir un mensaje que está en la cola: el código de la app. La cola se abre con una entrada
 * reciente con Google, y un mensaje no, porque dice quién lo escribió (RF-TAL-06, R50). Si esa entrada también
 * venció, el código abre las dos. Nulo si no es eso: ya no está en la cola, no es del equipo, o el rol no ve los
 * mensajes y el código no se los abriría. Si algo no respondió, lo dice: no se sabe qué falta.
 */
async function loQueFaltaParaElMensaje(id: string): Promise<PasoDeLaApp | null> {
  const [cola, app, cuenta] = await Promise.all([
    pedir<Cola>("/api/equipo/talento/revisiones"),
    pedir<{ situacion: SituacionDeLaApp }>("/api/equipo/segundo-paso"),
    pedir<CuentaActual>("/api/cuenta", { sinCache: true }),
  ]);
  for (const r of [cola, app, cuenta])
    if (!r.ok && ![401, 403, 404].includes(r.estado)) throw new Error(r.clave);
  const puedeEstar = cola.ok
    ? cola.datos.mensajes?.some((m) => m.id === id) === true
    : cola.estado === 404;
  if (!puedeEstar || !app.ok) return null;
  if (cuenta.ok && cuenta.datos.partesDelEquipo?.includes("mensajes") === false) return null;
  return pasoDeLaApp(app.datos.situacion);
}

export const equipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo",
  // Angosta, como en la maqueta: anotar la app y dar el código se llenan, y la cola entra en ese ancho.
  staticData: { lado: "equipo", pestana: "revision", ancho: "angosta" },
  loader: async () => {
    const [estado] = await Promise.all([estadoDelEquipo(), Equipo.preload?.()]);
    return estado;
  },
  // Al volver se lee de nuevo, sin mostrar antes la visita anterior: lo que se acaba de resolver ya no está.
  gcTime: 0,
  component: function PaginaDelEquipo() {
    return <Equipo inicial={equipo.useLoaderData()} leer={estadoDelEquipo} />;
  },
});

export const casoDelEquipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/$id",
  staticData: { lado: "equipo", pestana: "revision", ancho: "angosta" },
  loader: async ({ params }): Promise<{ caso: Caso; cat: Catalogos }> => {
    const [r, cat] = await Promise.all([
      pedir<Caso>(`/api/equipo/talento/revisiones/${params.id}`),
      catalogos(),
      CasoDelEquipo.preload?.(),
    ]);
    if (!r.ok) {
      // Sin el segundo paso vigente, o un caso que no existe, responde 404 (R13,
      // decisión 6): el panel dice cuál es, y si falta el código lo pide.
      if (r.estado === 404) throw redirect({ to: "/equipo" });
      throw new Error(r.clave);
    }
    return { caso: r.datos, cat };
  },
  component: function PaginaDelCaso() {
    return <CasoDelEquipo {...casoDelEquipo.useLoaderData()} />;
  },
});

export const mensajeDelEquipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/mensaje/$id",
  staticData: { lado: "equipo", pestana: "revision", ancho: "angosta" },
  loader: async ({
    params,
  }): Promise<{ mensaje: MensajeACoddvisor; cat: Catalogos } | { falta: PasoDeLaApp }> => {
    const [r, cat] = await Promise.all([
      pedir<MensajeACoddvisor>(`/api/equipo/talento/mensajes/${params.id}`),
      catalogos(),
      MensajeDelEquipo.preload?.(),
    ]);
    if (!r.ok) {
      if (r.estado !== 404) throw new Error(r.clave);
      // Sin el segundo paso vigente se pide aquí mismo; uno que ya no está, o nadie del equipo, va a la cola.
      const falta = await loQueFaltaParaElMensaje(params.id);
      if (!falta) throw redirect({ to: "/equipo" });
      return { falta };
    }
    return { mensaje: r.datos, cat };
  },
  // Lo que alguien escribió no se queda en la memoria de la página al salir de aquí.
  gcTime: 0,
  component: function PaginaDelMensaje() {
    const datos = mensajeDelEquipo.useLoaderData();
    const { id } = mensajeDelEquipo.useParams();
    if ("falta" in datos) return <Equipo key={id} inicial={datos.falta} paraUnMensaje />;
    return <MensajeDelEquipo key={datos.mensaje.id} {...datos} />;
  },
});
