// Los campos: la etiqueta siempre a la vista y asociada, la ayuda y el error
// leídos con el campo, y lo inválido marcado (EX-18).
import { areaDeTexto, campo, campoDeMonto, grupo, sugerencias } from "@coddvisor/ui-recetas";
import { type ComponentProps, type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { IconoAlerta } from "./Iconos.tsx";

interface Comunes {
  readonly etiqueta: ReactNode;
  readonly ayuda?: ReactNode;
  readonly error?: ReactNode;
}

function useDescripcion(ayuda: ReactNode, error: ReactNode) {
  const id = useId();
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const describe = [idAyuda, idError].filter(Boolean).join(" ") || undefined;
  return { id, idAyuda, idError, describe };
}

function Pie({ idAyuda, ayuda, idError, error }: Record<string, ReactNode> & Comunes) {
  const s = campo();
  return (
    <>
      {ayuda ? (
        <p id={String(idAyuda)} className={s.ayuda()}>
          {ayuda}
        </p>
      ) : null}
      {error ? (
        <p id={String(idError)} className={s.error()}>
          <IconoAlerta clase="size-icon-md shrink-0" />
          {error}
        </p>
      ) : null}
    </>
  );
}

export function CampoDeTexto({
  etiqueta,
  ayuda,
  error,
  ...resto
}: Comunes & Omit<ComponentProps<"input">, "className" | "style" | "id">) {
  const s = campo();
  const d = useDescripcion(ayuda, error);
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.etiqueta()}>
        {etiqueta}
      </label>
      <input
        type="text"
        {...resto}
        id={d.id}
        aria-describedby={d.describe}
        aria-invalid={error ? true : undefined}
        className={s.control()}
      />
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

export interface Opcion {
  readonly valor: string;
  readonly texto: string;
}

/** Elegir de una lista larga (la zona horaria). Para pocas opciones a la vista van píldoras. */
export function Selector({
  etiqueta,
  ayuda,
  error,
  opciones,
  ...resto
}: Comunes & { readonly opciones: readonly Opcion[] } & Omit<
    ComponentProps<"select">,
    "className" | "style" | "id" | "children"
  >) {
  const s = campo();
  const d = useDescripcion(ayuda, error);
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.etiqueta()}>
        {etiqueta}
      </label>
      <select
        {...resto}
        id={d.id}
        aria-describedby={d.describe}
        aria-invalid={error ? true : undefined}
        className={s.control()}
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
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

/** Escribir varias líneas (lo que cuenta de sí, su experiencia). La altura la da rows. */
export function AreaDeTexto({
  etiqueta,
  ayuda,
  error,
  ...resto
}: Comunes & Omit<ComponentProps<"textarea">, "className" | "style" | "id">) {
  const s = campo();
  const d = useDescripcion(ayuda, error);
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.etiqueta()}>
        {etiqueta}
      </label>
      <textarea
        rows={4}
        {...resto}
        id={d.id}
        aria-describedby={d.describe}
        aria-invalid={error ? true : undefined}
        className={areaDeTexto()}
      />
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

function PieDelGrupo({
  idAyuda,
  ayuda,
  idError,
  error,
}: {
  idAyuda?: string | undefined;
  ayuda?: ReactNode;
  idError?: string | undefined;
  error?: ReactNode;
}) {
  const s = grupo();
  return (
    <>
      {ayuda ? (
        <p id={idAyuda} className={s.ayuda()}>
          {ayuda}
        </p>
      ) : null}
      {error ? (
        <p id={idError} className={s.error()}>
          <IconoAlerta clase="size-icon-md shrink-0" />
          {error}
        </p>
      ) : null}
    </>
  );
}

/** Una casilla sola, como aceptar algo: su texto es la etiqueta y se toca en todo su ancho. */
export function Casilla({
  etiqueta,
  ayuda,
  error,
  ...resto
}: Comunes & Omit<ComponentProps<"input">, "className" | "style" | "id" | "type">) {
  const s = grupo();
  const d = useDescripcion(ayuda, error);
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.fila()}>
        <input
          {...resto}
          type="checkbox"
          id={d.id}
          aria-describedby={d.describe}
          aria-invalid={error ? true : undefined}
          className={s.control()}
        />
        <span className={s.texto()}>{etiqueta}</span>
      </label>
      <PieDelGrupo idAyuda={d.idAyuda} ayuda={ayuda} idError={d.idError} error={error} />
    </div>
  );
}

interface DelGrupo {
  readonly leyenda: ReactNode;
  readonly name: string;
  readonly opciones: readonly Opcion[];
  readonly ayuda?: ReactNode;
  readonly error?: ReactNode;
}

function Grupo({
  tipo,
  leyenda,
  name,
  opciones,
  ayuda,
  error,
  elegidas,
}: DelGrupo & { tipo: "checkbox" | "radio"; elegidas: readonly string[] }) {
  const s = grupo();
  const d = useDescripcion(ayuda, error);
  return (
    <fieldset className={s.raiz()} aria-describedby={d.describe}>
      <legend className={s.leyenda()}>{leyenda}</legend>
      {opciones.map((o, i) => (
        <label key={o.valor} htmlFor={`${d.id}-${i}`} className={s.fila()}>
          <input
            type={tipo}
            id={`${d.id}-${i}`}
            name={name}
            value={o.valor}
            defaultChecked={elegidas.includes(o.valor)}
            aria-invalid={error ? true : undefined}
            className={s.control()}
          />
          <span className={s.texto()}>{o.texto}</span>
        </label>
      ))}
      <PieDelGrupo idAyuda={d.idAyuda} ayuda={ayuda} idError={d.idError} error={error} />
    </fieldset>
  );
}

