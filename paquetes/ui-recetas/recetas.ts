// Las recetas de los componentes: la forma de cada uno, sus variantes y el
// tipo de sus props. Solo clases de token (paquetes/tokens): ningún color,
// tamaño ni tiempo escrito a mano. La web las extiende en paquetes/ui-web y la
// app, cuando llegue, en paquetes/ui-movil, con las mismas props.
//
// Lo que se mueve (EX-17): solo la forma, la opacidad y el color, con los
// tiempos y la curva de los tokens. El desplazamiento va con motion-safe: con
// «reducir movimiento», el principal presionado toma un tono más hondo.
import { tv, type VariantProps } from "tailwind-variants/lite";

// La versión sin fusión de clases: ninguna pantalla pasa className a un
// componente (skill sistema-de-diseno), así que no hay clases que fusionar, y
// la web carga unos 60 KB menos (EX-20). Si un día se fusionan clases, la
// fusión tiene que conocer los nombres de los tokens (text-body es un tamaño y
// text-foreground un color), o borra uno: lo vigila la prueba de las recetas.

/** El foco: un anillo en el papel del enlace, separado del control. Nunca se anima. */
const FOCO =
  "focus-visible:outline-solid focus-visible:outline-(length:--focus-ring-width) focus-visible:outline-offset-(--focus-ring-offset) focus-visible:outline-ring";

export const boton = tv({
  base: [
    // El relleno de los lados va en cada variante: sin fusión de clases, uno en
    // la base y otro en la variante quedarían los dos, y ganaría el que el CSS
    // escriba después.
    "inline-flex items-center justify-center gap-2 min-h-control min-w-control rounded-button",
    "font-sans text-body leading-body font-medium no-underline cursor-pointer select-none",
    "transition-[translate,scale,background-color,color,box-shadow,text-decoration-color] duration-(--duration-press) ease-ui",
    // Ocupado (aria-busy) no se apaga: sigue a la vista, con su ícono de espera (EX-20).
    "disabled:not-aria-busy:opacity-(--opacity-disabled) disabled:cursor-not-allowed aria-disabled:opacity-(--opacity-disabled) aria-disabled:cursor-not-allowed aria-busy:cursor-progress",
    "[&>svg]:size-icon-md [&>svg]:shrink-0",
    FOCO,
  ],
  variants: {
    intent: {
      // El único botón lleno de la vista (EX-10): ámbar, con su borde tostado
      // hacia adentro. Al presionarlo se hunde lo que mide ese borde.
      principal: [
        "px-6 bg-primary text-primary-foreground",
        "enabled:hover:bg-primary-pressed hover:duration-(--duration-hover-in)",
        "shadow-[inset_0_calc(var(--line-primary-edge)*-1)_0_var(--primary-edge)]",
        "motion-safe:enabled:active:translate-y-(--line-primary-edge) enabled:active:shadow-none",
        "motion-reduce:enabled:active:bg-primary-pressed",
      ],
      secundario: [
        "px-6 bg-secondary text-secondary-foreground",
        "motion-safe:enabled:active:translate-y-(--motion-press-offset) motion-safe:enabled:active:scale-(--motion-press-scale)",
      ],
      enlace: [
        "bg-transparent text-link underline underline-offset-4 px-1",
        "enabled:hover:decoration-(length:--line-selected)",
      ],
    },
    ancho: {
      completo: "w-full",
      propio: "",
    },
  },
  defaultVariants: { intent: "secundario", ancho: "propio" },
});
export type PropsDeBoton = VariantProps<typeof boton>;

/**
 * El botón para entrar con la cuenta de Google (EX-10, EX-18). Su fondo, su borde, su texto y su letra
 * los fijan las reglas de marca de Google (los tokens color.google-* y font.family.google), no la
 * paleta: nunca va en ámbar. Su forma sigue la escala de radios, como el botón de al lado: rectangular
 * o píldora, las dos que sus reglas permiten. Se mueve como el secundario; con «reducir movimiento», al
 * presionarlo toma el gris de Google.
 */
export const botonDeGoogle = tv({
  slots: {
    raiz: [
      "relative inline-flex w-full items-center justify-center gap-3 min-h-control px-3 rounded-button",
      "border border-google-border bg-google text-google-foreground",
      "font-google text-body leading-body font-medium no-underline cursor-pointer select-none",
      "transition-[translate,scale,background-color] duration-(--duration-press) ease-ui",
      // Trabajando va con aria-disabled, para no soltar el foco: ni se mueve ni cambia de fondo.
      "enabled:not-aria-disabled:hover:bg-google-hover hover:duration-(--duration-hover-in)",
      "motion-safe:enabled:not-aria-disabled:active:translate-y-(--motion-press-offset) motion-safe:enabled:not-aria-disabled:active:scale-(--motion-press-scale)",
      "motion-reduce:enabled:not-aria-disabled:active:bg-google-pressed",
      "disabled:opacity-(--opacity-disabled) disabled:cursor-not-allowed aria-disabled:not-aria-busy:opacity-(--opacity-disabled) aria-busy:cursor-progress",
      FOCO,
    ],
    logo: "size-icon-md shrink-0",
    // Trabajando, el reloj va al final, aparte: el logo y el texto no se mueven ni cambian.
    espera: "absolute end-4 size-icon-md shrink-0",
  },
});

