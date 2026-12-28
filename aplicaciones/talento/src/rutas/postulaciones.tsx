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
import type {
  Aviso,
  Catalogos,
  FichaPublica,
  PostulacionesDelAviso,
  PostulacionLeida,
  Seguimiento,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, Encabezado, hayLadoALado, Titulo } from "@coddvisor/ui-web";
import { createRoute, lazyRouteComponent, notFound, redirect } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { catalogos } from "../catalogos.ts";
import { operar, pedir, type Respuesta } from "../cliente.ts";
import { type PrimeraPagina, primeraPagina as primerosMensajes } from "../conversacion.tsx";
import { EnlaceALaPagina } from "../enlaces.ts";
import { type Fallo, textoDelFallo } from "../fallo.ts";
import { misPermisos } from "../negocio.ts";
import {
  type DeLaPortada,
  leerSeguimiento,
  opcionesPublicadas,
  rutaDeLaLista,
  rutaDeMensajes,
} from "../postulantes-del-aviso.ts";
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

export const postulacionesDelAviso = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos/$id/postulaciones",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "comun", portada: true },
  loader: async ({
    params,
    location,
  }): Promise<{
    aviso: Aviso;
    pagina: PostulacionesDelAviso | null;
    fallo: Fallo | null;
    /** Si la lista se pidió: con una ficha abierta en el teléfono no se ve, y no se pide. */
    pedida: boolean;
    /** Las opciones con su identificador, para decir a cuál postuló cada quien. */
    publicadas: FichaPublica["opciones"];
  }> => {
    const conLista = hayLadoALado() || /\/postulaciones\/?$/u.test(location.pathname);
    const [aviso, pagina] = await Promise.all([
      pedir<Aviso>(`/api/talento/avisos/${params.id}`),
      conLista ? pedir<PostulacionesDelAviso>(rutaDeLaLista(params.id)) : null,
      Postulantes.preload?.(),
    ]);
    if (!aviso.ok) {
      await aOtraPagina(aviso);
      if (aviso.estado === 403) throw redirect({ to: "/entrar" });
      throw new Error(aviso.clave);
    }
    const base = { aviso: aviso.datos, publicadas: [] };
    if (!pagina) return { ...base, pagina: null, fallo: null, pedida: false };
    if (pagina.ok)
      return {
        ...base,
        publicadas: await opcionesPublicadas(aviso.datos),
        pagina: pagina.datos,
        fallo: null,
        pedida: true,
      };
    await aOtraPagina(pagina);
    // Sin permiso de revisar en ese local: se dice en la página, no es un error de ella.
    if (pagina.estado === 403) return { ...base, pagina: null, fallo: pagina, pedida: true };
    throw new Error(pagina.clave);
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
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "comun", portada: true },
  // Nunca antes de tocarla: pedirla gasta una lectura (RF-TAL-10).
  preload: false,
  // Al salir de ella no queda en la memoria: ni sus datos personales, ni en qué iba la última vez.
  gcTime: 0,
  loader: async ({
    params,
  }): Promise<
    | {
        leida: PostulacionLeida;
        cat: Catalogos;
        seguimiento: Seguimiento | null;
        /** Si no llegó en qué va (la entrevista, lo que pasó), se dice en la página. */
        falloDelSeguimiento: Fallo | null;
        mensajes: PrimeraPagina | null;
        fallo: null;
      }
    | { leida: null; fallo: Fallo }
  > => {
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
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "columna" },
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