/** Elegir varias de una lista corta (sus oficios): una casilla por opción, con su leyenda. */
export function GrupoDeCasillas({
  elegidas = [],
  ...resto
}: DelGrupo & { readonly elegidas?: readonly string[] }) {
  return <Grupo tipo="checkbox" elegidas={elegidas} {...resto} />;
}

/** Elegir una sola de pocas opciones a la vista (una opción del aviso, un motivo). */
export function Eleccion({ elegida, ...resto }: DelGrupo & { readonly elegida?: string | null }) {
  return <Grupo tipo="radio" elegidas={elegida ? [elegida] : []} {...resto} />;
}

/**
 * El campo de un monto (EX-13): grande, con el símbolo de la moneda delante y
 * las cifras alineadas. Pide el teclado de números con decimales, pero es un
 * campo de texto: la persona puede escribir «35», «S/ 35.50» o «1,234.50», y
 * quien lo lee (leerMonto, de los textos) perdona el formato. Nunca es
 * `type="number"`, que se traga lo que no entiende.
 */
export function CampoDeMonto({
  etiqueta,
  ayuda,
  error,
  simbolo,
  ...resto
}: Comunes &
  Omit<ComponentProps<"input">, "className" | "style" | "id" | "type" | "inputMode"> & {
    /** El símbolo de la moneda del negocio, delante del monto. */
    readonly simbolo: string;
  }) {
  const s = campoDeMonto();
  const c = campo();
  const d = useDescripcion(ayuda, error);
  return (
    <div className={c.raiz()}>
      <label htmlFor={d.id} className={c.etiqueta()}>
        {etiqueta}
      </label>
      <div className={s.caja()}>
        <span aria-hidden="true" className={s.simbolo()}>
          {simbolo}
        </span>
        <input
          autoComplete="off"
          {...resto}
          type="text"
          inputMode="decimal"
          id={d.id}
          aria-describedby={d.describe}
          aria-invalid={error ? true : undefined}
          className={s.control()}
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

/**
 * El campo de una fecha: la del navegador, con su calendario. Con `max` no
 * deja un día que todavía no llega (la fecha de pago no pasa de hoy).
 */
export function CampoDeFecha({
  etiqueta,
  ayuda,
  error,
  ...resto
}: Comunes & Omit<ComponentProps<"input">, "className" | "style" | "id" | "type">) {
  const s = campo();
  const d = useDescripcion(ayuda, error);
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.etiqueta()}>
        {etiqueta}
      </label>
      <input
        {...resto}
        type="date"
        id={d.id}
        aria-describedby={d.describe}
        aria-invalid={error ? true : undefined}
        className={s.control()}
      />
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

/**
 * Un campo que sugiere mientras se escribe (el proveedor): la lista se abre
 * con lo que llega en `sugerencias` y se elige con el toque o con el teclado
 * (flechas, Enter, Escape). Es el combobox con lista de ARIA 1.2: el foco no
 * sale del campo, y el lector de pantalla sigue la opción activa. Escribir
 * algo distinto de lo sugerido también vale.
 */
export function CampoConSugerencias({
  etiqueta,
  ayuda,
  error,
  sugerencias: opciones,
  alElegir,
  onKeyDown,
  onBlur,
  onChange,
  ...resto
}: Comunes &
  Omit<ComponentProps<"input">, "className" | "style" | "id" | "type" | "role"> & {
    readonly sugerencias: readonly string[];
    /** Se eligió una sugerencia: el texto completo. */
    readonly alElegir: (texto: string) => void;
  }) {
  const c = campo();
  const s = sugerencias();
  const d = useDescripcion(ayuda, error);
  const [cerrada, setCerrada] = useState(true);
  const [elegida, setElegida] = useState(-1);
  const abierta = !cerrada && opciones.length > 0;
  const activa = abierta && elegida >= 0 && elegida < opciones.length ? elegida : -1;
  const idLista = `${d.id}-lista`;
  const idOpcion = (i: number) => `${d.id}-opcion-${i}`;

  const elegir = (texto: string) => {
    alElegir(texto);
    setCerrada(true);
    setElegida(-1);
  };
  const teclas = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (e.key === "ArrowDown" && opciones.length > 0) {
      e.preventDefault();
      setCerrada(false);
      setElegida(abierta ? (activa + 1) % opciones.length : 0);
    } else if (e.key === "ArrowUp" && opciones.length > 0) {
      e.preventDefault();
      setCerrada(false);
      setElegida(abierta ? (activa <= 0 ? opciones.length - 1 : activa - 1) : opciones.length - 1);
    } else if (e.key === "Enter" && activa >= 0) {
      e.preventDefault();
      elegir(opciones[activa] ?? "");
    } else if (e.key === "Escape" && abierta) {
      e.preventDefault();
      setCerrada(true);
      setElegida(-1);
    }
  };

  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={c.etiqueta()}>
        {etiqueta}
      </label>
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
          setElegida(-1);
        }}
        onKeyDown={teclas}
        onBlur={(e) => {
          onBlur?.(e);
          setCerrada(true);
          setElegida(-1);
        }}
      />
      {abierta ? (
        <div id={idLista} role="listbox" aria-label={String(etiqueta)} className={s.lista()}>
          {opciones.map((texto, i) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: el teclado entra por el campo (flechas y Enter), con aria-activedescendant.
            // biome-ignore lint/a11y/useFocusableInteractive: las opciones no toman el foco: lo tiene el campo.
            <div
              key={texto}
              id={idOpcion(i)}
              role="option"
              aria-selected={i === activa}
              className={s.opcion()}
              // El foco se queda en el campo: sin esto, tocar una opción lo cierra antes de elegir.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => elegir(texto)}
            >
              {texto}
            </div>
          ))}
        </div>
      ) : null}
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