/** El marco de cada página: la cabecera con el nombre completo, la línea fija y el pie. */
export const marco = tv({
  slots: {
    raiz: "min-h-dvh flex flex-col bg-background text-foreground font-sans text-body leading-body",
    cabecera: "bg-card border-b border-border",
    cabeceraDentro: "mx-auto w-full max-w-column px-4 py-2 flex flex-col gap-1",
    marca: [
      "inline-flex items-center gap-2 min-h-control self-start rounded-control",
      "text-lead font-medium tracking-title text-foreground no-underline",
      FOCO,
    ],
    // El logo de cada modo: sigue al data-tema de la página, no solo al del equipo.
    logo: "size-control shrink-0",
    logoClaro: "size-control shrink-0 dark:hidden",
    logoOscuro: "size-control shrink-0 hidden dark:block",
    // «Ir al contenido»: oculto hasta que llega el foco del teclado.
    saltar: [
      "sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-2 focus-visible:left-2 focus-visible:z-10",
      "focus-visible:inline-flex focus-visible:items-center focus-visible:min-h-control focus-visible:px-4",
      "focus-visible:rounded-control focus-visible:bg-card text-link underline underline-offset-4",
      FOCO,
    ],
    lineaPrivada: "text-small text-muted-foreground",
    contenido: "mx-auto w-full max-w-column px-4 py-6 flex-1 flex flex-col gap-6",
    pie: "bg-muted border-t border-border",
    pieDentro:
      "mx-auto w-full max-w-column px-4 py-6 flex flex-col gap-2 text-small text-muted-foreground",
    enlacePie: [
      "inline-flex items-center self-start min-h-control rounded-control",
      "text-link underline underline-offset-4",
      FOCO,
    ],
  },
});

/**
 * El marco de las pantallas de entrada (EX-17, EX-18): una noche con la luz de la marca, una tarjeta de
 * vidrio de una columna, igual en el teléfono y en la computadora, y el gato que se asoma sobre ella.
 * Abre de noche y usa la escala de radios redonda. Sobre el cielo solo va la tinta (el lema); lo que
 * se toca va en la tarjeta o en un botón con su propio fondo. Las luces se mueven solo con
 * «movimiento» permitido y se detienen con el botón de la cabecera (WCAG 2.2.2). El dibujo está en
 * ui-web/src/escena.css.
 */
export const marcoDeEntrada = tv({
  slots: {
    raiz: [
      "group/entrada relative isolate min-h-dvh flex flex-col overflow-x-clip",
      "text-foreground font-sans text-body leading-body",
    ],
    cielo: "fixed inset-0 -z-10 overflow-hidden bg-background pointer-events-none",
    luzA: "cielo-luz cielo-luz-a motion-safe:animate-cielo-a group-data-[fondo=quieto]/entrada:[animation-play-state:paused]",
    luzB: "cielo-luz cielo-luz-b motion-safe:animate-cielo-b group-data-[fondo=quieto]/entrada:[animation-play-state:paused]",
    luzC: "cielo-luz cielo-luz-c motion-safe:animate-cielo-c group-data-[fondo=quieto]/entrada:[animation-play-state:paused]",
    puntos: "cielo-puntos",
    cabecera: [
      "mx-auto w-full max-w-content-wide flex flex-wrap items-center justify-between gap-x-4 gap-y-2",
      "px-4 py-3 desktop:px-8 desktop:py-4",
    ],
    acciones: "flex items-center gap-2",
    lugarDeLaPausa: "contents motion-reduce:hidden",
    // En el teléfono, los dos botones de la cabecera van con su ícono: el nombre sigue ahí para el
    // lector de pantalla, y la marca y los dos caben en una fila.
    textoDeUnBoton: "max-tablet:sr-only",
    // El logo de cada modo: sigue al data-tema del marco.
    logoDia: "h-icon-md w-auto dark:hidden",
    logoNoche: "h-icon-md w-auto hidden dark:block",
    principal: [
      "flex-1 flex flex-col items-center px-4 pt-2 pb-4",
      "desktop:justify-center desktop:px-8",
    ],
    escenario: "escenario-de-entrada w-full max-w-content-entry flex flex-col items-center",
    // Sin z-index: así el gato queda sobre la tarjeta y su halo, detrás.
    lugarDeLaEscena: "escena-asoma relative flex justify-center",
    // Un enlace o un botón suelto mide lo suyo y va con el texto; el que pide todo el ancho lo dice.
    tarjeta: [
      "vidrio relative w-full rounded-card px-6 pb-8 desktop:px-8 flex flex-col gap-4",
      "[&>a]:self-start [&>button]:self-start",
    ],
    pieDeLaTarjeta: "flex flex-wrap justify-center gap-x-6 border-t border-border pt-2",
    enlace: [
      "inline-flex items-center min-h-control px-1 rounded-control",
      "text-small text-link underline underline-offset-4",
      FOCO,
    ],
    lema: "mt-6 desktop:mt-4 max-w-content-entry text-center text-lead text-foreground text-balance",
  },
  variants: {
    conEscena: {
      true: { tarjeta: "tarjeta-bajo-la-escena" },
      false: { tarjeta: "pt-8" },
    },
  },
  defaultVariants: { conEscena: false },
});

