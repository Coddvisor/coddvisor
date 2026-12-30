// Los campos: la etiqueta siempre a la vista y asociada, la ayuda y el error
// leídos con el campo, y lo inválido marcado (EX-18).
import { areaDeTexto, campo, grupo, type PropsDeGrupo } from "@coddvisor/ui-recetas";
import { type ComponentProps, type ReactNode, useId } from "react";
import { IconoAlerta, IconoEspera } from "./Iconos.tsx";

/** Lo que todo campo recibe. Lo usa también CampoConSugerencias, que vive en su archivo. */
export interface Comunes {
  readonly etiqueta: ReactNode;
  readonly ayuda?: ReactNode;
  readonly error?: ReactNode;
}

export function useDescripcion(ayuda: ReactNode, error: ReactNode) {
  const id = useId();
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const describe = [idAyuda, idError].filter(Boolean).join(" ") || undefined;
  return { id, idAyuda, idError, describe };
}

export function Pie({ idAyuda, ayuda, idError, error }: Record<string, ReactNode> & Comunes) {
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
  medida,
  prefijo,
  ...resto
}: Comunes & {
  /**
   * Lo que va delante y no se escribe: el código del país en un celular. Se lee con el campo. Un campo que
   * puede dejar de llevarlo mientras se escribe pasa null, y no undefined: así no pierde el foco.
   */
  readonly prefijo?: string | null | undefined;
  /** «identificador»: el número del contribuyente, el RUC. No se estira: su ancho dice cuántos números lleva. */
  readonly medida?: "identificador";
} & Omit<ComponentProps<"input">, "className" | "style" | "id">) {
  const s = campo({ medida });
  const d = useDescripcion(ayuda, error);
  const idPrefijo = prefijo ? `${d.id}-prefijo` : undefined;
  const control = (
    <input
      type="text"
      {...resto}
      id={d.id}
      aria-describedby={[idPrefijo, d.describe].filter(Boolean).join(" ") || undefined}
      aria-invalid={error ? true : undefined}
      className={s.control()}
    />
  );
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.etiqueta()}>
        {etiqueta}
      </label>
      {prefijo !== undefined ? (
        <div className={prefijo ? s.conPrefijo() : s.sinPrefijo()}>
          {/* Tocarlo lleva al campo, como tocar la etiqueta. Se lee con el campo, no como su nombre. */}
          {prefijo ? (
            // biome-ignore lint/a11y/noStaticElementInteractions: solo ayuda al dedo y al mouse; el teclado ya llega al campo.
            <span
              id={idPrefijo}
              className={s.prefijo()}
              onMouseDown={(e) => {
                e.preventDefault();
                document.getElementById(d.id)?.focus();
              }}
            >
              {prefijo}
            </span>
          ) : null}
          {control}
        </div>
      ) : (
        control
      )}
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
  /** Cuántos hay de esta opción, al lado de su nombre: «Abiertos 3». Solo en Eleccion y GrupoDeCasillas. */
  readonly cuenta?: string | undefined;
  /**
   * Lo que la explica, debajo de su nombre, una idea por renglón: qué puede hacer un rol. Solo en Eleccion y
   * GrupoDeCasillas, en filas. Se oye después del nombre, como descripción.
   */
  readonly detalles?: readonly string[] | undefined;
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

/** Cuántas letras tiene un texto, como las cuenta el servidor: un emoji es una. */
export const letrasDe = (t: string): number => [...t].length;

/**
 * Escribir varias líneas (lo que cuenta de sí, su experiencia). La altura la da rows. Con `cuenta`, dice cuántas
 * letras lleva: se lee al entrar al campo, junto con la ayuda, y no se anuncia en cada tecla (EX-08).
 */
export function AreaDeTexto({
  etiqueta,
  ayuda,
  error,
  boton,
  cuenta,
  ...resto
}: Comunes &
  Omit<ComponentProps<"textarea">, "className" | "style" | "id"> & {
    /** Un botón al lado del campo: el que envía lo escrito. */
    readonly boton?: ReactNode;
    /** Cuántas letras lleva, ya escrito («12 de 1000»): lo arma la pantalla con letrasDe. */
    readonly cuenta?: string | undefined;
  }) {
  const s = campo();
  const d = useDescripcion(ayuda, error);
  const idCuenta = cuenta ? `${d.id}-cuenta` : undefined;
  const area = (
    <textarea
      rows={4}
      {...resto}
      id={d.id}
      aria-describedby={[d.idAyuda, idCuenta, d.idError].filter(Boolean).join(" ") || undefined}
      aria-invalid={error ? true : undefined}
      className={areaDeTexto()}
    />
  );
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.etiqueta()}>
        {etiqueta}
      </label>
      {boton ? (
        <div className={s.conBoton()}>
          {area}
          {boton}
        </div>
      ) : (
        area
      )}
      {cuenta ? (
        <div className={s.conCuenta()}>
          {ayuda ? (
            <p id={d.idAyuda} className={s.ayudaConCuenta()}>
              {ayuda}
            </p>
          ) : null}
          <span id={idCuenta} className={s.cuenta()}>
            {cuenta}
          </span>
        </div>
      ) : null}
      <Pie
        etiqueta={etiqueta}
        ayuda={cuenta ? undefined : ayuda}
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

/**
 * Una casilla sola, como aceptar algo: su texto es la etiqueta y se toca en todo su ancho.
 * Con `cargando`, mientras su cambio viaja, no cambia otra vez ni suelta el foco, como el botón,
 * y muestra su reloj (EX-20).
 */
