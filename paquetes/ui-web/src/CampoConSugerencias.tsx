// Un campo que sugiere mientras se escribe: el puesto de un aviso, un distrito. Es el
// combobox con lista de ARIA 1.2: el foco no sale del campo y el lector de pantalla sigue
// la opción activa. Lo escrito que no está en la lista también vale: sugiere, no obliga.
import { campo, sugerencias as recetaDeSugerencias } from "@coddvisor/ui-recetas";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { type Comunes, Pie, useDescripcion } from "./Campos.tsx";

export interface Sugerencia {
  readonly valor: string;
  readonly texto: string;
  /** Lo que la distingue de otra con el mismo texto: la provincia de un distrito. */
  readonly detalle?: string;
}

export function CampoConSugerencias({
  etiqueta,
  ayuda,
  error,
  sugerencias: opciones,
  resultado,
  alElegir,
  enterEligeLaPrimera = false,
  onKeyDown,
  onBlur,
  onChange,
  ...resto
}: Comunes &
  Omit<ComponentProps<"input">, "className" | "style" | "id" | "type" | "role"> & {
    /** Las que van con lo escrito, ya buscadas y en su orden. */
    readonly sugerencias: readonly Sugerencia[];
    /**
     * Qué dio la búsqueda, ya en palabras: «3 puestos», o qué hacer si no hay ninguno. Con
     * la lista abierta solo se oye; sin nada que mostrar, también se lee.
     */
    readonly resultado?: ReactNode;
    readonly alElegir: (valor: string) => void;
    /** Con sugerencias a la vista y ninguna marcada, Enter elige la primera en vez de enviar el formulario. */
    readonly enterEligeLaPrimera?: boolean;
  }) {
  const c = campo();
  const s = recetaDeSugerencias();
  const d = useDescripcion(ayuda, error);
  const [cerrada, setCerrada] = useState(true);
  const [marcada, setMarcada] = useState(-1);
  const lista = useRef<HTMLDivElement>(null);
  const abierta = !cerrada && opciones.length > 0;
  const activa = abierta && marcada < opciones.length ? marcada : -1;
  const sinNinguna = opciones.length === 0 && Boolean(resultado);
  const idLista = `${d.id}-lista`;
  const idOpcion = (i: number) => `${d.id}-opcion-${i}`;

  // Con las flechas, la opción activa siempre se ve, aunque la lista sea más larga que su caja.
  useEffect(() => {
    if (activa >= 0) lista.current?.children[activa]?.scrollIntoView({ block: "nearest" });
  }, [activa]);

  const cerrar = () => {
    setCerrada(true);
    setMarcada(-1);
  };
  const elegir = (opcion: Sugerencia | undefined) => {
    if (opcion) alElegir(opcion.valor);
    cerrar();
  };
  const teclas = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const ultima = opciones.length - 1;
    if (e.key === "ArrowDown" && ultima >= 0) {
      e.preventDefault();
      setCerrada(false);
      setMarcada(activa >= ultima ? 0 : activa + 1);
    } else if (e.key === "ArrowUp" && ultima >= 0) {
      e.preventDefault();
      setCerrada(false);
      setMarcada(activa <= 0 ? ultima : activa - 1);
    } else if (e.key === "Enter" && (activa >= 0 || (enterEligeLaPrimera && abierta))) {
      // Elegir no envía el formulario; sin ninguna marcada, Enter hace lo de siempre, salvo que se pida lo otro.
      e.preventDefault();
      elegir(opciones[Math.max(activa, 0)]);
    } else if (e.key === "Escape" && abierta) {
      e.preventDefault();
      cerrar();
    }
  };

  return (
    <div className={c.raiz()}>
      <label htmlFor={d.id} className={c.etiqueta()}>
        {etiqueta}
      </label>
      <div className={s.caja()}>
        <input
          autoComplete="off"
          {...resto}
          type="text"
          role="combobox"
          id={d.id}
          aria-autocomplete="list"
          aria-expanded={abierta}
          aria-controls={abierta ? idLista : undefined}
          aria-activedescendant={activa >= 0 ? idOpcion(activa) : undefined}
          aria-describedby={d.describe}
          aria-invalid={error ? true : undefined}
          className={c.control()}
          onChange={(e) => {
            onChange?.(e);
            setCerrada(false);
            setMarcada(-1);
          }}
          onKeyDown={teclas}
          onBlur={(e) => {
            onBlur?.(e);
            cerrar();
          }}
        />
        {abierta ? (
          <div
            ref={lista}
            id={idLista}
            role="listbox"
            // Se desplaza y no tiene nada enfocable: sin esto el navegador la toma como una parada
            // del Tab, y al salir del campo el foco se pierde con ella.
            tabIndex={-1}
            aria-label={typeof etiqueta === "string" ? etiqueta : undefined}
            className={s.lista()}
          >
            {opciones.map((opcion, i) => (
              // biome-ignore lint/a11y/useKeyWithClickEvents: el teclado entra por el campo (flechas y Enter), con aria-activedescendant.
              // biome-ignore lint/a11y/useFocusableInteractive: las opciones no toman el foco: lo tiene el campo.
              <div
                key={opcion.valor}
                id={idOpcion(i)}
                role="option"
                aria-selected={i === activa}
                className={s.opcion()}
                // El foco se queda en el campo: sin esto, tocar una opción lo cierra antes de elegir.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => elegir(opcion)}
              >
                {opcion.texto}
                {opcion.detalle ? <span className={s.detalle()}>{opcion.detalle}</span> : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {/* Lo que se lee sigue ahí al salir del campo: si se fuera, lo de abajo subiría mientras se toca y el
          toque caería en otro lado. */}
      <p role="status" className={sinNinguna ? s.seLee() : s.seOye()}>
        {abierta || sinNinguna ? resultado : null}
      </p>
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
