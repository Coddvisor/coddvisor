// La raíz: cada página va dentro del Marco, con el nombre completo, la línea
// de servicio privado y el libro de reclamaciones (RF-TAL-19). Aquí también
// se cuenta cada página que se abre (RF-TAL-24, contador.ts).
//
// El menú sale de la ruta activa (EX-26): cada ruta dice su lado, su pestaña y
// su ancho en su `staticData` (menu.ts), y de quién mira (la cuenta y, con un
// negocio, lo que su papel le deja). La raíz lee la cuenta una vez y otra vez
// cada vez que una página invalida lo leído: al abrir un negocio, aceptar una
// invitación o salir. Si la cuenta no responde, se ve el menú de la visita.
//
// Toda página espera esa lectura, menos la que dice `sinEsperarLaCuenta`: la portada se ve apenas arranca el
// programa (EX-20). Ahí la lectura queda en camino (en-camino.ts) y, hasta que llega, la cabecera no dice ni
// «Entrar» ni un nombre. Quien toca un aviso antes de eso ve que la página nueva está cargando.
//
// La portada no se arma aquí: la pone cada página con sus datos (R36). La cabecera la ve y le cede la
// franja sola (Marco); mientras no hay portada (la página carga, falla o no existe), la franja es la de
// la cabecera, y lo que se dice va en su Pagina (estados.tsx).
import type { CuentaActual, MisPermisos } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import {
  IconoAjustes,
  IconoBandeja,
  IconoBuscar,
  IconoCasa,
  IconoEnviar,
  IconoLista,
  IconoMaletin,
  IconoMas,
  IconoSalir,
  IconoTienda,
  IconoUsuario,
  IconoUsuarios,
  Marco,
  Pagina,
} from "@coddvisor/ui-web";
import { createRootRoute, Outlet, useMatches, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import logo from "../../../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg";
import logotipo from "../../../../marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg";
import { avisarQueCambia, huellaDe, seguirElRegreso } from "../al-volver.ts";
import { pedir } from "../cliente.ts";
import { seguirLasVisitas } from "../contador.ts";
import { enCamino, loQueFalta, useLoQueLlego } from "../en-camino.ts";
import { Cargando } from "../estados.tsx";
import { elegirLado, olvidarLado, pasoABuscarTrabajo } from "../lado-elegido.ts";
import { olvidarMensajesAMedias } from "../mensajes-a-medias.ts";
import {
  type AccionDelMenu,
  type ClaveDePestana,
  type DatosDeLaRuta,
  type FilaDeLaCuenta,
  ladoQuePone,
  menuDeLaRuta,
  type Quien,
  VISITA,
} from "../menu.ts";
import { NOVEDADES } from "../mis-novedades.ts";
import { PUBLICAR_AVISOS, puede, REVISAR_POSTULANTES, veSuEquipo } from "../negocio.ts";
import { loQueDiceLaCampana, useNumeroDeNovedades } from "../numero-de-novedades.ts";
import { enlacesDelPie, FraseDelPie, HUECOS, type TextosDelPie } from "../pie.tsx";

const ICONOS_DE_PESTANA: Readonly<Record<ClaveDePestana, ReactNode>> = {
  avisos: <IconoBuscar />,
  para_negocios: <IconoTienda />,
  mis_postulaciones: <IconoEnviar />,
  inicio: <IconoCasa />,
  mis_avisos: <IconoMaletin />,
  postulantes: <IconoBandeja />,
  cifras: <IconoLista />,
  revision: <IconoMaletin />,
};

const ICONOS_DE_ACCION: Readonly<Record<AccionDelMenu["icono"], ReactNode>> = {
  mas: <IconoMas />,
  entrar: <IconoUsuario />,
};

const DEL_PIE: TextosDelPie = {
  frase: texto("talento.marco.frase", HUECOS),
  producto: texto("talento.marco.producto"),
  empresa: texto("talento.marco.empresa"),
  direccionDeLaEmpresa: texto("talento.marco.empresa_direccion"),
  paraNegocios: texto("talento.menu.para_negocios"),
  privacidad: texto("talento.marco.privacidad"),
  libro: texto("talento.marco.libro"),
  direccionDelLibro: texto("talento.marco.libro_direccion"),
};

/** Quien no tiene negocio ni es del equipo: a los demás el pie no les ofrece «Para negocios». */
const esDeQuienBuscaTrabajo = (q: Quien) => !q.tieneNegocio && !q.revisaAvisos && !q.veCifras;

const ICONOS_DE_LA_CUENTA: Readonly<Record<FilaDeLaCuenta["icono"], ReactNode>> = {
  usuario: <IconoUsuario />,
  ajustes: <IconoAjustes />,
  tienda: <IconoTienda />,
  usuarios: <IconoUsuarios />,
  buscar: <IconoBuscar />,
};

/** Lo que el Marco necesita saber de quien mira. */
export interface DelMarco {
  /** El nombre de quien entró, o null si no entró. */
  readonly nombre: string | null;
  readonly quien: Quien;
  /** Quién es y con qué negocio, para saber al volver si cambió (al-volver.ts); null si no respondió. */
  readonly huella: string | null;
  /** Lo que su papel le deja en ese negocio, y en qué locales; null si no tiene o no se supo. */
  readonly permisos?: MisPermisos | null;
  /** Hacían falta los permisos del negocio y no llegaron: al volver se preguntan otra vez (al-volver.ts). */
  readonly faltanPermisos?: boolean;
}

const SIN_CUENTA: DelMarco = { nombre: null, quien: VISITA, huella: null };

/**
 * Quién mira. Nunca falla: si la cuenta no responde (o responde algo que no es suyo), es la visita, y el menú es el de la visita. Con un
 * negocio, también lee lo que su papel le deja; si eso no responde, el menú queda sin Su equipo ni «Publicar».
 */
async function leerQuienMira(): Promise<DelMarco> {
  try {
    const c = await pedir<CuentaActual>("/api/cuenta", { sinCache: true });
    // Una respuesta que no es lo que se esperaba (un portal cautivo que contesta 200 con HTML) es «no respondió».
    if (!c.ok || !c.datos) return { ...SIN_CUENTA, huella: huellaDe(c) };
    const permisos =
      c.datos.negocioActivo !== null
        ? await pedir<MisPermisos>("/api/negocio/permisos", { sinCache: true })
        : null;
    const permisosLeidos = permisos?.ok && permisos.datos ? permisos.datos : null;
    // Un 404 es una respuesta: el negocio ya no es suyo. Lo demás sin lista es un fallo.
    const conGoogle = c.datos.entroCon !== "codigo";
    const sinLado = permisos !== null && !permisos.ok && permisos.estado === 404;
    return {
      nombre: c.datos.nombre,
      huella: huellaDe(c),
      permisos: permisosLeidos,
      faltanPermisos: permisos !== null && permisosLeidos === null && !sinLado,
      quien: {
        entro: true,
        // Con el negocio elegido pero un 404 (suspendida, dada de baja), no hay lado del negocio que ofrecer.
        // Una caída pasajera no se lo quita: el menú queda sin Su equipo ni «Publicar», pero con su negocio.
        tieneNegocio: c.datos.negocioActivo !== null && !sinLado,
        veSuEquipo: permisosLeidos ? veSuEquipo(permisosLeidos) : false,
        revisaPostulantes: permisosLeidos ? puede(permisosLeidos, REVISAR_POSTULANTES) : false,
        publica: permisosLeidos ? puede(permisosLeidos, PUBLICAR_AVISOS) : false,
        // Un servidor de antes no manda la lista: se queda sin el menú del equipo. A quien entró con un código no se
        // le ofrece: el panel se abre solo entrando con Google (RF-TAL-55).
        revisaAvisos: conGoogle && c.datos.partesDelEquipo?.includes("cola") === true,
        veCifras: conGoogle && c.datos.partesDelEquipo?.includes("cifras") === true,
      },
    };
  } catch {
    return SIN_CUENTA;
  }
}

const SIN_DATOS: DatosDeLaRuta = { lado: "ninguno", pestana: null, ancho: "columna" };

/** Lo que la página abierta espera para mostrarse: la cuenta, si se llegó desde la portada antes que ella. */
export function loQueEsperaLaPagina(
  paginas: readonly { readonly loaderData?: unknown; readonly staticData: DatosDeLaRuta }[],
): Promise<unknown> | null {
  if (paginas.at(-1)?.staticData.sinEsperarLaCuenta) return null;
  return loQueFalta(paginas[0]?.loaderData);
}

function Disposicion() {
  const router = useRouter();
  // En null todavía no se sabe quién mira: pasa en la portada, o al salir de ella enseguida.
  const marco = useLoQueLlego(raiz.useLoaderData());
  const nombre = marco?.nombre ?? null;
  const datos = useMatches({ select: (m) => m.at(-1)?.staticData }) ?? SIN_DATOS;
  // Bajo la portada, lo que llega después (la lista del inicio) es lo que empuja el pie.
  const listaEnCamino = useMatches({
    select: (m) => m.some((ruta) => ruta.status === "pending"),
  });
  useEffect(() => seguirLasVisitas(router), [router]);
  // Entró otra cuenta en otra pestaña: hasta que llega lo suyo, no se ve nada de la primera (RF-TAL-10).
  const [cambiando, setCambiando] = useState(false);
  useEffect(
    () =>
      seguirElRegreso(router, undefined, (si) => {
        avisarQueCambia(si);
        if (si) olvidarMensajesAMedias();
        setCambiando(si);
      }),
    [router],
  );

  const huella = marco?.huella ?? null;
  // De la página a la vista, no de la dirección, que cambia un instante antes que ella.
  const camino = useMatches({ select: (m) => m.at(-1)?.pathname ?? null });
  const menu = menuDeLaRuta(datos, marco?.quien ?? null, pasoABuscarTrabajo(huella));
  // El número llega después: la página no lo espera (RF-TAL-63).
  const cuantas = useNumeroDeNovedades(menu.campana && !cambiando ? huella : null);
  // Abrir una página que es de un solo lado lo deja puesto para las que valen para los dos (RF-TAL-59). Solo al
  // abrirla: si con ella abierta entró otra cuenta en otra pestaña, esa no eligió nada.
  const pone = marco ? ladoQuePone(datos, marco.quien) : null;
  const abierta = useRef<string | null>(null);
  useEffect(() => {
    if (huella === null || camino === null || abierta.current === camino) return;
    abierta.current = camino;
    if (pone !== null) elegirLado(huella, pone);
  }, [camino, huella, pone]);
  const alTocar = (pasaA: FilaDeLaCuenta["pasaA"]) =>
    pasaA && huella !== null && marco?.quien.tieneNegocio
      ? () => elegirLado(huella, pasaA)
      : undefined;
  const sinSuPagina =
    (cambiando && !datos.diceSiCambio) || (marco === null && !datos.sinEsperarLaCuenta);
  const alNavegar = (href: string) => void router.navigate({ to: href });
  // Salir cierra la sesión y vuelve al inicio con la web nueva: no queda nada de la cuenta en la memoria.
  const salir = async () => {
    await pedir("/api/auth/sign-out", { metodo: "POST", cuerpo: {} });
    olvidarLado();
    window.location.assign("/");
  };

  return (
    <Marco
      nombre={texto("talento.marco.nombre")}
      producto={texto("talento.marco.producto")}
      lineaPrivada={texto("talento.marco.linea_privada")}
      textoSaltar={texto("talento.marco.saltar")}
      logo={logo}
      logotipo={logotipo}
      medidasDelLogotipo={{ width: 445, height: 67 }}
      hrefInicio={menu.inicio}
      fraseDelPie={<FraseDelPie t={DEL_PIE} />}
      enlacesDelPie={enlacesDelPie(DEL_PIE, {
        conParaNegocios: marco !== null && esDeQuienBuscaTrabajo(marco.quien),
      })}
      nombreDelMenu={texto("talento.menu.nombre")}
      pestanas={menu.pestanas.map((p) => ({
        texto: texto(p.texto),
        href: p.href,
        icono: ICONOS_DE_PESTANA[p.clave],
        marcada: p.marcada,
      }))}
      campana={
        menu.campana
          ? { href: NOVEDADES, marcada: camino === NOVEDADES, ...loQueDiceLaCampana(cuantas) }
          : undefined
      }
      accion={
        menu.accion
          ? {
              texto: texto(menu.accion.texto),
              href: menu.accion.href,
              icono: ICONOS_DE_ACCION[menu.accion.icono],
            }
          : undefined
      }
      cuenta={
        nombre === null
          ? undefined
          : {
              nombre,
              etiqueta: texto("talento.menu.su_cuenta"),
              pestana: texto("talento.menu.cuenta"),
              icono: <IconoUsuario />,
              grupos: [
                ...menu.cuenta.map((grupo) =>
                  grupo.map((f) => ({
                    texto: texto(f.texto),
                    href: f.href,
                    icono: ICONOS_DE_LA_CUENTA[f.icono],
                    actual: f.href === camino,
                    alTocar: alTocar(f.pasaA),
                  })),
                ),
                [
                  {
                    texto: texto("talento.menu.salir"),
                    alElegir: () => void salir(),
                    icono: <IconoSalir />,
                  },
                ],
              ],
            }
      }
      porLlegar={menu.porLlegar}
      pieEnCamino={datos.portada === true && listaEnCamino}
      alNavegar={alNavegar}
      mensajesDe={cambiando ? "" : (marco?.huella ?? undefined)}
    >
      {sinSuPagina ? (
        <Pagina ancho={datos.ancho}>
          <Cargando />
        </Pagina>
      ) : datos.portada ? (
        // La página pone su portada y, debajo, su Pagina.
        <Outlet />
      ) : (
        <Pagina ancho={datos.ancho}>
          <Outlet />
        </Pagina>
      )}
    </Marco>
  );
}

// La carga, el error y lo que no existe van en el enrutador (enrutador.ts), no
// aquí: el de la raíz reemplazaría al Marco y la página quedaría sin él.
export const raiz = createRootRoute({
  beforeLoad: ({ matches }) => ({
    esperaLaCuenta: matches.at(-1)?.staticData?.sinEsperarLaCuenta !== true,
  }),
  // Se lee una vez; una página que cambia la cuenta invalida (router.invalidate). Al volver a leer siempre se
  // espera: lo que se sabía sigue a la vista hasta que llega lo nuevo.
  loader: ({ context, cause }) =>
    context.esperaLaCuenta || cause !== "enter" ? leerQuienMira() : enCamino(leerQuienMira()),
  staleTime: Number.POSITIVE_INFINITY,
  staticData: SIN_DATOS,
  component: Disposicion,
});
