// Lo que ve quien abre una pantalla del equipo de Coddvisor antes de llegar a ella (RF-TAL-06): que no es para él, que
// entre con Google, preparar su app de códigos o dar el código. Una sola pieza para todas las pantallas del panel: cada
// una pone su título, dice qué abre el código y qué sigue cuando vale.
import { texto } from "@coddvisor/textos";
import { AvisoDeError, Boton, IconoEscudo, Tarjeta, Vacio } from "@coddvisor/ui-web";
import { type RefObject, useEffect, useRef, useState } from "react";
import type { PasoParaEntrar } from "../estado-del-equipo.ts";
import { DarElCodigo, useAppDeCodigos } from "./app-de-codigos.tsx";

function SegundoPaso({
  boton,
  direccion,
  pendiente,
  app,
  alPreparar,
  alTerminar,
  refDelTitulo,
}: {
  /** Lo que abre el código: la revisión, el mensaje o el equipo. */
  boton: string;
  direccion: string | null;
  pendiente: boolean;
  app: ReturnType<typeof useAppDeCodigos>;
  alPreparar: () => void;
  alTerminar: () => Promise<void>;
  refDelTitulo: RefObject<HTMLHeadingElement | null>;
}) {
  const [error, setError] = useState<string | null>(null);
  return (
    <Tarjeta titulo={texto("talento.equipo.segundo_paso_titulo")} refDelTitulo={refDelTitulo}>
      <DarElCodigo
        direccion={direccion}
        // La clave se muestra una sola vez: si recargó sin guardarla, sin esto no tenía salida. Con
        // la clave a la vista sale si un código falla: pudo preparar otra en otra pestaña.
        alPrepararDeNuevo={pendiente && (!direccion || error) ? alPreparar : null}
        ocupado={app.ocupado}
        error={error}
        boton={boton}
        intent="principal"
        // Sigue ocupado hasta que se ve lo que abrió: mientras tanto no se prepara otra app.
        alDar={async (codigo) => {
          const noVale = await app.dar(codigo, alTerminar);
          if (noVale) setError(noVale);
        }}
      />
    </Tarjeta>
  );
}

export function EntrarAlPanel({
  paso,
  alCambiar,
  boton,
  alTerminar,
}: {
  readonly paso: PasoParaEntrar;
  /** Preparó su app: sigue dar el código. */
  readonly alCambiar: (paso: PasoParaEntrar) => void;
  /** El texto del botón que da el código: dice qué abre. */
  readonly boton: string;
  /** El código valió: lo que sigue, hasta que se ve. */
  readonly alTerminar: () => Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const app = useAppDeCodigos("/api/equipo/segundo-paso");
  // Al preparar, el botón que se tocó desaparece: sin esto, quien usa teclado volvería al principio.
  const [preparadas, setPreparadas] = useState(0);
  const tituloDelPaso = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (preparadas > 0) tituloDelPaso.current?.focus();
  }, [preparadas]);

  const deCifras = "deCifras" in paso && paso.deCifras;

  async function anotar() {
    setError(null);
    const r = await app.preparar();
    if (!r.ok) setError(texto(r.clave));
    // Con 409 la confirmó en otra pestaña: ya no se cambia, falta solo el código.
    if (!r.ok && r.estado !== 409) return;
    alCambiar({
      paso: "codigo",
      direccion: r.ok ? r.datos.direccion : null,
      pendiente: r.ok,
      deCifras,
    });
    setPreparadas((n) => n + 1);
  }

  return (
    <>
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {paso.paso === "fuera" ? (
        <Vacio icono={<IconoEscudo />} titulo={texto("talento.equipo.no_es_del_equipo")} />
      ) : null}
      {paso.paso === "con_google" ? (
        <Vacio
          icono={<IconoEscudo />}
          titulo={texto("talento.equipo.entre_con_google")}
          detalle={texto("talento.equipo.entre_con_google_texto")}
        />
      ) : null}
      {paso.paso === "anotar" ? (
        <Tarjeta titulo={texto("talento.equipo.anotar_titulo")}>
          <Boton intent="principal" ancho="completo" cargando={app.ocupado} onClick={anotar}>
            {texto("talento.equipo.anotar")}
          </Boton>
        </Tarjeta>
      ) : null}
      {paso.paso === "codigo" ? (
        <SegundoPaso
          // Con otra clave empieza de cero: el código y el error eran de la anterior.
          key={paso.direccion ?? ""}
          boton={boton}
          direccion={paso.direccion}
          pendiente={paso.pendiente}
          app={app}
          alPreparar={anotar}
          refDelTitulo={tituloDelPaso}
          alTerminar={async () => {
            setError(null);
            await alTerminar();
          }}
        />
      ) : null}
    </>
  );
}