/**
 * La escena de la bienvenida (EX-17, su segunda excepción): el gato de la marca que asoma sobre la
 * tarjeta. Mira lo que tiene el foco, parpadea, cierra los ojos ante una contraseña, duda ante un error
 * y se contenta al entrar. Lo que responde a la persona dura scene.reply.*; flotar se repite en el
 * fondo (scene.cycle.float) y se detiene con data-quieta. Con «reducir movimiento» nada se mueve y el
 * ánimo cambia de una vez. Sus tonos son illustration.cat.*, que nunca pintan un control.
 */
export const escenaDeEntrada = tv({
  slots: {
    raiz: "group/gato relative grid place-items-center w-[var(--tamano-del-gato,var(--scene-size-cat))] aspect-square",
    halo: "escena-halo",
    // Sobre la tarjeta: su halo queda detrás de ella.
    dibujo: "relative z-10 size-full overflow-visible motion-safe:animate-gato-entra",
    cuerpo: [
      "[transform-box:fill-box] origin-bottom motion-safe:animate-gato-flota",
      "group-data-[quieta]/gato:[animation-play-state:paused]",
    ],
    cabeza: [
      "[transform-box:fill-box] origin-bottom",
      "motion-safe:transition-[rotate] motion-safe:duration-(--scene-reply-tilt) ease-ui",
      "group-data-[animo=duda]/gato:-rotate-7",
    ],
    tonoArriba: "[stop-color:var(--illustration-cat-face-top)]",
    tono: "[stop-color:var(--illustration-cat-face)]",
    tonoAbajo: "[stop-color:var(--illustration-cat-face-bottom)]",
    brillo: "[stop-color:var(--illustration-cat-shine)]",
    brilloFin: "[stop-color:var(--illustration-cat-shine-end)]",
    cuenca: "[stop-color:var(--illustration-cat-socket)]",
    cuencaHonda: "[stop-color:var(--illustration-cat-socket-deep)]",
    pupilaLuz: "[stop-color:var(--illustration-cat-pupil-light)]",
    pupila: "[stop-color:var(--illustration-cat-pupil)]",
    mirada: "motion-safe:transition-[translate] motion-safe:duration-(--scene-reply-look) ease-ui",
    chispa: "fill-(--illustration-cat-spark)",
    parpado: [
      "fill-(--illustration-cat-lid) [transform-box:fill-box] origin-top scale-y-0",
      "motion-safe:transition-[scale] motion-safe:duration-(--scene-reply-lid) ease-ui",
      "group-data-[tapa]/gato:[scale:1_1] group-data-[animo=contento]/gato:[scale:1_1]",
      "motion-safe:group-data-[parpadea]/gato:animate-gato-parpadea",
    ],
    lineaCerrada: [
      "fill-none stroke-(--illustration-cat-line) opacity-0",
      "motion-safe:transition-[opacity] motion-safe:duration-(--scene-reply-lid) ease-ui",
      "group-data-[tapa]/gato:opacity-[1]",
    ],
    lineaContenta: [
      "fill-none stroke-(--illustration-cat-line) opacity-0",
      "motion-safe:transition-[opacity] motion-safe:duration-(--scene-reply-lid) ease-ui",
      "group-data-[animo=contento]/gato:opacity-[1]",
    ],
  },
});

/**
 * Una lista para elegir una cosa de pocas (EX-18): los negocios donde trabaja la persona. Cada opción
 * es un botón entero, con su nombre, su detalle y una nota, y se toca en todo su ancho. Su borde es
 * el de un control (3 a 1). Mientras abre una, esa trabaja y las demás no se tocan.
 */
export const listaParaElegir = tv({
  slots: {
    raiz: "flex flex-col gap-2 m-0 p-0 list-none w-full self-stretch",
    fila: "flex",
    opcion: [
      "flex w-full items-center gap-3 min-h-control px-4 py-3 rounded-control text-left",
      "border border-border-control bg-transparent text-foreground cursor-pointer select-none",
      "transition-[translate,scale,background-color] duration-(--duration-press) ease-ui",
      // La que abre va con aria-disabled, para no soltar el foco: ni se mueve ni cambia de fondo.
      "enabled:not-aria-disabled:hover:bg-muted hover:duration-(--duration-hover-in)",
      "motion-safe:enabled:not-aria-disabled:active:translate-y-(--motion-press-offset) motion-safe:enabled:not-aria-disabled:active:scale-(--motion-press-scale)",
      "disabled:opacity-(--opacity-disabled) disabled:cursor-not-allowed aria-busy:cursor-progress",
      FOCO,
    ],
    cuerpo: "flex flex-col gap-1 min-w-0 flex-1",
    titulo: "text-body font-medium text-foreground wrap-anywhere",
    // El rol se lee antes que la nota: va en el texto de al lado del título, y la nota, más apagada.
    detalle: "text-small leading-small text-subtle-foreground wrap-anywhere",
    nota: "text-small leading-small text-muted-foreground",
    icono: "size-icon-md shrink-0 text-link",
  },
});

