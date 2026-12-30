// Un fallo que la pantalla dice con su propio texto, sin salir de la página.
// Algunas frases llevan un dato que manda el servidor en el detalle (el tope de
// lecturas, el tope de mensajes, el plazo en días): se pone en su hueco. Las
// que dicen desde cuándo se puede volver a hacer algo eligen su frase entera,
// una para hoy y otra para los demás días, con la hora (EX-19).
import { type ClavesDeFecha, texto } from "@coddvisor/textos";
import { cuantoEsperar } from "./entrada.ts";
import { frase } from "./formato.ts";
import { claveSegunCantidad } from "./plural.ts";

export type Fallo = { readonly clave: string; readonly detalle?: readonly string[] };

const tal = (v: string) => v;

/** El plazo para proponer una entrevista, que viene de la política: con uno, «dentro del próximo día», no «1 días». */
const plazoEnDias = (v: string) =>
  texto(
    claveSegunCantidad(v, {
      una: "talento.plazo.un_dia",
      varias: "talento.plazo.varios_dias",
    }),
    { dias: v },
  );

const HUECO: Readonly<Record<string, readonly [string, (v: string) => string]>> = {
  "talento.errores.sin_lecturas": ["tope", tal],
  "talento.errores.tope_de_mensajes": ["tope", tal],
  "talento.errores.entrevista_fuera_de_plazo": ["plazo", plazoEnDias],
  "identidad.codigo.errores.espera": ["espera", (v) => cuantoEsperar(Number(v))],
  "identidad.codigo.errores.tope": ["espera", (v) => cuantoEsperar(Number(v))],
  "talento.entrar.tope_en_otra_app": ["espera", (v) => cuantoEsperar(Number(v))],
  "identidad.codigo.errores.no_coincide": ["quedan", tal],
  "identidad.codigo.errores.agotado": ["veces", tal],
};

/** Los fallos que dicen desde cuándo: el detalle trae el instante. */
const DESDE: Readonly<Record<string, ClavesDeFecha>> = {
  "talento.errores.cupo_lleno": {
    hoy: "talento.errores.cupo_lleno_hoy",
    otro: "talento.errores.cupo_lleno",
  },
  "talento.errores.tope_de_reportes": {
    hoy: "talento.errores.tope_de_reportes_hoy",
    otro: "talento.errores.tope_de_reportes",
  },
  "identidad.errores.app_en_espera": {
    hoy: "identidad.errores.app_en_espera_hoy",
    otro: "identidad.errores.app_en_espera_hasta",
  },
  "identidad.errores.tope_de_invitaciones_al_equipo": {
    hoy: "identidad.errores.tope_de_invitaciones_al_equipo_hoy",
    otro: "identidad.errores.tope_de_invitaciones_al_equipo_hasta",
  },
  "talento.errores.tope_de_mensajes_a_coddvisor": {
    hoy: "talento.errores.tope_de_mensajes_a_coddvisor_hoy",
    otro: "talento.errores.tope_de_mensajes_a_coddvisor",
  },
};

/** El tope del perfil que se pasó: el detalle trae cuál y su máximo (RF-TAL-53). */
const TOPE_DEL_PERFIL: Readonly<Record<string, string>> = {
  oficios: "talento.errores.tope_de_oficios",
  trabajosAnteriores: "talento.errores.tope_de_trabajos_anteriores",
  distritos: "talento.errores.tope_de_distritos",
};

/**
 * Lo que dice un fallo. Una pantalla que baja aparte pasa el `texto` de su propia puerta (el equipo de Coddvisor), donde
 * viven también los errores que solo ella puede recibir.
 */
export function textoDelFallo(f: Fallo, dice: typeof texto = texto): string {
  if (f.clave === "talento.errores.tope_del_perfil") {
    const [campo = "", tope] = f.detalle ?? [];
    const suya = TOPE_DEL_PERFIL[campo];
    return suya && tope ? texto(suya, { tope }) : texto(f.clave);
  }
  const desde = DESDE[f.clave];
  const instante = f.detalle?.[0];
  if (desde && instante) return frase(desde, instante);
  const hueco = HUECO[f.clave];
  if (!hueco) return dice(f.clave);
  const [nombre, formato] = hueco;
  // Sin el dato, el hueco recibe un valor vacío: el plazo se dice en plural, sin número.
  return texto(f.clave, { [nombre]: formato(f.detalle?.[0] ?? "") });
}