export function Casilla({
  etiqueta,
  ayuda,
  error,
  cargando = false,
  disabled,
  onClick,
  onChange,
  ...resto
}: Comunes & { readonly cargando?: boolean } & Omit<
    ComponentProps<"input">,
    "className" | "style" | "id" | "type"
  >) {
  const s = grupo();
  const d = useDescripcion(ayuda, error);
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.fila()}>
        <input
          {...resto}
          type="checkbox"
          id={d.id}
          disabled={!cargando && disabled === true}
          aria-disabled={cargando || undefined}
          aria-busy={cargando || undefined}
          onClick={(e) => {
            if (cargando) return e.preventDefault();
            onClick?.(e);
          }}
          onChange={(e) => {
            if (!cargando) onChange?.(e);
          }}
          aria-describedby={d.describe}
          aria-invalid={error ? true : undefined}
          className={s.control()}
        />
        <span className={s.texto()}>{etiqueta}</span>
        {cargando ? <IconoEspera clase={s.espera()} /> : null}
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
  alElegir,
  maximo,
  alcance,
  forma,
}: DelGrupo & {
  tipo: "checkbox" | "radio";
  elegidas: readonly string[];
  alElegir?: ((valor: string) => void) | undefined;
  maximo?: number | undefined;
  alcance?: ReactNode;
} & PropsDeGrupo) {
  const s = grupo({ forma });
  const d = useDescripcion(ayuda, error);
  const lleno = maximo !== undefined && elegidas.length >= maximo;
  const apagada = (valor: string) => lleno && !elegidas.includes(valor);
  return (
    <fieldset className={s.raiz()} aria-describedby={d.describe}>
      <legend className={s.leyenda()}>{leyenda}</legend>
      {/* Las opciones ocupan mucho alto: el error va antes de ellas, junto a la primera, que toma el foco. */}
      <PieDelGrupo idError={d.idError} error={error} />
      <div className={s.opciones()}>
        {opciones.map((o, i) => (
          <label
            key={o.valor}
            htmlFor={`${d.id}-${i}`}
            className={s.fila({ class: apagada(o.valor) ? s.apagada() : undefined })}
          >
            <input
              type={tipo}
              id={`${d.id}-${i}`}
              name={name}
              value={o.valor}
              {...(alElegir
                ? {
                    checked: elegidas.includes(o.valor),
                    onChange: () => alElegir(o.valor),
                  }
                : { defaultChecked: elegidas.includes(o.valor) })}
              disabled={apagada(o.valor)}
              aria-invalid={error ? true : undefined}
              // Con detalle, el nombre es solo el suyo: lo que lo explica se oye después, como descripción.
              {...(o.detalles?.length
                ? {
                    "aria-labelledby": `${d.id}-${i}-nombre`,
                    "aria-describedby": `${d.id}-${i}-detalle`,
                  }
                : {})}
              className={s.control()}
            />
            {o.detalles?.length ? (
              <span className={s.conDetalle()}>
                <span id={`${d.id}-${i}-nombre`}>{o.texto}</span>
                <span id={`${d.id}-${i}-detalle`} className={s.detalle()}>
                  {o.detalles.map((x) => (
                    <span key={x} className="block">
                      {x}
                    </span>
                  ))}
                </span>
              </span>
            ) : (
              <span className={s.texto()}>
                {o.texto}
                {o.cuenta === undefined ? null : (
                  <>
                    {" "}
                    <span className={s.cuenta()}>{o.cuenta}</span>
                  </>
                )}
              </span>
            )}
          </label>
        ))}
      </div>
      {/* Siempre en la página: así se oye cuando cambia, y al llegar al máximo se sabe por qué se apagan. */}
      {alcance ? (
        <p role="status" className={s.alcance()}>
          {alcance}
        </p>
      ) : null}
      <PieDelGrupo idAyuda={d.idAyuda} ayuda={ayuda} />
    </fieldset>
  );
}

/**
 * Elegir varias de una lista corta (sus oficios): una casilla por opción, con su leyenda. Con
 * `forma="fichas"`, las mismas casillas en fila y redondas: el formulario envía lo mismo. Con
 * `alCambiar`, avisa lo que queda elegido y muestra siempre las `elegidas` que se le dicen; ahí puede
 * llevar un `maximo`: al llegar, las demás se apagan hasta quitar una, y `alcance` lo dice («5 de 5»).
 */
export function GrupoDeCasillas({
  elegidas = [],
  alCambiar,
  ...resto
}: DelGrupo & { readonly elegidas?: readonly string[] } & PropsDeGrupo &
  (
    | { readonly alCambiar?: undefined; readonly maximo?: undefined; readonly alcance?: undefined }
    | {
        readonly alCambiar: (elegidas: string[]) => void;
        readonly maximo?: number | undefined;
        /** Cuántas lleva de cuántas puede, ya en palabras. Se anuncia al cambiar. */
        readonly alcance?: ReactNode;
      }
  )) {
  return (
    <Grupo
      tipo="checkbox"
      elegidas={elegidas}
      alElegir={
        alCambiar
          ? (valor) =>
              alCambiar(
                elegidas.includes(valor)
                  ? elegidas.filter((e) => e !== valor)
                  : [...elegidas, valor],
              )
          : undefined
      }
      {...resto}
    />
  );
}

/**
 * Elegir una sola de pocas opciones a la vista (una opción del aviso, un motivo). En un formulario, `elegida` es la
 * que viene marcada y el envío trae la que quede. Con `alElegir`, lo elegido vale en el momento: avisa cada cambio y
 * muestra siempre la `elegida` que se le dice.
 */
export function Eleccion({
  elegida,
  ...resto
}: DelGrupo & {
  readonly elegida?: string | null;
  readonly alElegir?: (valor: string) => void;
} & PropsDeGrupo) {
  return <Grupo tipo="radio" elegidas={elegida ? [elegida] : []} {...resto} />;
}