export const titulo = tv({
  base: "font-sans font-medium tracking-title text-foreground text-balance",
  variants: {
    nivel: { 1: "text-h1", 2: "text-h2" },
    // Un título al que la pantalla lleva el foco al abrir algo (una hoja): solo
    // lo enfoca el programa, así que su anillo se ve con cualquier foco, también
    // después de un toque o un clic.
    enfocable: {
      true: "rounded-control focus:outline-solid focus:outline-(length:--focus-ring-width) focus:outline-offset-(--focus-ring-offset) focus:outline-ring",
      false: "",
    },
  },
  defaultVariants: { nivel: 1, enfocable: false },
});
export type PropsDeTitulo = VariantProps<typeof titulo>;

export const parrafo = tv({
  base: "font-sans leading-body text-pretty",
  variants: {
    tono: {
      normal: "text-body text-foreground",
      suave: "text-small text-muted-foreground",
    },
  },
  defaultVariants: { tono: "normal" },
});
export type PropsDeParrafo = VariantProps<typeof parrafo>;

/** Un error dice qué pasó y qué hacer (EX-04), con ícono y texto (EX-18). */
export const avisoDeError = tv({
  slots: {
    raiz: "flex items-start gap-3 rounded-panel bg-error-surface text-error p-4",
    icono: "size-icon-md shrink-0",
    cuerpo: "flex flex-col gap-2 text-body leading-body",
  },
});

export const campo = tv({
  slots: {
    raiz: "flex flex-col gap-2",
    etiqueta: "text-body font-medium text-foreground",
    control: [
      "min-h-control w-full rounded-control border border-border-control bg-card px-3",
      "font-sans text-body text-foreground",
      FOCO,
      "focus-visible:border-ring aria-invalid:border-error",
    ],
    ayuda: "text-small text-muted-foreground",
    error: "flex items-start gap-2 text-small text-error",
  },
});

export const tarjeta = tv({
  base: [
    "flex flex-col gap-4 rounded-card border border-border bg-card p-6",
    // La luz de 1 px arriba: en oscuro separa la tarjeta del fondo. Va hacia
    // adentro: no es una sombra en reposo (EX-17).
    "shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]",
  ],
});

export const listaDeDatos = tv({
  slots: {
    raiz: "flex flex-col gap-3",
    fila: "flex flex-col gap-1",
    termino: "text-small text-muted-foreground",
    // Un correo largo se parte donde haga falta, sin guion que parezca suyo.
    valor: "text-body font-medium text-foreground wrap-anywhere",
    // Un dato que falta: la raya, apagada (EX-19).
    falta: "text-body text-muted-foreground",
  },
});

/** Lo que va uno debajo de otro, con el espacio de la escala. */
export const pila = tv({
  base: "flex flex-col",
  variants: {
    espacio: { chico: "gap-2", medio: "gap-4", grande: "gap-6" },
  },
  defaultVariants: { espacio: "medio" },
});
export type PropsDePila = VariantProps<typeof pila>;

/** Un área para escribir varias líneas: la forma del campo, con relleno arriba y abajo. */
export const areaDeTexto = tv({
  base: [
    "min-h-control w-full rounded-control border border-border-control bg-card px-3 py-2",
    "font-sans text-body leading-body text-foreground resize-y",
    FOCO,
    "focus-visible:border-ring aria-invalid:border-error",
  ],
});

/**
 * Un grupo de casillas o de opciones con su leyenda (EX-18): cada fila mide lo
 * que un control y se toca en todo su ancho. La marca va en tinta, nunca en ámbar (EX-08).
 */
export const grupo = tv({
  slots: {
    raiz: "flex flex-col gap-2 border-0 p-0 m-0 min-w-0",
    leyenda: "text-body font-medium text-foreground mb-2 p-0",
    fila: [
      "flex items-start gap-3 min-h-control py-3 px-3 rounded-control border border-border-control bg-card cursor-pointer",
      "has-checked:border-foreground has-focus-visible:outline-solid has-focus-visible:outline-(length:--focus-ring-width) has-focus-visible:outline-offset-(--focus-ring-offset) has-focus-visible:outline-ring",
    ],
    control: "shrink-0 size-check accent-foreground cursor-pointer focus-visible:outline-none",
    texto: "text-body leading-body text-foreground",
    ayuda: "text-small text-muted-foreground",
    error: "flex items-start gap-2 text-small text-error",
  },
});

