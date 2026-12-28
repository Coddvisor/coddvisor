// RF-TAL-29, EX-11: quitar un trabajo del CV se hace al tocar y se puede deshacer, desde la revisión y desde su pregunta.
import { texto } from "@coddvisor/textos/cv";
import { useMensajePasajero } from "@coddvisor/ui-web";
import type { ElCv } from "./el-cv.ts";
import { devolverTrabajo, quitarTrabajo } from "./modelo.ts";

export function useQuitarTrabajo(el: ElCv): (indice: number) => void {
  const pedirMensaje = useMensajePasajero();
  return (indice) => {
    const suyo = el.ahora().trabajos[indice];
    const r = quitarTrabajo(el.ahora(), indice);
    if (!r.ok || !suyo) return;
    el.cambiar(r.cv);
    pedirMensaje({
      texto: texto("talento.cv.revisa.quitado"),
      deshacer: {
        texto: texto("talento.cv.guardar.deshacer"),
        alElegir: () => {
          const vuelta = devolverTrabajo(el.ahora(), indice, suyo);
          if (vuelta.ok) el.cambiar(vuelta.cv);
        },
      },
    });
  };
}
