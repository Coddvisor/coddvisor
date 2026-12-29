// Quienes postulan a un aviso del negocio (RF-TAL-10 y 12). La lista no trae
// datos personales y verla no gasta lecturas; abrir una sí, y la pantalla lo
// dice antes. Abierta, se responde con los toques que da el servidor (hoy «Me
// interesa», «Para la próxima» o «Esta vez no», con un motivo de la lista).
//
// La lista es la ruta madre y la ficha su hija (R12, decisión 8): abrir una ficha no pide la lista otra vez.
// La ficha nunca se pide antes de tocarla, porque pedirla gasta una lectura (RF-TAL-10).
//
// Desde R4 (RF-TAL-11, 13 y 14): cada fila dice su entrevista; abierta, la
// postulación trae su entrevista (invitar, cancelar, ver el celular), la
// conversación con la persona y lo que pasó, sin gastar otra lectura.
//
// Aquí van las rutas y lo que cargan. Lo que se ve está en postulantes.tsx, que baja aparte: lo pide solo un negocio, y
// así quien busca trabajo no lo descarga (RF-TAL-27).
import type { Aviso, PostulacionLeida } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, Encabezado, hayLadoALado, Titulo } from "@coddvisor/ui-web";
import { createRoute, lazyRouteComponent, notFound, redirect } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { catalogos } from "../catalogos.ts";
import { operar, pedir, type Respuesta } from "../cliente.ts";
import { primeraPagina as primerosMensajes } from "../conversacion.tsx";
import { EnlaceALaPagina } from "../enlaces.ts";
import { type Fallo, textoDelFallo } from "../fallo.ts";
import { misPermisos } from "../negocio.ts";
import {
  avisosDelSelector,
  type DeLaPortada,
  dejarLeidos,
  type FichaAbierta,
  type LoLeido,
  leerLista,
  leerSeguimiento,
  opcionesPublicadas,
  pedirAvisosConPostulantes,
  rutaDeMensajes,
} from "../postulantes-del-aviso.ts";
import { seVenTodas } from "../vista-de-postulantes.ts";
import { raiz } from "./raiz.tsx";

function PortadaDePostulantes({ puesto, volver }: DeLaPortada) {
  return (
    <Encabezado
      portada="baja"
      titulo={texto("talento.postulantes.titulo")}
      bajada={puesto}
      volver={volver}
    />
  );
}

/** La lista y la ficha, que bajan juntas y a la vez que sus datos: al abrir ya están. */
const bajar = siYaNoEsta(() => import("./postulantes.tsx"));
const Postulantes = lazyRouteComponent(bajar, "Postulantes");
const Ficha = lazyRouteComponent(bajar, "Ficha");

/**
 * Lo que el negocio no puede arreglar desde aquí: a entrar; o, con un 404, si
 * la cuenta ya no es parte del negocio, «Ya no tiene acceso a este negocio»
 * (RF-TAL-18), y si lo es, que no existe.
 */
async function aOtraPagina(r: Respuesta<unknown> & { ok: false }): Promise<void> {
  if (r.estado === 401 || r.clave === "talento.errores.sin_sesion")
    throw redirect({ to: "/entrar" });
  if (r.estado === 404) {
    await misPermisos();
    throw notFound();
  }
}

/**
 * «Postulantes» del menú (RF-TAL-49): lleva al aviso con más personas esperando o, si ninguna espera, al más reciente;
 * sin ninguno, a Mis avisos. Cuál es lo dice el servidor. Toma el lugar de la página nueva: «Atrás» no cae aquí.
 */
export const postulantes = createRoute({
  getParentRoute: () => raiz,
  path: "/postulantes",
  staticData: { lado: "negocio", pestana: "postulantes", ancho: "columna" },
  loader: async ({ abortController }): Promise<never> => {
    const r = await pedirAvisosConPostulantes();
    if (!r.ok) {
      if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
      // Si ya no es parte del negocio, se dice (RF-TAL-18). Si lo es, es un servidor de antes de R41, sin esta ruta.
      if (r.estado !== 404) throw new Error(r.clave);
      await misPermisos();
    }
    const avisos = r.ok ? r.datos.avisos : [];
    const [primero] = avisos;
    if (!primero) throw redirect({ to: "/avisos", replace: true });
    // Si se fue a otra página antes de que llegaran, no quedan guardados para quien mire después.
    if (!abortController.signal.aborted) dejarLeidos(avisos);
    throw redirect({ to: "/avisos/$id/postulaciones", params: { id: primero.id }, replace: true });
  },
});

export const postulacionesDelAviso = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos/$id/postulaciones",
  staticData: { lado: "negocio", pestana: "postulantes", ancho: "ancha", portada: true },
  // Al salir no queda en la memoria: trae los nombres de quienes el negocio ya abrió (RF-TAL-10).
  gcTime: 0,
  loader: async ({
    params,
    location,
  }): Promise<{
    aviso: Aviso;
    /** La lista, o null si no se pidió: con una ficha abierta en el teléfono no se ve. */
    leido: LoLeido | null;
    /** A qué otros avisos se puede cambiar desde aquí. */
    avisos: Awaited<ReturnType<typeof avisosDelSelector>>;
  }> => {
    const conLista = hayLadoALado() || /\/postulaciones\/?$/u.test(location.pathname);
    const [aviso, lista, avisos] = await Promise.all([
      pedir<Aviso>(`/api/talento/avisos/${params.id}`),
      conLista ? leerLista(params.id, seVenTodas()) : null,
      avisosDelSelector(),
      Postulantes.preload?.(),
    ]);
    if (!aviso.ok) {
      await aOtraPagina(aviso);
      if (aviso.estado === 403) throw redirect({ to: "/entrar" });
      throw new Error(aviso.clave);
    }
    const conLeido = (leido: LoLeido | null) => ({ aviso: aviso.datos, leido, avisos });
    if (!lista) return conLeido(null);
    if (lista.ok) {
      const publicadas = await opcionesPublicadas(aviso.datos);
      return conLeido({ lista: lista.datos, fallo: null, publicadas });
    }
    await aOtraPagina(lista);
    // Sin permiso de revisar en ese local: se dice en la página, no es un error de ella.
    if (lista.estado === 403) return conLeido({ lista: null, fallo: lista, publicadas: [] });
    throw new Error(lista.clave);
  },
  // Elegir una ficha no pide la lista otra vez ni pierde lo cargado con «Ver más».
  shouldReload: ({ cause }) => cause === "enter",
  component: function PostulantesDelAviso() {
    return <Postulantes portada={(datos) => <PortadaDePostulantes {...datos} />} />;
  },
});