/** La situación de algo en una pastilla: con ícono y texto, nunca solo con el color (EX-18). */
export const pastilla = tv({
  base: [
    "inline-flex items-center gap-2 self-start rounded-pill px-3 py-1",
    "text-small leading-small font-medium [&>svg]:size-icon-sm [&>svg]:shrink-0",
  ],
  variants: {
    tono: {
      espera: "bg-muted text-foreground",
      correcto: "bg-success-surface text-success",
      aviso: "bg-warning-surface text-warning",
      cerrado: "bg-muted text-muted-foreground",
      anulado: "bg-error-surface text-error",
    },
  },
  defaultVariants: { tono: "espera" },
});
export type PropsDePastilla = VariantProps<typeof pastilla>;

/** Lo que pasó, en orden: cada paso con su fecha, sobre una línea fina. */
export const lineaDeTiempo = tv({
  slots: {
    raiz: "flex flex-col gap-4 m-0 p-0 list-none",
    paso: "flex flex-col gap-1 border-l-(length:--line-selected) border-border-strong pl-4",
    titulo: "text-body font-medium text-foreground",
    detalle: "text-small text-muted-foreground",
  },
});

/**
 * Una pregunta antes de lo que no se deshace (EX-11): flota sobre la página,
 * con borde y sin sombra, y la página de atrás queda oscurecida.
 *
 * Las medidas salen de variables que existen en la página: max-w-column lee
 * --size-column e inset-x-gutter lee --space-gutter (los --spacing-*
 * del tema son solo referencias de Tailwind, no van a la hoja). Al angostarse
 * la pantalla, queda entre los márgenes de --space-gutter. El velo es la
 * tinta en claro y el fondo en oscuro, los dos más oscuros que la página, con
 * la opacidad del token: un número, por eso va en opacity y no en color-mix.
 */
export const confirmacion = tv({
  slots: {
    raiz: [
      // Entre los dos márgenes de la página, centrada y con el ancho de la columna como tope.
      "inset-x-gutter m-auto w-auto max-w-column rounded-panel border border-border bg-card text-foreground p-6",
      "backdrop:bg-foreground dark:backdrop:bg-background backdrop:opacity-(--opacity-disabled)",
    ],
    cuerpo: "flex flex-col gap-4",
    acciones: "flex flex-col gap-2",
  },
});

/**
 * Lo que una pantalla deja dicho siempre a la vista, como un recordatorio de
 * cuidado: con ícono y texto, sobre la superficie apagada. No es un error ni
 * se anuncia al aparecer (EX-04 y EX-18).
 */
export const avisoFijo = tv({
  slots: {
    raiz: "flex items-start gap-3 rounded-panel bg-muted text-foreground p-4",
    icono: "size-icon-md shrink-0",
    cuerpo: "flex flex-col gap-2 text-small leading-small",
  },
});

/**
 * Una conversación: los mensajes del más viejo al más nuevo, los propios a la
 * derecha y los de la otra parte a la izquierda, cada uno con quién y cuándo
 * debajo, en el texto apagado sobre la tarjeta. El texto va tal cual: respeta
 * sus saltos de línea y parte una palabra larga, sin volverla enlace.
 */
export const conversacion = tv({
  slots: {
    raiz: "flex flex-col gap-4",
    registro: "flex flex-col gap-4",
    lista: "flex flex-col gap-3 m-0 p-0 list-none",
    mensaje: "flex flex-col gap-1",
    burbuja:
      "rounded-panel px-4 py-3 text-body leading-body text-foreground whitespace-pre-wrap wrap-anywhere",
    // Quién y cuándo, sin partir la hora en dos líneas.
    pie: "text-small leading-small text-muted-foreground text-balance",
    vacio: "text-small leading-small text-muted-foreground",
  },
  variants: {
    propio: {
      // El propio, en el papel de la tarjeta con su borde; el de la otra parte,
      // en el apagado. Cada relleno con su pareja de texto (foreground).
      true: { mensaje: "self-end items-end ms-12", burbuja: "bg-card border border-border-strong" },
      false: { mensaje: "self-start items-start me-12", burbuja: "bg-muted" },
    },
  },
  defaultVariants: { propio: false },
});

/**
 * Una lista de filas (EX-08): una cosa por fila, con su nombre, sus datos en
 * el texto apagado, su situación y, si tiene, lo que se hace con ella. En el
 * teléfono, una columna; en la web ancha, la acción va a la derecha. Las filas
 * se separan con una línea fina, dentro del papel de la tarjeta.
 */
export const listaDeFilas = tv({
  slots: {
    raiz: [
      "flex flex-col m-0 p-0 list-none rounded-card border border-border bg-card",
      "shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]",
    ],
    fila: [
      "flex flex-col gap-3 px-4 py-4 border-b border-border last:border-b-0",
      "desktop:flex-row desktop:items-center desktop:justify-between",
    ],
    cuerpo: "flex flex-col gap-1 min-w-0",
    titulo: "text-body font-medium text-foreground wrap-anywhere",
    detalle: "text-small leading-small text-muted-foreground wrap-anywhere",
    pie: "flex flex-col gap-2 desktop:flex-row desktop:items-center desktop:shrink-0",
  },
});

/**
 * Opciones en píldoras: radios de verdad, y la elegida se rellena en tinta
 * (EX-08). «fila» es el período de una lista: las opciones se reparten el
 * renglón y pasan al siguiente si no caben. «selector» es el de un formulario,
 * «Gasto» y «Compra»: a todo el ancho, más alto, con el ícono delante. Elegir
 * una cambia el color, nunca la medida.
 */
