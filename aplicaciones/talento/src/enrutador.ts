// El enrutador de la web: todas las rutas, en un solo lugar. main.tsx lo pinta; menu.test.ts lo recorre
// para frenar la ruta que no declara su lado, su pestaña y su ancho (EX-26).
import { createRouter } from "@tanstack/react-router";
import { seAcomodaAlTerminar } from "./desplazamiento.ts";
import { Cargando, ErrorDeLaPagina, NoExiste } from "./estados.tsx";
import { abrirNegocio } from "./rutas/abrir-negocio.tsx";
import { avisos } from "./rutas/avisos.tsx";
import { cifras } from "./rutas/cifras.tsx";
import { corregirRuc } from "./rutas/corregir-ruc.tsx";
import { cuenta } from "./rutas/cuenta.tsx";
import { editarAviso, nuevoAviso } from "./rutas/editar-aviso.tsx";
import { entrar } from "./rutas/entrar.tsx";
import { casoDelEquipo, equipo, fichaDelEquipo, mensajeDelEquipo } from "./rutas/equipo.tsx";
import { equipoDeCoddvisor } from "./rutas/equipo-de-coddvisor.tsx";
import { esperarAntesDeQuitarLaAnterior, inicio, portadaDelInicio } from "./rutas/inicio.tsx";
import { inicioDelNegocio } from "./rutas/inicio-del-negocio.tsx";
import { invitacion } from "./rutas/invitacion.tsx";
import { invitacionAlEquipo } from "./rutas/invitacion-al-equipo.tsx";
import { miNegocio } from "./rutas/mi-negocio.tsx";
import { misPostulaciones } from "./rutas/mis-postulaciones.tsx";
import { novedades } from "./rutas/novedades.tsx";
import { paraNegocios } from "./rutas/para-negocios.tsx";
import { perfil } from "./rutas/perfil.tsx";
import {
  postulacion,
  postulacionDeAntes,
  postulacionesDelAviso,
  postulantes,
} from "./rutas/postulaciones.tsx";
import { raiz } from "./rutas/raiz.tsx";
import { integrantes } from "./rutas/su-equipo.tsx";
import { ficha, fichaDeAntes } from "./rutas/trabajos.tsx";
import { miPostulacion } from "./rutas/una-postulacion.tsx";

export const router = createRouter({
  routeTree: raiz.addChildren([
    portadaDelInicio.addChildren([inicio]),
    entrar,
    paraNegocios,
    cuenta,
    abrirNegocio,
    corregirRuc,
    inicioDelNegocio,
    avisos,
    nuevoAviso,
    editarAviso,
    ficha,
    fichaDeAntes,
    equipo,
    cifras,
    equipoDeCoddvisor,
    casoDelEquipo,
    mensajeDelEquipo,
    fichaDelEquipo,
    perfil,
    misPostulaciones,
    novedades,
    miPostulacion,
    postulantes,
    postulacionesDelAviso.addChildren([postulacion]),
    postulacionDeAntes,
    integrantes,
    miNegocio,
    invitacion,
    invitacionAlEquipo,
  ]),
  // Al cambiar de página, la página sube al principio (desplazamiento.ts).
  scrollRestoration: ({ location }) => seAcomodaAlTerminar(location.pathname),
  // Dentro del Marco: cada página dice Coddvisor Talento, también al fallar (RF-TAL-19).
  defaultPendingComponent: Cargando,
  defaultErrorComponent: ErrorDeLaPagina,
  defaultNotFoundComponent: NoExiste,
});

const yaArranco = router.subscribe("onResolved", () => {
  esperarAntesDeQuitarLaAnterior();
  yaArranco();
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
