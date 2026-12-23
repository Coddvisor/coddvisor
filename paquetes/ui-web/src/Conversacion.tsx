// Una conversación entre dos partes (RF-TAL-13): los mensajes del más viejo al
// más nuevo, los propios a un lado y los de la otra parte al otro, cada uno con
// quién y cuándo. El texto va tal cual: sin vista previa de enlaces ni enlaces
// automáticos. Arriba, el cuidado que no se va (el aviso fijo). Debajo, el campo para escribir, solo si se puede. Los textos
// llegan de la pantalla: el componente no escribe ninguno.
//
// La lista es un registro (role="log"): un lector de pantalla anuncia lo que
// llega, sin robar el foco de quien escribe.
import { conversacion } from "@coddvisor/ui-recetas";
import { type FormEvent, type ReactNode, useEffect, useRef } from "react";
import { AvisoFijo } from "./AvisoFijo.tsx";
import { Boton } from "./Boton.tsx";
import { AreaDeTexto } from "./Campos.tsx";
import { Formulario } from "./Composicion.tsx";

export interface MensajeDeLaConversacion {
  readonly id: string;
  /** Si lo escribió quien mira la pantalla. */
  readonly propio: boolean;
  readonly texto: string;
  /** Quién y cuándo, como lo escribe EX-19: «Usted, hoy, 10:30» o «Usted, 08/12/2026, 10:30». */
  readonly pie: string;
}

export interface EscribirEnLaConversacion {
  readonly etiqueta: ReactNode;
  readonly ayuda?: ReactNode;
  /** El largo máximo del mensaje, el mismo del contrato. */
  readonly maximo: number;
  readonly valor: string;
  readonly alCambiar: (valor: string) => void;
  readonly alEnviar: () => void;
  /** El verbo del botón: «Enviar». */
  readonly enviar: ReactNode;
  readonly enviando?: boolean;
  /** Las frases listas: tocar una la escribe en el campo, después de lo que ya haya; quien escribe decide si la envía. */
  readonly frases?: {
    readonly nombre: string;
    readonly lista: readonly { readonly texto: string; readonly mensaje: string }[];
  };
  /** Lo que salió mal al enviar: se dice en el campo, que queda marcado y con el foco. */
  readonly error?: ReactNode;
}

export interface PropsDeConversacion {
  /** Cómo se anuncia la lista: el mismo texto que la nombra en la pantalla. */
  readonly nombre: string;
  /** El cuidado que va siempre arriba, aunque no haya mensajes: en un aviso fijo. */
  readonly aviso?: ReactNode;
  readonly mensajes: readonly MensajeDeLaConversacion[];
  /**
   * Lo que se dice cuando no hay mensajes. Sin él (los mensajes no llegaron),
   * la lista no dice nada: un vacío falso contradice al error.
   */
  readonly vacio?: ReactNode;
  /** Lo que va al final de la lista: ver los que siguen, buscar nuevos. */
  readonly despues?: ReactNode;
  /** El campo para escribir; sin él, la conversación solo se lee. */
  readonly escribir?: EscribirEnLaConversacion | undefined;
}

export function Conversacion({
  nombre,
  aviso,
  mensajes,
  vacio,
  despues,
  escribir,
}: PropsDeConversacion) {
  const s = conversacion();
  return (
    <div className={s.raiz()}>
      {aviso ? <AvisoFijo>{aviso}</AvisoFijo> : null}
      <div role="log" aria-label={nombre} className={s.registro()}>
        {mensajes.length === 0 ? (
          vacio ? (
            <p className={s.vacio()}>{vacio}</p>
          ) : null
        ) : (
          <ol className={s.lista()}>
            {mensajes.map((m) => {
              const d = conversacion({ propio: m.propio });
              return (
                <li key={m.id} className={d.mensaje()}>
                  <p className={d.burbuja()}>{m.texto}</p>
                  <span className={d.pie()}>{m.pie}</span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {despues}
      {escribir ? <Escribir {...escribir} /> : null}
    </div>
  );
}

function Escribir({
  etiqueta,
  ayuda,
  maximo,
  valor,
  alCambiar,
  alEnviar,
  enviar,
  enviando = false,
  frases,
  error,
}: EscribirEnLaConversacion) {
  const form = useRef<HTMLFormElement>(null);
  const s = conversacion();
  // Con un error, el foco vuelve al campo, que lo lee con su etiqueta (EX-04).
  useEffect(() => {
    if (error) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [error]);
  // Al terminar de enviar, el botón ocupado soltó el foco: vuelve al campo para seguir escribiendo.
  const estabaEnviando = useRef(false);
  useEffect(() => {
    if (estabaEnviando.current && !enviando) form.current?.querySelector("textarea")?.focus();
    estabaEnviando.current = enviando;
  }, [enviando]);
  function enviarlo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!enviando) alEnviar();
  }
  return (
    <Formulario ref={form} onSubmit={enviarlo}>
      {frases ? (
        // biome-ignore lint/a11y/useSemanticElements: un fieldset agrupa campos, y esto son botones.
        <div role="group" aria-label={frases.nombre} className={s.frases()}>
          {frases.lista.map((f) => (
            <button
              key={f.texto}
              type="button"
              // Mientras viaja, lo enviado sigue en el campo: sumarle una frase lo dejaría para enviarse otra vez.
              disabled={enviando}
              className={s.frase()}
              onClick={() => {
                alCambiar([valor.trimEnd(), f.mensaje].filter(Boolean).join(" ").slice(0, maximo));
                form.current?.querySelector("textarea")?.focus();
              }}
            >
              {f.texto}
            </button>
          ))}
        </div>
      ) : null}
      <AreaDeTexto
        etiqueta={etiqueta}
        ayuda={ayuda}
        error={error}
        rows={2}
        maxLength={maximo}
        value={valor}
        onChange={(e) => alCambiar(e.currentTarget.value)}
        boton={
          <Boton type="submit" intent="secundario" cargando={enviando}>
            {enviar}
          </Boton>
        }
      />
    </Formulario>
  );
}