export const pildoras = tv({
  slots: {
    raiz: "flex gap-2",
    opcion: [
      "relative inline-flex flex-1 items-center justify-center gap-2 rounded-pill border border-border bg-card px-4",
      "min-h-control cursor-pointer text-body font-medium text-foreground select-none",
      "has-checked:border-foreground has-checked:bg-foreground has-checked:text-background",
      "has-focus-visible:outline-solid has-focus-visible:outline-(length:--focus-ring-width) has-focus-visible:outline-offset-(--focus-ring-offset) has-focus-visible:outline-ring",
      "[&>svg]:size-icon-md [&>svg]:shrink-0",
    ],
    entrada: "sr-only",
  },
  variants: {
    forma: {
      fila: { raiz: "flex-wrap", opcion: "flex-auto" },
      selector: {
        raiz: "w-full",
        opcion: "min-h-amount-field text-card-title [&>svg]:size-icon-lg",
      },
    },
  },
  defaultVariants: { forma: "fila" },
});
export type PropsDePildoras = VariantProps<typeof pildoras>;

/**
 * Los cuadros de categorías de un pago: radios grandes con su ícono. El
 * elegido se rellena en tinta sin cambiar de lugar ni de tamaño: el borde es
 * el mismo elegido o no, y el cuadro de «Añadir categoría» mide lo mismo, con
 * el borde de rayas.
 */
export const cuadrosDeCategorias = tv({
  slots: {
    raiz: "grid grid-cols-2 gap-3 tablet:grid-cols-3 desktop:grid-cols-4",
    cuadro: [
      "relative flex min-h-action-tile flex-col items-center justify-center gap-2 rounded-card border border-border bg-card p-3",
      "cursor-pointer text-center text-body font-medium text-foreground select-none",
      "hover:bg-muted has-checked:border-foreground has-checked:bg-foreground has-checked:text-background",
      "has-focus-visible:outline-solid has-focus-visible:outline-(length:--focus-ring-width) has-focus-visible:outline-offset-(--focus-ring-offset) has-focus-visible:outline-ring",
    ],
    anadir: [
      "relative flex min-h-action-tile w-full flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border-strong bg-card p-3",
      "cursor-pointer text-center text-body font-medium text-foreground hover:bg-muted",
      "focus-visible:outline-solid focus-visible:outline-(length:--focus-ring-width) focus-visible:outline-offset-(--focus-ring-offset) focus-visible:outline-ring",
    ],
    icono: "inline-flex size-action-tile-icon items-center justify-center [&>svg]:size-icon-lg",
    nombre: "wrap-anywhere",
    entrada: "sr-only",
  },
});

/** El campo de un monto: grande, con el símbolo de la moneda delante y las cifras alineadas. */
export const campoDeMonto = tv({
  slots: {
    caja: [
      "flex items-center rounded-control border border-border-control bg-card",
      "focus-within:border-ring has-aria-invalid:border-error",
      "has-focus-visible:outline-solid has-focus-visible:outline-(length:--focus-ring-width) has-focus-visible:outline-offset-(--focus-ring-offset) has-focus-visible:outline-ring",
    ],
    simbolo: "pl-4 text-card-title font-medium text-muted-foreground",
    control:
      "h-amount-field w-full min-w-0 bg-transparent px-2 text-card-title tabular-nums text-foreground outline-none",
  },
});

/** La lista de sugerencias de un campo: flota debajo, con borde, y la opción activa se pinta. */
export const sugerencias = tv({
  slots: {
    raiz: "relative flex flex-col gap-2",
    lista: [
      "absolute top-full z-20 mt-1 m-0 max-h-72 w-full list-none overflow-auto p-0",
      "rounded-control border border-border bg-popover text-popover-foreground shadow-menu",
    ],
    opcion: [
      "flex min-h-control cursor-pointer items-center px-3 text-body text-foreground",
      "aria-selected:bg-muted aria-selected:font-medium",
    ],
  },
});

/**
 * Una cifra del período (EX-14): lo que es, su valor grande y una nota. Sin
 * valor es una raya, nunca un cero (EX-19): un cero dice que se contó y no hubo
 * nada, y la raya dice que todavía no hay de dónde sacarlo. Las cifras van en
 * una fila que en el teléfono baja a una columna.
 */
export const cifra = tv({
  slots: {
    raiz: "flex flex-col gap-1",
    termino: "text-small font-medium text-muted-foreground",
    valor: "m-0 text-card-title font-medium tabular-nums text-foreground",
    nota: "m-0 text-small text-muted-foreground",
    solo: "sr-only",
    grupo: "m-0 grid gap-3 tablet:grid-cols-3",
  },
  variants: {
    // En su propia caja, o plana cuando ya va dentro de otra tarjeta: nunca una caja dentro de otra (EX-21).
    forma: {
      caja: { raiz: "rounded-card border border-border bg-card p-4" },
      plana: {},
    },
  },
  defaultVariants: { forma: "caja" },
});
export type PropsDeCifra = VariantProps<typeof cifra>;

