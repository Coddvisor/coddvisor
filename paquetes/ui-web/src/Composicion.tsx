// Las piezas que ordenan una pantalla: la tarjeta (una tarjeta, un tema; EX-21),
// la lista de datos, la pila y el formulario. Una pantalla no escribe clases:
// elige estas piezas.
import {
  apartado,
  conIcono,
  deDosEnDos,
  filaDeBotones,
  listaDeDatos,
  type PropsDePila,
  type PropsDeTarjeta,
  pila,
  rotulo,
  tarjetaConExtras,
  titulo,
} from "@coddvisor/ui-recetas";
import {
  type ComponentProps,
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

export function Tarjeta({
  titulo: tituloVisible,
  refDelTitulo,
  icono,
  iconoDelTitulo,
  juntoAlTitulo,
  enRotulo = false,
  paso,
  tono,
  pie,
  children,
}: {
  /** El título de la tarjeta: se ve y nombra la región, el mismo para todos. */
  readonly titulo?: ReactNode;
  /**
   * Para llevar el foco al título cuando la tarjeta se abre en la misma página
   * (una hoja): el título se puede enfocar y muestra su anillo.
   */
  readonly refDelTitulo?: Ref<HTMLHeadingElement>;
  /** Un ícono del catálogo, a la izquierda: dice de qué trata el bloque («Lo que hará»). Decorativo. */
  readonly icono?: ReactNode;
  /** Un ícono delante del título, en su mismo renglón. Decorativo. */
  readonly iconoDelTitulo?: ReactNode;
  /** Lo que acompaña al título en su renglón: cómo está, en una `Pastilla`. No es parte del nombre. */
  readonly juntoAlTitulo?: ReactNode;
  /** El título en la letra de máquina, chico: nombra lo que muestra la tarjeta sin competir con ello. */
  readonly enRotulo?: boolean;
  /** El número de su paso, en un círculo antes del título, en un formulario por pasos. */
  readonly paso?: number;
  /** Cómo se distingue de sus vecinas: oscura, elegida o suave. No dice nada solo: lo dice su texto. */
  readonly tono?: PropsDeTarjeta["tono"];
  /** Lo último, como su botón: en una fila de tarjetas de alto distinto, queda al pie de todas. */
  readonly pie?: ReactNode;
  readonly children: ReactNode;
}) {
  const id = useId();
  const enfocable = refDelTitulo !== undefined;
  const s = tarjetaConExtras({ conIcono: icono !== undefined, tono });
  const encabezado = tituloVisible ? (
    <h2
      ref={refDelTitulo}
      id={id}
      tabIndex={enfocable ? -1 : undefined}
      className={
        icono !== undefined || enRotulo
          ? rotulo()
          : titulo({ nivel: iconoDelTitulo === undefined ? "tarjeta" : 3, enfocable })
      }
    >
      {tituloVisible}
    </h2>
  ) : null;
  const cabeza =
    paso !== undefined ? (
      <div className={s.encabezado()}>
        <span className={s.paso()} aria-hidden="true">
          {paso}
        </span>
        {encabezado}
      </div>
    ) : iconoDelTitulo !== undefined || juntoAlTitulo !== undefined ? (
      <div className={s.cabeza()}>
        <div className={s.tituloConIcono()}>
          {iconoDelTitulo !== undefined ? (
            <span aria-hidden="true" className={s.iconoDelTitulo()}>
              {iconoDelTitulo}
            </span>
          ) : null}
          {encabezado}
        </div>
        {juntoAlTitulo}
      </div>
    ) : (
      encabezado
    );
  const elPie = pie ? <div className={s.pie()}>{pie}</div> : null;
  const contenido =
    icono !== undefined ? (
      <>
        <span className={s.icono()}>{icono}</span>
        <div className={s.cuerpo()}>
          {cabeza}
          {children}
          {elPie}
        </div>
      </>
    ) : (
      <>
        {cabeza}
        {children}
        {elPie}
      </>
    );
  const clase = s.raiz();
  const tema = tono === "oscura" ? "oscuro" : undefined;
  return tituloVisible ? (
    <section aria-labelledby={id} data-tema={tema} className={clase}>
      {contenido}
    </section>
  ) : (
    <div data-tema={tema} className={clase}>
      {contenido}
    </div>
  );
}

/**
 * Un bloque sin caja, con una línea arriba (EX-08, R36): un grupo de campos. Como la tarjeta, es una región
 * con el nombre de su título. Dentro de una tarjeta con título, su nivel es el 3.
 */
export function Apartado({
  titulo: tituloVisible,
  nivel = 2,
  conLinea,
  enRotulo = false,
  children,
}: {
  readonly titulo: ReactNode;
  readonly nivel?: 2 | 3;
  /** Sin la línea de arriba, para bloques que ya traen su propia caja. De fábrica la lleva. */
  readonly conLinea?: boolean;
  /** El título en la letra de máquina, chico, como el de la tarjeta: nombra lo que va debajo sin competir con ello. */
  readonly enRotulo?: boolean;
  readonly children: ReactNode;
}) {
  const id = useId();
  const Nivel = `h${nivel}` as const;
  return (
    <section aria-labelledby={id} className={apartado({ conLinea })}>
      <Nivel id={id} className={enRotulo ? rotulo() : titulo({ nivel })}>
        {tituloVisible}
      </Nivel>
      {children}
    </section>
  );
}

export interface Dato {
  readonly etiqueta: ReactNode;
  /** null o vacío: el dato falta, y se dice con la raya. */
  readonly valor: ReactNode | null;
}

/**
 * Un dato que falta (EX-19): una raya en el color del texto apagado. Nunca un
 * cero, que es un dato; nunca un blanco, que parece que no cargó; nunca se
 * borra la fila, que esconde qué se preguntó.
 */
const FALTA = "\u2014";

export function ListaDeDatos({
  datos,
  conLineas,
}: {
  readonly datos: readonly Dato[];
  /** Una línea entre dato y dato, en una ficha larga para leer de corrido (R45). */
  readonly conLineas?: boolean;
}) {
  const s = listaDeDatos({ conLineas });
  return (
    <dl className={s.raiz()}>
      {datos.map((d, i) => (
        <div key={i} className={s.fila()}>
          <dt className={s.termino()}>{d.etiqueta}</dt>
          {d.valor === null || d.valor === undefined || d.valor === "" ? (
            <dd className={s.falta()}>{FALTA}</dd>
          ) : (
            <dd className={s.valor()}>{d.valor}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

export function Pila({ espacio, children }: { readonly children: ReactNode } & PropsDePila) {
  return <div className={pila({ espacio })}>{children}</div>;
}

/** Una cosa con su ícono en un cuadro: su nombre y, debajo, sus datos. El ícono es un adorno. */
export function ConIcono({
  icono,
  titulo: nombre,
  children,
}: {
  readonly icono: ReactNode;
  readonly titulo: ReactNode;
  readonly children: ReactNode;
}) {
  const s = conIcono();
  return (
    <div className={s.raiz()}>
      <span aria-hidden="true" className={s.icono()}>
        {icono}
      </span>
      <div className={s.cuerpo()}>
        <p className={s.titulo()}>{nombre}</p>
        {children}
      </div>
    </div>
  );
}

/** Los campos de una tarjeta, de dos en dos en la computadora y de uno en uno en el teléfono. */
export function DeDosEnDos({ children }: { readonly children: ReactNode }) {
  return <div className={deDosEnDos()}>{children}</div>;
}

/** Los botones de un bloque, dos como máximo: a todo el ancho en el teléfono; en la web, en una fila. */
export function FilaDeBotones({ children }: { readonly children: ReactNode }) {
  return <div className={filaDeBotones()}>{children}</div>;
}

/**
 * Un formulario: sus campos uno debajo de otro. Nunca valida con el navegador:
 * lo dice la pantalla. Después de un envío, cuando la pantalla marca un campo,
 * el foco va al primero, que se lee con su error (EX-04): sin eso, quien no ve
 * la pantalla no se entera. Mientras un botón suyo espera la respuesta
 * (aria-busy), el error todavía no llegó.
 */
export function Formulario({
  children,
  onSubmit,
  ...resto
}: Omit<ComponentProps<"form">, "className" | "style">) {
  // Cada envío vuelve a dibujar: el mismo error dos veces también se revisa.
  const [, setEnvios] = useState(0);
  const envio = useRef<{ formulario: HTMLFormElement; desde: Element | null } | null>(null);
  useEffect(() => {
    const e = envio.current;
    if (!e || e.formulario.querySelector('[aria-busy="true"]')) return;
    envio.current = null;
    const campo = e.formulario.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!campo) return;
    // Enviado desde ese mismo campo (con Enter), pedir el foco otra vez no dice nada: sale y vuelve.
    if (campo === e.desde && document.activeElement === campo) campo.blur();
    campo.focus();
  });
  const enviar: ComponentProps<"form">["onSubmit"] = (e) => {
    envio.current = { formulario: e.currentTarget, desde: document.activeElement };
    setEnvios((n) => n + 1);
    onSubmit?.(e);
  };
  return (
    <form noValidate {...resto} onSubmit={enviar} className={pila({ espacio: "grande" })}>
      {children}
    </form>
  );
}
