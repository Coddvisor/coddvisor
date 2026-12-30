// Lo que da un acceso pide un código nuevo de la app (RF-TAL-52, RF-NEG-15): invitar, enviar otra vez, cambiar un rol y
// devolver el acceso. Un solo formulario para los cuatro: lo que va antes del código lo pone cada uno, y el botón está al
// pie del panel. Un código que no vale se dice en su campo; lo demás, al final, a la vista.
import { texto } from "@coddvisor/textos/equipo";
import { AvisoDeError, CampoDeTexto, Formulario } from "@coddvisor/ui-web";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import type { Fallo } from "../fallo.ts";
import { textoDelFallo } from "./fallo.ts";

const NO_VALE = "identidad.errores.codigo_no_vale";
const FORMA = /^\d{6}$/;

export function ConCodigo({
  id,
  alOcupar,
  loImpide,
  alDar,
  children,
}: {
  /** El del formulario: el botón del pie lo envía. */
  readonly id: string;
  readonly alOcupar: (ocupado: boolean) => void;
  /** Por qué todavía no se puede enviar, en palabras; nulo si se puede. No gasta el código. */
  readonly loImpide?: () => string | null;
  /** Hace lo suyo con el código. Nulo si salió bien o ya se dijo en otro lado. */
  readonly alDar: (codigo: string) => Promise<Fallo | null>;
  readonly children: ReactNode;
}) {
  const [malo, setMalo] = useState<{ readonly dice: string } | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  // El botón está fuera del formulario, así que el formulario no sabe cuándo llegó la respuesta: se le dice aquí.
  useEffect(() => {
    if (malo) campo.current?.focus();
  }, [malo]);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const codigo = String(new FormData(e.currentTarget).get("codigo") ?? "").replace(/\s/g, "");
    setMalo(null);
    setFallo(null);
    const impide = loImpide?.() ?? null;
    if (impide) return setFallo(impide);
    if (!FORMA.test(codigo))
      return setMalo({ dice: texto("talento.equipo_de_coddvisor.codigo_corto") });
    alOcupar(true);
    const f = await alDar(codigo);
    alOcupar(false);
    if (f?.clave === NO_VALE) setMalo({ dice: texto("talento.equipo.codigo_no_vale") });
    else if (f) setFallo(textoDelFallo(f));
  }

  return (
    <Formulario id={id} onSubmit={enviar}>
      {children}
      <CampoDeTexto
        ref={campo}
        name="codigo"
        etiqueta={texto("talento.equipo_de_coddvisor.codigo")}
        ayuda={texto("talento.equipo_de_coddvisor.codigo_ayuda")}
        error={malo?.dice}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
      />
      {fallo ? <AvisoDeError>{fallo}</AvisoDeError> : null}
    </Formulario>
  );
}