/** El cuadro con el ícono del tipo de un registro, al lado de su nombre: decorativo. */
export const mosaico = tv({
  base: "inline-flex size-control-md shrink-0 items-center justify-center rounded-control [&>svg]:size-icon-md",
  variants: {
    tono: {
      neutro: "bg-muted text-foreground",
      destacado: "bg-secondary text-secondary-foreground",
    },
  },
  defaultVariants: { tono: "neutro" },
});
export type PropsDeMosaico = VariantProps<typeof mosaico>;

/**
 * Un aviso que aparece abajo, dice lo que pasó y se va (EX-14): se anuncia sin
 * quitarle el foco a nadie, y se cierra con su botón. Sin sombra en reposo
 * (EX-17): lo separa su borde; flota, así que sí lleva la del menú.
 */
export const avisoFlotante = tv({
  slots: {
    raiz: [
      "fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-column items-center justify-between gap-3",
      "rounded-card border border-border bg-foreground px-4 py-3 text-body text-background shadow-menu",
    ],
    texto: "m-0 wrap-anywhere",
    cerrar: [
      "inline-flex size-control shrink-0 items-center justify-center rounded-pill text-background",
      "hover:bg-background/20 focus-visible:outline-solid focus-visible:outline-(length:--focus-ring-width) focus-visible:outline-offset-(--focus-ring-offset) focus-visible:outline-background",
      "[&>svg]:size-icon-md",
    ],
  },
});

/** La tarjeta del consejero: dice qué cambió y lo que eso significa, arriba de la lista, y se cierra. */
export const consejero = tv({
  slots: {
    raiz: [
      "flex flex-col gap-3 rounded-card border border-border bg-card p-4",
      "shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]",
    ],
    cabeza: "flex items-start justify-between gap-3",
    titulo: "m-0 text-card-title font-medium text-foreground wrap-anywhere",
    cerrar: [
      "inline-flex size-control shrink-0 items-center justify-center rounded-pill text-muted-foreground",
      "hover:bg-muted focus-visible:outline-solid focus-visible:outline-(length:--focus-ring-width) focus-visible:outline-offset-(--focus-ring-offset) focus-visible:outline-ring",
      "[&>svg]:size-icon-md",
    ],
    cuerpo: "flex flex-col gap-3 text-body text-foreground",
  },
});

/** Los pagos que esperan una decisión (RF-CAJ-09): cada uno con su monto, su vencimiento y tres acciones. */
export const pagosPendientes = tv({
  slots: {
    raiz: "flex flex-col gap-3 rounded-card border border-border bg-card p-4",
    titulo: "m-0 text-card-title font-medium text-foreground",
    lista: "m-0 flex list-none flex-col gap-3 p-0",
    pago: "flex flex-col gap-3 border-t border-border pt-3 first:border-t-0 first:pt-0",
    cuerpo: "flex flex-col gap-1",
    nombre: "m-0 text-body font-medium text-foreground wrap-anywhere",
    detalle: "m-0 text-small text-muted-foreground",
    acciones: "flex flex-col gap-2 tablet:flex-row tablet:flex-wrap tablet:items-center",
  },
});

/** Lo vacío enseña (EX-14): qué es esto, para qué sirve y qué hacer ahora. */
export const pantallaVacia = tv({
  slots: {
    raiz: "flex flex-col items-center gap-3 rounded-card border border-border bg-card px-6 py-8 text-center",
    titulo: "m-0 text-card-title font-medium text-foreground",
    texto: "m-0 max-w-column text-body text-muted-foreground",
    acciones: "flex flex-col items-stretch gap-2 tablet:flex-row tablet:items-center",
  },
});

/**
 * Una tabla de registros (EX-29): lo del período, del más nuevo al más viejo.
 * Si no cabe, la primera columna (la que dice qué es cada fila) y el monto
 * quedan fijos y lo demás corre de lado. Cada celda fija toma el fondo de su
 * fila (`bg-inherit`) para que lo que corre no se vea por debajo. Lo apagado
 * (un pago anulado) pierde el color del texto, no su lugar; lo marcado, el
 * pago recién guardado, se pinta un momento. Las medidas son las de la tabla
 * (`size.table-header` y `size.table-row`).
 */
