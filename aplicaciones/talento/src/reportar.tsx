// Reportar un aviso (RF-TAL-17): un botón discreto que abre un diálogo con la
// lista cerrada de motivos, en píldoras (R12, T55). Sirve en la ficha pública, con cuenta o sin ella, y
// en la postulación de la persona, aunque el aviso ya no esté a la vista. La
// respuesta es siempre la misma: el reporte se recibió. Nunca dice si ya había
// otros ni qué hará el equipo.
import type { Catalogos, ReporteRecibido } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  AvisoDeError,
  Boton,
  Dialogo,
  Eleccion,
  Formulario,
  IconoAlerta,
  Parrafo,
} from "@coddvisor/ui-web";
import { type FormEvent, useId, useState } from "react";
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
  const formulario = useId();

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const elegido = String(new FormData(e.currentTarget).get("motivo") ?? "");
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
      {/* El botón se va al recibirse: el foco pasa a lo que se dice. */}
      <Anuncio conFoco>
        {recibido ? <Parrafo tono="suave">{texto("talento.reportes.recibido")}</Parrafo> : null}
      </Anuncio>
      {recibido ? null : (
        <Boton intent="discreto" icono={<IconoAlerta />} onClick={() => setAbierta(true)}>
          {texto("talento.reportes.boton")}
        </Boton>
      )}
      <Dialogo
        abierto={abierta}
        titulo={texto("talento.reportes.titulo")}
        volver={texto("talento.reportes.volver")}
        alVolver={volver}
        ocupado={enviando}
        pie={
          <Boton
            type="submit"
            form={formulario}
            intent="secundario"
            ancho="completo"
            cargando={enviando}
          >
            {texto("talento.reportes.si")}
          </Boton>
        }
      >
        <Parrafo>{texto("talento.reportes.texto")}</Parrafo>
        <Formulario id={formulario} onSubmit={enviar}>
          <Eleccion
            forma="pildoras"
            leyenda={texto("talento.reportes.leyenda")}
            name="motivo"
            opciones={cat.motivosDeReporte.map((m) => ({ valor: m.codigo, texto: texto(m.clave) }))}
            error={falta ? texto("talento.reportes.elija") : undefined}
          />
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
        </Formulario>
      </Dialogo>
    </>
  );
}