/**
 * La postulación que la dirección de antes acaba de leer: la de ahora no la pide otra vez. Se usa una vez.
 */
let recienLeida: PostulacionLeida | null = null;

/** Abrirla gasta una lectura del día. El op_id se reusa si la red falló, para no gastar dos. */
const leer = (id: string) =>
  operar<PostulacionLeida>(`leer:${id}`, `/api/talento/negocio/postulaciones/${id}/leer`, {});

/** La dirección de antes que no se pudo abrir: sin lecturas hoy, sin permiso o con el aviso retirado. */
function NoSeAbrio({ fallo }: { fallo: Fallo }) {
  return (
    <>
      <Titulo>{texto("talento.postulantes.titulo")}</Titulo>
      <AvisoDeError>{textoDelFallo(fallo)}</AvisoDeError>
      <EnlaceALaPagina to="/avisos">{texto("talento.avisos.titulo")}</EnlaceALaPagina>
    </>
  );
}

export const postulacion = createRoute({
  getParentRoute: () => postulacionesDelAviso,
  path: "$postulacion",
  staticData: {
    lado: "negocio",
    pestana: "postulantes",
    ancho: "ancha",
    portada: true,
    siCambiaQuienMira: "/avisos/$id/postulaciones",
  },
  // Nunca antes de tocarla: pedirla gasta una lectura (RF-TAL-10).
  preload: false,
  // Al salir de ella no queda en la memoria: ni sus datos personales, ni en qué iba la última vez.
  gcTime: 0,
  loader: async ({ params }): Promise<FichaAbierta | { leida: null; fallo: Fallo }> => {
    // Abrirla gasta una lectura del día: la lista lo dijo antes de llegar aquí.
    const anterior = recienLeida?.id === params.postulacion ? recienLeida : null;
    recienLeida = null;
    const [r, cat] = await Promise.all([
      anterior ? { ok: true as const, datos: anterior } : leer(params.postulacion),
      catalogos(),
      Ficha.preload?.(),
    ]);
    if (!r.ok) {
      await aOtraPagina(r);
      // Sin lecturas hoy, sin permiso o con el aviso retirado por el equipo (409): se dice en la página.
      if ([403, 409, 422].includes(r.estado)) return { leida: null, fallo: r };
      throw new Error(r.clave);
    }
    // Una ficha pedida bajo otro aviso va al suyo, sin pedirla otra vez.
    if (r.datos.avisoId !== params.id) {
      recienLeida = r.datos;
      throw redirect({
        to: "/avisos/$id/postulaciones/$postulacion",
        params: { id: r.datos.avisoId, postulacion: r.datos.id },
        replace: true,
      });
    }
    // La entrevista y la conversación, desde «Me interesa»; leerlas no gasta lecturas.
    // Si lo leído ya dice «Me interesa», los mensajes van a la vez que lo demás.
    const conversacion = () => primerosMensajes(rutaDeMensajes(params.postulacion));
    const [seguimiento, aLaVez] = await Promise.all([
      leerSeguimiento(params.postulacion),
      r.datos.situacion === "me_interesa" ? conversacion() : null,
    ]);
    const situacion = seguimiento.ok ? seguimiento.datos.situacion : r.datos.situacion;
    const mensajes = situacion === "me_interesa" ? (aLaVez ?? (await conversacion())) : null;
    return {
      leida: r.datos,
      cat,
      seguimiento: seguimiento.ok ? seguimiento.datos : null,
      falloDelSeguimiento: seguimiento.ok ? null : seguimiento,
      mensajes,
      fallo: null,
    };
  },
  component: Ficha,
});

/** La dirección de antes: lleva a la ficha dentro de su aviso. */
export const postulacionDeAntes = createRoute({
  getParentRoute: () => raiz,
  path: "/postulaciones/$id",
  // Sin abrirla no se sabe de qué aviso es: si cambia quién mira, a Mis avisos.
  staticData: {
    lado: "negocio",
    pestana: "postulantes",
    ancho: "columna",
    siCambiaQuienMira: "/avisos",
  },
  preload: false,
  loader: async ({ params }): Promise<Fallo> => {
    const r = await leer(params.id);
    if (!r.ok) {
      await aOtraPagina(r);
      // Sin lecturas hoy, sin permiso o con el aviso retirado por el equipo (409): se dice en la página, porque
      // sin leerla no se sabe de qué aviso es.
      if ([403, 409, 422].includes(r.estado)) return r;
      throw new Error(r.clave);
    }
    recienLeida = r.datos;
    throw redirect({
      to: "/avisos/$id/postulaciones/$postulacion",
      params: { id: r.datos.avisoId, postulacion: r.datos.id },
      replace: true,
    });
  },
  component: SinAbrir,
});

function SinAbrir() {
  const fallo = postulacionDeAntes.useLoaderData();
  return <NoSeAbrio fallo={fallo} />;
}
