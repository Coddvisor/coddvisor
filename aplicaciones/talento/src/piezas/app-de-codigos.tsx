// Preparar la app de códigos y dar el código que muestra (RF-TAL-06, RF-TAL-18): una sola pieza para todas las
// pantallas que lo piden. La usan «Su equipo» (el segundo paso de la cuenta) y el panel del equipo de Coddvisor.
//
// Aquí va lo que es igual en todas: los dos pedidos al servidor, la clave o qué escribir, preparar otra y el campo del
// código. Cada pantalla pone lo suyo: su título, dónde dice que no pudo preparar la app y qué sigue al valer el código.
import { texto } from "@coddvisor/textos";
import { Boton, CampoDeTexto, Formulario, Parrafo } from "@coddvisor/ui-web";
import { type FormEvent, useState } from "react";
import { pedir } from "../cliente.ts";
import { ClaveParaLaApp } from "./clave-para-la-app.tsx";
import { PrepararDeNuevo } from "./preparar-de-nuevo.tsx";

/**
 * Los dos pedidos, con un solo «ocupado»: a la vez, un código de la clave anterior podría confirmar la nueva.
 * `ruta` dice de quién es el segundo paso: el de la cuenta o el del equipo de Coddvisor.
 */
export function useAppDeCodigos(ruta: "/api/cuenta/segundo-paso" | "/api/equipo/segundo-paso") {
  const [ocupado, setOcupado] = useState(false);

  /** Prepara la app: el servidor da su dirección una sola vez. Con 409 ya la había confirmado: falta solo el código. */
  async function preparar() {
    setOcupado(true);
    const r = await pedir<{ direccion: string }>(`${ruta}/app`, { metodo: "POST" });
    setOcupado(false);
    return r;
  }

  /**
   * Da el código. Si vale, hace lo que sigue y devuelve nulo; si no, lo que se le dice a la persona. Sigue ocupado
   * hasta que termina lo que sigue: mientras tanto, el mismo código no sale dos veces ni se prepara otra app.
   */
  async function dar(codigo: string, alValer: () => Promise<void>): Promise<string | null> {
    setOcupado(true);
    try {
      const r = await pedir(ruta, { metodo: "POST", cuerpo: { codigo } });
      if (!r.ok) return texto(r.estado === 400 ? "talento.equipo.codigo_no_vale" : r.clave);
      await alValer();
      return null;
    } finally {
      setOcupado(false);
    }
  }

  return { ocupado, preparar, dar };
}

/** La clave recién preparada, o qué escribir si ya tiene su app, y el código con el botón que lo envía. */
export function DarElCodigo({
  direccion,
  alPrepararDeNuevo,
  ocupado,
  error,
  boton,
  intent,
  alDar,
}: {
  /** La otpauth:// que se acaba de preparar; nula si ya no se ve. */
  readonly direccion: string | null;
  /** Preparar otra clave; nulo si no se ofrece. */
  readonly alPrepararDeNuevo: (() => void) | null;
  readonly ocupado: boolean;
  readonly error: string | null;
  readonly boton: string;
  readonly intent: "principal" | "secundario";
  readonly alDar: (codigo: string) => void;
}) {
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    alDar(String(new FormData(e.currentTarget).get("codigo") ?? "").replace(/\s/g, ""));
  }
  return (
    <>
      {direccion ? (
        <ClaveParaLaApp direccion={direccion} />
      ) : (
        <Parrafo>{texto("talento.equipo.segundo_paso_texto")}</Parrafo>
      )}
      {alPrepararDeNuevo ? (
        <PrepararDeNuevo cargando={ocupado} alPreparar={alPrepararDeNuevo} />
      ) : null}
      <Formulario onSubmit={enviar}>
        <CampoDeTexto
          name="codigo"
          etiqueta={texto("talento.equipo.codigo")}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          error={error ?? undefined}
        />
        <Boton type="submit" intent={intent} ancho="completo" cargando={ocupado}>
          {boton}
        </Boton>
      </Formulario>
    </>
  );
}