export const tabla = tv({
  slots: {
    raiz: "flex flex-col overflow-hidden rounded-card border border-border bg-card",
    desplazable: [
      "w-full overflow-x-auto",
      "focus-visible:outline-solid focus-visible:outline-(length:--focus-ring-width) focus-visible:-outline-offset-2 focus-visible:outline-ring",
    ],
    tabla: "w-full border-separate border-spacing-0 text-body",
    encabezado: [
      "h-table-header px-4 whitespace-nowrap bg-muted text-left text-small font-medium text-muted-foreground",
      "data-[fija=inicio]:max-w-2/5 data-[fija=inicio]:whitespace-normal",
      "data-[fija=inicio]:sticky data-[fija=inicio]:left-0 data-[fija=inicio]:z-10",
      "data-[fija=fin]:sticky data-[fija=fin]:right-0 data-[fija=fin]:z-10",
      "data-[alineada=derecha]:text-right",
    ],
    fila: [
      "group bg-card text-foreground",
      "data-[apagada=true]:text-muted-foreground",
      "data-[marcada=true]:bg-success-surface",
    ],
    celda: [
      "h-table-row px-4 border-t border-border whitespace-nowrap bg-inherit text-left font-regular",
      "data-[fija=inicio]:sticky data-[fija=inicio]:left-0 data-[fija=inicio]:z-10",
      "data-[fija=inicio]:max-w-2/5 data-[fija=inicio]:min-w-0 data-[fija=inicio]:whitespace-normal",
      // Un anulado se distingue sin leer: su importe va tachado, y queda fijo a la vista (EX-29).
      "group-data-[apagada=true]:data-[fija=fin]:line-through",
      "data-[fija=fin]:sticky data-[fija=fin]:right-0 data-[fija=fin]:z-10",
      "data-[alineada=derecha]:text-right",
    ],
    pie: "flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3",
    texto: "text-small text-muted-foreground",
    paginas: "flex items-center gap-2",
  },
});

/**
 * Un panel lateral (EX-08): se abre sobre la página para ver o cambiar una
 * cosa sin salir de la lista. En el teléfono ocupa la pantalla; en la web
 * ancha, el costado derecho con el ancho de la columna. Sin sombra (EX-17): lo
 * separa su borde y la página oscurecida. Entra bajando lo que dice el token y
 * en el tiempo de abrir un panel; con «reducir movimiento», solo aparece.
 */
export const panelLateral = tv({
  slots: {
    raiz: [
      "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-column p-0",
      "border-l border-border bg-card text-foreground",
      "transition-[opacity,translate] duration-(--duration-panel-open) ease-ui",
      "starting:open:opacity-0 motion-safe:starting:open:-translate-y-(--motion-panel-drop)",
      "backdrop:bg-foreground dark:backdrop:bg-background backdrop:opacity-(--opacity-disabled)",
    ],
    cabecera: "flex items-start justify-between gap-4 border-b border-border px-4 py-4",
    cuerpo: "flex flex-col gap-6 px-4 py-6 overflow-y-auto",
  },
});

/**
 * Un enlace para mandar a otra persona: el enlace entero a la vista, para
 * leerlo, y debajo cómo mandarlo. Lo copiado se dice con ícono y texto (EX-18).
 */
export const copiarEnlace = tv({
  slots: {
    raiz: "flex flex-col gap-3",
    etiqueta: "text-small text-muted-foreground",
    enlace:
      "rounded-control border border-border-control bg-muted px-3 py-3 font-mono text-small leading-small text-foreground wrap-anywhere select-all",
    acciones: "flex flex-col gap-2",
    hecho: "flex items-center gap-2 text-small text-success [&>svg]:size-icon-sm [&>svg]:shrink-0",
    noSePudo: "text-small text-foreground",
  },
});

/**
 * Un gráfico de barras (RF-TAL-24): las cifras de un período, una barra por
 * hora o por día. No escribe sus cifras (EX-21): muestra una sola, la de la
 * barra elegida, que cambia al tocar otra o al recorrerlas con el teclado. El
 * dibujo es un solo control, para que cada barra no tenga que medir 24 px.
 * La destacada (hoy) va en su color y además con una raya debajo (EX-18); la
 * elegida lleva un anillo.
 */
export const graficoDeBarras = tv({
  slots: {
    raiz: "flex flex-col gap-3",
    cifra:
      "cifra text-body font-medium tabular-nums text-foreground min-h-control flex items-center",
    dibujo: [
      "flex h-32 items-stretch gap-1 rounded-control cursor-pointer touch-manipulation select-none",
      FOCO,
    ],
    columna: "flex h-full min-w-0 flex-1 flex-col items-stretch justify-end gap-1",
    barra: [
      "w-full min-h-1 rounded-t-control bg-chart",
      "data-[destacada=true]:bg-chart-today",
      "data-[elegida=true]:outline-solid data-[elegida=true]:outline-2 data-[elegida=true]:outline-offset-1 data-[elegida=true]:outline-foreground",
    ],
    marca: "h-1 w-full rounded-pill bg-foreground invisible data-[marca=true]:visible",
  },
});

/**
 * Una lista con barras (RF-TAL-24): lo más visto, de dónde llegan, desde qué
 * equipo. Cada fila dice su texto y su cifra; detrás, una barra de adorno que
 * mide lo suyo frente a la más grande.
 */
export const listaConBarras = tv({
  slots: {
    raiz: "flex flex-col gap-2 m-0 p-0 list-none",
    fila: "relative flex items-center justify-between gap-3 overflow-hidden rounded-control px-3 py-2",
    barra: "absolute inset-y-0 left-0 bg-secondary",
    texto: "relative text-body text-foreground wrap-anywhere",
    cifra: "relative shrink-0 text-body font-medium tabular-nums text-foreground",
  },
});
