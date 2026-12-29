// El correo que lleva el código para entrar a Talento (RF-TAL-55; R47). Dice lo mismo a
// todos: no lleva el nombre de nadie, ni enlaces, ni el código en el asunto, que es lo
// que muestra un celular bloqueado. La única imagen es el logo, con la misma dirección
// para todos: no cuenta quién lo abrió.
import { armarCarta, type CartaArmada } from "@coddvisor/correo";
import { IDIOMA, texto } from "@coddvisor/textos/correo";

/** El logo que publica la web de Talento con nombre fijo (aplicaciones/talento/vite.config.ts). */
export const LOGO_DEL_CORREO = "/logo-correo.png";

export function cartaDelCodigo(
  origen: string,
  codigo: string,
  minutosQueVale: number,
): CartaArmada {
  const minutos = String(minutosQueVale);
  return armarCarta({
    idioma: IDIOMA,
    asunto: texto("talento.correo_del_codigo.asunto"),
    adelanto: texto("talento.correo_del_codigo.adelanto", { minutos }),
    marca: {
      logo: `${origen}${LOGO_DEL_CORREO}`,
      nombre: texto("talento.correo_del_codigo.empresa"),
      producto: texto("talento.correo_del_codigo.producto"),
    },
    rotulo: texto("talento.correo_del_codigo.rotulo"),
    titulo: texto("talento.correo_del_codigo.titulo"),
    cuerpo: [
      { parrafo: texto("talento.correo_del_codigo.escribalo") },
      { codigo },
      { parrafo: texto("talento.correo_del_codigo.vale", { minutos }) },
    ],
    notas: [
      {
        destacado: texto("talento.correo_del_codigo.no_lo_pidio"),
        texto: texto("talento.correo_del_codigo.no_haga_nada"),
      },
      { texto: texto("talento.correo_del_codigo.no_lo_de") },
    ],
    pie: [
      texto("talento.correo_del_codigo.pie_dinero"),
      texto("talento.correo_del_codigo.pie_lema"),
      texto("talento.correo_del_codigo.pie_privado"),
    ],
  });
}
