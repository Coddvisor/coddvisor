// El correo que invita a una persona al equipo de Coddvisor (RF-TAL-52; R44): quién la
// invita, con qué rol, hasta cuándo vale y un solo botón. La única imagen es el logo,
// la misma para todos: no cuenta quién lo abrió.
import { armarCarta, type CartaArmada } from "@coddvisor/correo";
import type { InvitacionEnCarta } from "@coddvisor/identidad/servidor";
import { fechaCompleta, formatoDe, hora, IDIOMA, texto } from "@coddvisor/textos/correo";
import { LOGO_DEL_CORREO } from "./correo-del-codigo.ts";

export interface CartaDeLaInvitacion extends InvitacionEnCarta {
  readonly origen: string;
  /** El país de la zona horaria: dice cómo se escribe la fecha. */
  readonly pais: string;
}

export function cartaDeLaInvitacion(i: CartaDeLaInvitacion): CartaArmada {
  const vence = {
    fecha: fechaCompleta(i.venceEn, i.zona, formatoDe(i.pais)),
    hora: hora(i.venceEn, i.zona),
  };
  const { invita, nombre } = i;
  return armarCarta({
    idioma: IDIOMA,
    asunto: texto("talento.correo_de_la_invitacion.asunto", { invita }),
    adelanto: texto("talento.correo_de_la_invitacion.adelanto", vence),
    marca: {
      logo: `${i.origen}${LOGO_DEL_CORREO}`,
      nombre: texto("talento.correo_del_codigo.empresa"),
      producto: texto("talento.correo_del_codigo.producto"),
    },
    rotulo: texto("talento.correo_de_la_invitacion.rotulo"),
    titulo: texto("talento.correo_de_la_invitacion.titulo"),
    cuerpo: [
      { parrafo: texto("talento.correo_de_la_invitacion.saludo", { nombre }) },
      {
        parrafo: texto("talento.correo_de_la_invitacion.invita", {
          invita,
          rol: texto(i.claveDelRol),
        }),
      },
      { boton: texto("talento.correo_de_la_invitacion.boton"), direccion: i.enlace },
      { parrafo: texto("talento.correo_de_la_invitacion.con_google") },
      { parrafo: texto("talento.correo_de_la_invitacion.vale", vence) },
    ],
    notas: [
      {
        destacado: texto("talento.correo_de_la_invitacion.no_la_esperaba"),
        texto: texto("talento.correo_de_la_invitacion.no_haga_nada"),
      },
    ],
    pie: [
      texto("talento.correo_del_codigo.pie_lema"),
      texto("talento.correo_del_codigo.pie_privado"),
    ],
  });
}
