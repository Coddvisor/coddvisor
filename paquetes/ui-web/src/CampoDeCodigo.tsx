// El campo de un código corto que le llegó a la persona (RF-TAL-55, EX-18). Es un solo campo, con sus
// casillas dibujadas detrás: se pega entero, el celular lo sugiere si sabe, y un lector de pantalla
// encuentra un campo y no seis. Cuántos números lleva es un dato, no de este componente.
import { campoDeCodigo, campo as recetaDeCampo } from "@coddvisor/ui-recetas";
import type { SyntheticEvent } from "react";
import { type Comunes, Pie, useDescripcion } from "./Campos.tsx";

export interface PropsDelCampoDeCodigo extends Comunes {
  /** Cuántos números lleva. */
  readonly cifras: number;
  readonly valor: string;
  /** Solo números, y nunca más de los que lleva: lo pegado llega ya limpio. */
  readonly alCambiar: (valor: string) => void;
  readonly autoFocus?: boolean;
}

/**
 * El cursor va siempre al final: Retroceso borra la última casilla, y tocar otra no escribe en el medio. Si
 * está todo elegido, como al llegar con el teclado, se deja: lo que se escriba lo reemplaza entero.
 */
function alFinal({ currentTarget: c }: SyntheticEvent<HTMLInputElement>) {
  const { length } = c.value;
  if (c.selectionStart === 0 && c.selectionEnd === length) return;
  c.setSelectionRange(length, length);
}

export function CampoDeCodigo({
  etiqueta,
  ayuda,
  error,
  cifras,
  valor,
  alCambiar,
  autoFocus,
}: PropsDelCampoDeCodigo) {
  const c = recetaDeCampo();
  const s = campoDeCodigo();
  const d = useDescripcion(ayuda, error);
  const aqui = Math.min(valor.length, cifras - 1);
  return (
    <div className={c.raiz()}>
      <label htmlFor={d.id} className={c.etiqueta()}>
        {etiqueta}
      </label>
      <div className={s.caja()}>
        {Array.from({ length: cifras }, (_, i) => (
          <span
            // La llave es su lugar: las casillas no se mueven.
            key={i}
            aria-hidden="true"
            className={s.casilla({
              aqui: i === aqui,
              mitad: i === Math.ceil(cifras / 2),
              malo: Boolean(error),
            })}
          >
            {valor[i]}
          </span>
        ))}
        <input
          id={d.id}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          enterKeyHint="go"
          // biome-ignore lint/a11y/noAutofocus: lo pide la pantalla que solo tiene este campo, al llegar a su paso.
          autoFocus={autoFocus}
          value={valor}
          aria-describedby={d.describe}
          aria-invalid={error ? true : undefined}
          className={s.control()}
          onChange={(e) => {
            const numeros = e.target.value.replace(/\D/g, "");
            // Lleno y equivocado: lo que se escriba o se pegue empieza de nuevo, sin borrar antes.
            const deNuevo = error && valor.length === cifras && numeros.startsWith(valor);
            const limpio = (deNuevo ? numeros.slice(cifras) || valor : numeros).slice(0, cifras);
            if (limpio !== valor) alCambiar(limpio);
          }}
          onFocus={alFinal}
          onClick={alFinal}
          onKeyUp={alFinal}
        />
      </div>
      <Pie
        etiqueta={etiqueta}
        ayuda={ayuda}
        error={error}
        idAyuda={d.idAyuda}
        idError={d.idError}
      />
    </div>
  );
}
