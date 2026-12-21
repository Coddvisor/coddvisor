// Reportar un aviso (RF-TAL-17): un botón discreto que abre la pregunta con la
// lista cerrada de motivos. Sirve en la ficha pública, con cuenta o sin ella, y
// en la postulación de la persona, aunque el aviso ya no esté a la vista. La
// respuesta es siempre la misma: el reporte se recibió. Nunca dice si ya había
// otros ni qué hará el equipo.
import type { Catalogos, ReporteRecibido } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { Anuncio, Boton, Confirmacion, Eleccion, Formulario, Parrafo } from "@coddvisor/ui-web";
import { useRef, useState } from "react";
import { operar } from "./cliente.ts";
import { textoDelFallo } from "./fallo.ts";

export function ReportarAviso({
  clave,
  ruta,
  cat,
}: {
  /** La operación y sobre qué («reportar:<id>»): reintentar no suma otro reporte. */
  readonly clave: string;
  readonly ruta: string;
  readonly cat: Catalogos;
}) {
  const [abierta, setAbierta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [recibido, setRecibido] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [falta, setFalta] = useState(false);
  const motivos = useRef<HTMLFormElement>(null);

  async function enviar() {
    const elegido = String(new FormData(motivos.current ?? undefined).get("motivo") ?? "");
    setError(null);
    if (!elegido) return setFalta(true);
    setFalta(false);
    setEnviando(true);
    const r = await operar<ReporteRecibido>(clave, ruta, { cuerpo: { motivo: elegido } });
    setEnviando(false);
    if (!r.ok) return setError(textoDelFallo(r));
    setAbierta(false);
    setRecibido(true);
  }

  function volver() {
    setAbierta(false);
    setError(null);
    setFalta(false);
  }

  return (
    <>
      <Anuncio>
        {recibido ? <Parrafo tono="suave">{texto("talento.reportes.recibido")}</Parrafo> : null}
      </Anuncio>
      {recibido ? null : (
        <Boton intent="enlace" onClick={() => setAbierta(true)}>
          {texto("talento.reportes.boton")}
        </Boton>
      )}
      <Confirmacion
        abierta={abierta}
        titulo={texto("talento.reportes.titulo")}
        confirmar={texto("talento.reportes.si")}
        volver={texto("talento.reportes.volver")}
        // El envío pasa por el formulario: así el foco va al motivo que falta.
        alConfirmar={() => motivos.current?.requestSubmit()}
        alVolver={volver}
        cargando={enviando}
        error={error ?? undefined}
      >
        <Parrafo>{texto("talento.reportes.texto")}</Parrafo>
        <Formulario
          ref={motivos}
          onSubmit={(e) => {
            e.preventDefault();
            void enviar();
          }}
        >
          <Eleccion
            leyenda={texto("talento.reportes.leyenda")}
            name="motivo"
            opciones={cat.motivosDeReporte.map((m) => ({ valor: m.codigo, texto: texto(m.clave) }))}
            error={falta ? texto("talento.reportes.elija") : undefined}
          />
        </Formulario>
      </Confirmacion>
    </>
  );
}
