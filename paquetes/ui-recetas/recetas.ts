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

/** Lo común de los botones de una tarjeta. */
const COMPACTO = [
  "px-3 border bg-card [&>svg]:size-icon-sm",
  "desktop:pointer-fine:min-h-control-sm desktop:px-2 desktop:text-small desktop:leading-small",
  "enabled:not-aria-disabled:hover:bg-muted hover:duration-(--duration-hover-in)",
  "motion-safe:enabled:not-aria-disabled:active:translate-y-(--motion-press-offset) motion-safe:enabled:not-aria-disabled:active:scale-(--motion-press-scale)",
];

export const boton = tv({
  base: [
    // El relleno de los lados va en cada variante: sin fusión de clases, uno en
    // la base y otro en la variante quedarían los dos, y ganaría el que el CSS
    // escriba después. Los que van llenos llevan borde con los colores forzados
    // del sistema, que quita los fondos y las sombras (EX-18).
    "inline-flex items-center justify-center gap-2 min-h-control rounded-button",
    "font-sans text-body leading-body font-medium no-underline cursor-pointer select-none",
    "transition-[translate,scale,background-color,color,box-shadow,text-decoration-color] duration-(--duration-press) ease-ui",
    // Ocupado (aria-busy) no se apaga: sigue a la vista, con su ícono de espera (EX-20).
    "disabled:not-aria-busy:opacity-(--opacity-disabled) disabled:cursor-not-allowed aria-disabled:not-aria-busy:opacity-(--opacity-disabled) aria-disabled:not-aria-busy:cursor-not-allowed aria-busy:cursor-progress",
    "[&>svg]:size-icon-md [&>svg]:shrink-0",
    FOCO,
  ],
  variants: {
    intent: {
      // El único botón lleno de la vista (EX-10): ámbar, con su borde tostado
      // hacia adentro. Al presionarlo se hunde lo que mide ese borde.
      principal: [
        "px-6 bg-primary text-primary-foreground forced-colors:border",
        "enabled:not-aria-disabled:hover:bg-primary-pressed hover:duration-(--duration-hover-in)",
        "shadow-[inset_0_calc(var(--line-primary-edge)*-1)_0_var(--primary-edge)]",
        "motion-safe:enabled:not-aria-disabled:active:translate-y-(--line-primary-edge) enabled:not-aria-disabled:active:shadow-none",
        "motion-reduce:enabled:not-aria-disabled:active:bg-primary-pressed",
      ],
      secundario: [
        "px-6 bg-secondary text-secondary-foreground forced-colors:border",
        "motion-safe:enabled:not-aria-disabled:active:translate-y-(--motion-press-offset) motion-safe:enabled:not-aria-disabled:active:scale-(--motion-press-scale)",
      ],
      // Con borde y sin relleno (R41): lo segundo de una página, como compartir un aviso.
      contorno: [
        "px-6 border border-border-control bg-card text-link",
        "enabled:not-aria-disabled:hover:bg-muted hover:duration-(--duration-hover-in)",
        "motion-safe:enabled:not-aria-disabled:active:translate-y-(--motion-press-offset) motion-safe:enabled:not-aria-disabled:active:scale-(--motion-press-scale)",
      ],
      // Uno entre varios iguales, dentro de una tarjeta (R41): poco aire, para que quepan juntos. En el
      // teléfono y la tableta conservan el alto que pide el dedo; con ratón es más bajo.
      compacto: [COMPACTO, "border-border-control text-foreground"],
      // El compacto del «me interesa», con el rojo de su corazón.
      interes: [COMPACTO, "border-error text-error"],
      enlace: [
        "bg-transparent text-link underline underline-offset-4 px-1",
        "enabled:hover:decoration-(length:--line-selected)",
      ],
      // Lo que hace algo suelto y pesa poco: volver, salir, reportar, el libro del pie (EX-18, R36). Su
      // ícono y su palabra, sin relleno ni subrayado: el subrayado queda para un enlace dentro de una
      // frase, o suelto y sin ícono. Sin aire a los lados y del ancho de su palabra, para que su ícono quede en el borde de lo que
      // tiene encima y debajo, también en una columna que estira lo suyo.
      discreto: [
        "w-fit px-0 bg-transparent text-subtle-foreground hover:text-foreground hover:duration-(--duration-hover-in)",
        "motion-safe:enabled:not-aria-disabled:active:translate-y-(--motion-press-offset) motion-safe:enabled:not-aria-disabled:active:scale-(--motion-press-scale)",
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
 * Un botón mientras corre su espera («Puede pedir otro en 0:42»): se lee como un texto, ni apagado ni
 * subrayado, y ocupa lo mismo que el botón. Va aparte porque, sin fusión de clases, sus colores y los de
 * una intención quedarían los dos.
 */
export const botonEnEspera = tv({
  base: [
    "inline-flex items-center justify-center min-h-control rounded-button px-1 bg-transparent",
    "font-sans text-body leading-body font-regular text-muted-foreground tabular-nums cursor-default select-none",
    FOCO,
  ],
  variants: { ancho: { completo: "w-full", propio: "" } },
  defaultVariants: { ancho: "propio" },
});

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

/**
 * Una pestaña de la barra de abajo del teléfono (EX-26): su ícono sobre su nombre, a todo lo alto de la
 * barra. La marcada va en tinta y con su raya arriba, para no decirlo solo con el color (EX-18). En la
 * barra de nombres largos (lo dice el Marco, `data-nombres-largos`), con la letra tan grande que no caben,
 * solo se ve el de la marcada: las otras quedan con su ícono, y su nombre lo dice el lector de pantalla. La
 * comparten los enlaces de la barra y el botón de la cuenta, que es la última.
 */
const PESTANA = [
  // Sin min-w-0: la pestaña mide por lo menos su palabra más larga, y las otras le ceden sitio.
  "relative flex flex-1 flex-col items-center justify-center gap-1 min-h-control px-1 max-tabbar:px-0",
  "border-0 bg-transparent text-label font-medium text-muted-foreground no-underline cursor-pointer select-none",
  // Un nombre largo, o con la letra grande, usa dos líneas: cortado no se entiende.
  "[&>svg]:size-icon-lg [&>svg]:shrink-0 [&>span]:max-w-full [&>span]:line-clamp-2 [&>span]:break-words [&>span]:text-center",
  "group-data-nombres-largos/barra:max-tabbar:not-aria-[current=page]:min-w-0",
  "group-data-nombres-largos/barra:max-tabbar:not-aria-[current=page]:[&>span]:sr-only",
  // Con cuatro pestañas dejan de caber antes.
  "group-data-cuatro/barra:max-tabbar-four:px-0",
  "group-data-cuatro/barra:max-tabbar-four:not-aria-[current=page]:min-w-0",
  "group-data-cuatro/barra:max-tabbar-four:not-aria-[current=page]:[&>span]:sr-only",
  "transition-[color,scale] duration-(--duration-press) ease-ui motion-safe:active:scale-(--motion-press-scale)",
  "before:absolute before:inset-x-3 before:top-0 before:h-(--line-selected) before:rounded-pill before:bg-foreground before:hidden",
  "aria-[current=page]:text-foreground aria-[current=page]:before:block",
  FOCO,
];

/** Los siete papeles de la franja de la marca, en orden (EX-17). Cada receta que la lleva dice su alto y su ancho. */
export const papelesDeLaFranja = [
  "flex-1 bg-brand-stripe-1",
  "flex-1 bg-brand-stripe-2",
  "flex-1 bg-brand-stripe-3",
  "flex-1 bg-brand-stripe-4",
  "flex-1 bg-brand-stripe-5",
  "flex-1 bg-brand-stripe-6",
  "flex-1 bg-brand-stripe-7",
] as const;

/**
 * Lo que va de lado a lado de la pantalla: la cabecera y el pie (R59, como la maqueta de Talento). Su aire es uno
 * solo, sea cual sea la página que llevan: así la firma y el menú no se mueven al ir de una a otra (EX-33).
 */
const DE_LADO_A_LADO = "w-full px-4 tablet:px-6 wide:px-12";
/** El ancho de una portada: el de la página ancha, para que todo lo de la página empiece en el mismo borde. */
const DE_LA_PORTADA = "mx-auto w-full max-w-content-wide";

/**
 * El marco de cada página (RF-TAL-19, EX-17): la cabecera, un bloque oscuro (data-tema="oscuro" y el
 * papel de la tarjeta, que en oscuro es el cobalto) que abre con la línea privada en su fila delgada y
 * sigue con la firma; bajo ella, la franja de siete papeles; en medio, la página, que pone su propio ancho
 * (Pagina); y el pie, también oscuro. La firma es el logotipo y el nombre del producto desde la tableta,
 * y en el teléfono el gato y el nombre completo en texto.
 */
export const marco = tv({
  slots: {
    raiz: "group/marco min-h-dvh flex flex-col bg-background text-foreground font-sans text-body leading-body",
    // «Ir al contenido»: oculto hasta que llega el foco del teclado.
    saltar: [
      "sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-2 focus-visible:left-2 focus-visible:z-10",
      "focus-visible:inline-flex focus-visible:items-center focus-visible:min-h-control focus-visible:px-4",
      "focus-visible:rounded-control focus-visible:bg-card text-link underline underline-offset-4",
      FOCO,
    ],
    cabecera: "bg-card text-foreground",
    privada: [DE_LADO_A_LADO, "pt-2"],
    lineaPrivada: "m-0 text-label leading-label text-subtle-foreground",
    cabeceraDentro: [
      DE_LADO_A_LADO,
      // Si la firma y los botones no caben en una fila, como con la letra grande, los botones bajan.
      "flex flex-wrap items-center gap-x-1 gap-y-2 tablet:gap-4",
      "min-h-masthead-phone tablet:min-h-masthead max-tablet:pe-2",
    ],
    firma: [
      // En el teléfono cede sitio: el nombre baja de línea, y los botones pasan abajo solo si no entra
      // ni así (su palabra más larga). No depende de cuánto mida cada letra en cada teléfono.
      "inline-flex items-center gap-2 flex-1 min-w-min max-w-max tablet:flex-none min-h-control rounded-control",
      "text-foreground no-underline",
      FOCO,
    ],
    // Los logos del fondo oscuro, decorativos: el nombre de la firma ya lo dice.
    logotipo: "hidden tablet:block h-icon-lg w-auto shrink-0",
    isotipo: "size-icon-lg shrink-0",
    divisor: "hidden tablet:block self-center h-icon-md border-l border-muted-foreground",
    nombre: "text-body font-medium",
    producto:
      "hidden tablet:inline text-card-title-wide font-medium tracking-card-title whitespace-nowrap",
    // La franja cierra el bloque oscuro de arriba. Si la página trae su portada, el bloque sigue hasta el pie
    // de la portada y la franja es la de ella. Una portada escondida no cuenta: mientras otra página carga,
    // React deja la anterior en el documento con `display: none`. Sin `:has()` en el navegador, se ven las dos.
    franja:
      "flex h-(--line-brand-stripe) group-has-[[data-portada]:not([style*='none'])]/marco:hidden",
    // El menú del lado en la cabecera, desde la computadora; en el teléfono va en la barra de abajo.
    menu: "max-desktop:hidden flex items-center gap-1",
    enlaceDelMenu: [
      "inline-flex items-center min-h-control px-3 rounded-control whitespace-nowrap",
      "text-body font-medium text-subtle-foreground no-underline",
      "transition-[background-color,color] duration-(--duration-hover-out) ease-ui",
      "hover:bg-secondary hover:text-foreground hover:duration-(--duration-hover-in)",
      "aria-[current=page]:bg-secondary aria-[current=page]:text-foreground",
      FOCO,
    ],
    fin: "ms-auto flex items-center gap-2",
    // La acción de la cabecera tiene la forma del botón secundario (EX-10). En el teléfono va solo su ícono: menos aire.
    accion: "max-tablet:min-w-control max-tablet:px-3",
    // La campana (RF-TAL-63): un ícono del tamaño de un toque, con su cifra encima, en celeste y no en ámbar ni
    // en rojo: no es la acción principal ni un error.
    campana: [
      "relative inline-flex items-center justify-center shrink-0 size-control rounded-control",
      "text-subtle-foreground no-underline [&>svg]:size-icon-md",
      "transition-[background-color,color] duration-(--duration-hover-out) ease-ui",
      "hover:bg-secondary hover:text-foreground hover:duration-(--duration-hover-in)",
      "aria-[current=page]:bg-secondary aria-[current=page]:text-foreground",
      FOCO,
    ],
    cifraDeLaCampana: [
      "absolute top-1 end-1 inline-flex items-center justify-center min-w-icon-sm px-1 rounded-pill",
      "bg-link text-background text-label leading-label font-medium forced-colors:outline",
    ],
    // El texto de la acción: en el teléfono queda el ícono, y el nombre para el lector de pantalla.
    textoDeLaAccion: "max-tablet:sr-only",
    barra: [
      "group/barra desktop:hidden fixed inset-x-0 bottom-0 z-10 flex h-tabbar",
      "border-t border-border bg-background text-foreground",
    ],
    pestana: PESTANA,
    // El sitio de una pestaña que todavía no se sabe cuál es: mide lo mismo que ella y no dice nada.
    porLlegar: "flex-1 px-1",
    // Con el encabezado de un negocio (R46), arriba lleva la luz de la marca, que baja y se apaga.
    contenido:
      "flex-1 flex flex-col group-has-[[data-con-luz]:not([style*='none'])]/marco:pagina-con-luz",
    pie: "mt-12 bg-card text-foreground",
    pieDentro: [
      DE_LADO_A_LADO,
      "py-6 flex flex-col gap-4 tablet:flex-row tablet:flex-wrap tablet:items-center tablet:gap-x-6",
      "text-small text-foreground",
    ],
    // Qué es el producto; a su derecha, desde la tableta, los enlaces.
    frase: "m-0 min-w-0",
    enlacesDelPie: "m-0 p-0 list-none flex flex-wrap gap-x-4 tablet:ms-auto",
    // Un enlace suelto, en el azul de los enlaces y subrayado, con ícono o sin él (EX-18).
    enlaceDelPie: [
      "inline-flex items-center gap-2 min-h-control rounded-control",
      "text-link underline underline-offset-4 [&>svg]:size-icon-sm [&>svg]:shrink-0",
      FOCO,
    ],
  },
  variants: {
    // Con el logotipo, el teléfono muestra el gato y el nombre, y la tableta el logotipo y el producto.
    conLogotipo: {
      true: { isotipo: "tablet:hidden", nombre: "tablet:hidden" },
      false: {},
    },
    // Con la barra de abajo, la página deja su alto al final para que la barra no tape lo último.
    conBarra: {
      true: { raiz: "max-desktop:pb-tabbar" },
      false: {},
    },
    // Mientras falta lo que lo empuja, el pie guarda su alto y no se muestra: sale una vez, donde queda.
    pieEnCamino: {
      true: { pie: "invisible" },
      false: {},
    },
  },
  defaultVariants: {
    conLogotipo: false,
    conBarra: false,
    pieEnCamino: false,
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
    ojoLuz: "[stop-color:var(--illustration-cat-eye-glow)]",
    ojo: "[stop-color:var(--illustration-cat-eye)]",
    mirada: "motion-safe:transition-[translate] motion-safe:duration-(--scene-reply-look) ease-ui",
    punto: "fill-(--illustration-cat-spark)",
    parpado: [
      "[transform-box:fill-box] origin-top scale-y-0",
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
  // Una palabra más larga que su caja, como un apellido con la letra grande, se parte antes que salirse (EX-18).
  base: "font-sans font-medium tracking-title text-foreground text-balance wrap-break-word",
  variants: {
    // «tarjeta»: el nombre de una tarjeta, más chico que el de una sección de la página (R59).
    // Una sección, en el teléfono, es más chica que el título de la página, que ahí mide lo de «h2» (R59).
    nivel: {
      1: "text-h1",
      2: "text-card-title-wide tablet:text-h2",
      3: "text-lead",
      tarjeta: "text-card-title-wide",
    },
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

/**
 * El rótulo (EX-17): un nombre chico en la letra de máquina, en mayúsculas y con las letras separadas, sobre
 * un título o como nombre de un bloque, como en coddvisor.com (17-dic-2026). Va apagado: nombra, no llama.
 */
export const rotulo = tv({
  base: "m-0 font-mono font-bold text-eyebrow uppercase text-muted-foreground wrap-anywhere",
});

/**
 * Una cifra grande con su unidad (EX-08, R12 T40): lo que paga un aviso, arriba y lo primero que se lee, en
 * la letra del texto y en negrita, como los importes de coddvisor.com (17-dic-2026); la letra de máquina
 * queda para los rótulos. La unidad («al mes») va al lado, en el texto apagado.
 */
export const cifra = tv({
  slots: {
    // El tamaño va también en la caja: la cifra se lee grande entera, no solo su número.
    raiz: "m-0 flex flex-wrap items-baseline gap-x-2 min-w-0",
    numero: "font-sans font-bold tabular-nums text-foreground wrap-anywhere",
    // La moneda y los decimales, si la cifra llega en partes: los enteros mandan.
    chico: "text-small font-medium text-subtle-foreground",
    unidad: "font-sans text-muted-foreground",
  },
  variants: {
    // La chica, en una fila; la mediana, en una tarjeta; la grande, la única de su página.
    tamano: {
      chica: { raiz: "text-card-title-wide", unidad: "text-small" },
      mediana: { raiz: "text-h2", unidad: "text-small" },
      grande: { raiz: "text-figure", unidad: "text-body" },
    },
  },
  defaultVariants: { tamano: "grande" },
});

export const parrafo = tv({
  // Una palabra más larga que su caja (un distrito, un correo) se parte antes que salirse (EX-18).
  base: "font-sans leading-body text-pretty wrap-anywhere",
  variants: {
    tono: {
      normal: "text-body text-foreground",
      suave: "text-small text-muted-foreground",
      // La frase que explica el título, debajo de él: del tamaño del texto, más apagada que lo que se lee después.
      bajada: "text-body text-muted-foreground",
      // El rótulo de algo que no es un campo ni una sección: pesa como el nombre de un campo, que tiene al lado.
      rotulo: "text-body font-medium text-foreground",
      // Lo que se lee primero de una tarjeta sin ser su título, y su lugar mientras la persona no lo escribe
      // (la vista previa del registro, R36). Del mismo tamaño: al escribirlo, nada salta.
      destacado: "text-lead font-medium text-foreground",
      porEscribir: "text-lead font-medium text-muted-foreground",
    },
    // Con su ícono al lado, apagado: acompaña, no se toca. Mide lo que un renglón: queda a la altura del primero.
    conIcono: {
      true: "flex gap-2 [&>svg]:w-icon-md [&>svg]:h-lh [&>svg]:shrink-0 [&>svg]:text-muted-foreground",
    },
  },
  defaultVariants: { tono: "normal" },
});
export type PropsDeParrafo = VariantProps<typeof parrafo>;

/** Lo que hay que comprobar dentro de un párrafo, como el correo al que se mandó el código (RF-TAL-55). */
export const resaltado = tv({ base: "font-medium text-foreground" });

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
    // La ayuda con la cuenta de letras al otro extremo: «12 de 1000».
    // La ayuda cede y parte en renglones; con la letra muy grande, la cuenta baja al suyo (RF-TAL-19).
    conCuenta: "flex flex-wrap justify-between gap-x-4 gap-y-1",
    ayudaConCuenta: "flex-1 basis-32 text-small text-muted-foreground",
    cuenta: "ml-auto text-small text-muted-foreground tabular-nums text-right",
    error: "flex items-start gap-2 text-small text-error",
    // El control con su botón al lado, como el mensaje y «Enviar» en una conversación.
    // Lo que va delante de lo que se escribe y no se escribe: el +51 del celular. El campo se une a su caja.
    conPrefijo: "flex items-stretch [&>input]:min-w-0 [&>input]:flex-1 [&>input]:rounded-s-none",
    // La misma caja, sin nada delante.
    sinPrefijo: "flex items-stretch [&>input]:min-w-0 [&>input]:flex-1",
    prefijo: [
      "grid place-items-center shrink-0 px-3 rounded-s-control border border-e-0 border-border-control",
      "bg-muted text-body text-muted-foreground tabular-nums",
    ],
    conBoton: "flex items-end gap-2 [&>textarea]:min-w-0 [&>textarea]:flex-1 [&>button]:shrink-0",
  },
  variants: {
    // El ancho dice cuánto se escribe: el número del contribuyente (el RUC) no se estira.
    medida: { identificador: { control: "max-w-tax-id-field" } },
  },
});

/**
 * El código que llega por correo o por la app (CampoDeCodigo, RF-TAL-55): un solo campo de verdad,
 * transparente, encima de las casillas dibujadas. Así se pega entero, el celular lo sugiere y un lector de
 * pantalla encuentra un campo, no seis. Las casillas ceden todas igual: a 320 px caben con la letra grande.
 */
export const campoDeCodigo = tv({
  slots: {
    caja: "group/codigo relative flex gap-1",
    casilla: [
      "flex flex-1 min-w-0 h-16 items-center justify-center rounded-control border border-border-control bg-card",
      "font-mono text-h2 font-bold text-foreground",
    ],
    control: [
      "absolute inset-0 size-full cursor-text rounded-control bg-transparent text-body text-transparent caret-transparent",
      "selection:bg-transparent focus-visible:outline-none",
      // En alto contraste el navegador pinta el texto transparente, y el código se leería dos veces.
      "forced-colors:opacity-0",
    ],
  },
  variants: {
    // La que sigue por escribir: lleva el foco del campo, que no se dibuja aparte.
    aqui: {
      true: {
        casilla: [
          "group-focus-within/codigo:outline-solid group-focus-within/codigo:outline-(length:--focus-ring-width)",
          "group-focus-within/codigo:outline-ring group-focus-within/codigo:border-ring",
        ],
      },
    },
    // Donde empieza la segunda mitad: el código se lee en dos grupos.
    mitad: { true: { casilla: "ml-3" } },
    malo: { true: { casilla: "border-error" } },
  },
});

/** Una línea con una palabra en el medio, entre dos caminos: «o con su correo» (EX-10). */
export const separador = tv({
  slots: {
    raiz: "flex items-center gap-3 text-small text-muted-foreground",
    linea: "h-(--line-width) flex-1 bg-border",
  },
});

/**
 * La lista de un campo que sugiere (CampoConSugerencias): flota debajo, sobre lo que sigue, y la opción
 * activa se pinta. Cada opción mide lo que un control, para el dedo (EX-18).
 */
export const sugerencias = tv({
  slots: {
    caja: "relative",
    lista: [
      "absolute top-full z-20 mt-1 max-h-suggestions w-full overflow-auto",
      "rounded-control border border-border bg-popover text-popover-foreground shadow-menu",
    ],
    opcion: [
      "flex min-h-control cursor-pointer flex-col justify-center px-3 py-2 text-body text-foreground",
      "hover:bg-muted aria-selected:bg-muted aria-selected:font-medium",
    ],
    detalle: "text-small font-regular text-muted-foreground",
    // Lo que dio la búsqueda: con la lista a la vista solo se oye.
    seOye: "sr-only",
    seLee: "text-small text-muted-foreground",
  },
});

/** La caja de una tarjeta, sin cómo acomoda lo de adentro. */
const CAJA_DE_TARJETA = [
  "rounded-card border border-border bg-card p-6",
  // La luz de 1 px arriba: en oscuro separa la tarjeta del fondo. Va hacia
  // adentro: no es una sombra en reposo (EX-17).
  "shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]",
];

export const tarjeta = tv({
  base: ["flex flex-col gap-4", ...CAJA_DE_TARJETA],
});

/**
 * Lo que una tarjeta lleva además de su título (EX-08, R12 T39): un ícono a la izquierda, en su propia
 * columna, para los bloques de un aviso («Lo que hará», «Qué le piden»), o el número de su paso, en un
 * círculo antes del título, para un formulario por pasos. El ícono va apagado: acompaña, no llama.
 */
export const tarjetaConExtras = tv({
  slots: {
    raiz: CAJA_DE_TARJETA,
    icono: "",
    cuerpo: "flex flex-col gap-4 min-w-0",
    encabezado: "flex items-center gap-3",
    // El título con su ícono delante y, si lo hay, su estado al lado, como en la maqueta de Mi negocio (R46).
    cabeza: "flex flex-wrap items-center gap-2",
    // El ícono y el título no se separan: si no caben con su estado, baja el estado.
    tituloConIcono: "flex items-start gap-2 min-w-0",
    iconoDelTitulo:
      "inline-flex items-center shrink-0 h-lh text-lead text-foreground [&>svg]:size-icon-md",
    paso: [
      "grid place-items-center size-icon-xl shrink-0 rounded-full",
      "bg-foreground text-background text-small font-medium tabular-nums",
    ],
  },
  variants: {
    conIcono: {
      true: {
        raiz: "grid grid-cols-[var(--size-icon-md)_minmax(0,1fr)] gap-x-3",
        icono: "text-muted-foreground [&>svg]:size-icon-md",
      },
      false: { raiz: "flex flex-col gap-4" },
    },
  },
  defaultVariants: { conIcono: false },
});

/**
 * El texto de un documento legal (RF-TAL-34), que llega como HTML ya escapado: sus títulos, párrafos y listas
 * toman los tamaños de siempre. Una palabra larga se parte antes que salirse (EX-18).
 */
export const textoLegal = tv({
  base: [
    "flex flex-col gap-3 text-body leading-body text-foreground text-pretty wrap-anywhere",
    "[&_h2]:text-h2 [&_h2]:font-medium [&_h2]:tracking-title",
    "[&_h3]:text-lead [&_h3]:font-medium [&_h4]:font-medium [&_h5]:font-medium",
    "[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:ps-6 [&_ol]:ps-6",
  ],
});

/** Un bloque sin caja (EX-08, R36): una línea lo separa de lo que tiene encima, como los grupos de un formulario. */
export const apartado = tv({
  base: "flex flex-col gap-4",
  variants: { conLinea: { true: "border-t border-border pt-6", false: "" } },
  defaultVariants: { conLinea: true },
});

/**
 * La barra de la acción de una página larga (EX-08, EX-10, R12 T39): «Quiero postular» al pie, fija abajo
 * mientras se lee, sobre la barra de pestañas del teléfono. Lleva al lado una nota corta, que en el
 * teléfono se esconde para que el botón vaya a todo el ancho. Corre hasta los bordes de lo que la
 * contiene, para que lo que pasa debajo no se asome a los lados: la página o el panel del detalle.
 */
const BARRA_FIJA =
  "sticky bottom-0 max-desktop:bottom-tabbar z-1 min-h-actionbar py-3 border-t border-border";

export const barraDeAccion = tv({
  slots: {
    // Lo de quedar fija y su borde van en cada variante, no aquí: tailwind-variants/lite no resuelve dos
    // clases que se pisan, y la que no queda fija seguiría pegada.
    raiz: "flex flex-wrap items-center gap-x-3 gap-y-2",
    nota: "m-0 text-small text-muted-foreground text-pretty max-tablet:hidden",
    mensaje: "basis-full min-w-0",
    acciones: "flex flex-1 items-center gap-2 tablet:flex-none tablet:ms-auto",
  },
  variants: {
    dentro: {
      pagina: {
        raiz: [
          BARRA_FIJA,
          "bg-background -mx-4 px-4 tablet:-mx-6 tablet:px-6 wide:-mx-8 wide:px-8",
        ],
      },
      panel: { raiz: [BARRA_FIJA, "bg-card -mx-6 px-6"] },
      // Dentro de una tarjeta que ya va a la vista: no queda fija ni tapa lo que sigue.
      tarjeta: { raiz: "" },
      // Dentro del lado de DosColumnas: en la computadora va con él; en el teléfono, al final de la página y
      // fija abajo mientras se lee.
      lado: {
        raiz: [
          BARRA_FIJA,
          "bg-background max-desktop:order-last -mx-4 px-4 tablet:-mx-6 tablet:px-6 desktop:mx-0 desktop:px-0 desktop:border-t-0",
        ],
      },
      // Junto a otra columna (un formulario con su vista al lado) no corre hacia los lados: la pisaría.
      columna: { raiz: [BARRA_FIJA, "bg-background"] },
    },
  },
  defaultVariants: { dentro: "pagina" },
});
export type PropsDeBarraDeAccion = VariantProps<typeof barraDeAccion>;

export const listaDeDatos = tv({
  slots: {
    raiz: "flex flex-col",
    fila: "flex flex-col gap-1",
    termino: "text-small text-muted-foreground",
    // Un correo largo se parte donde haga falta, sin guion que parezca suyo. Lo escrito
    // en varias líneas (las tareas de un aviso) se muestra con ellas.
    valor: "text-body font-medium text-foreground wrap-anywhere whitespace-pre-line",
    // Un dato que falta: la raya, apagada (EX-19).
    falta: "text-body text-muted-foreground",
  },
  variants: {
    // Una ficha larga para leer de corrido (R45): una línea entre dato y dato.
    conLineas: {
      true: { raiz: "divide-y divide-border", fila: "py-3 first:pt-0 last:pb-0" },
      false: { raiz: "gap-3" },
    },
  },
  defaultVariants: { conLineas: false },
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

/**
 * Los botones de un bloque (EX-08): en el teléfono, uno debajo de otro y a todo el ancho; desde el corte
 * «tablet», cada uno mide lo suyo y van en una fila, desde donde empieza el texto. Dos como máximo.
 */
export const filaDeBotones = tv({
  variants: {
    juntos: {
      // Los de una tarjeta: a cualquier ancho, uno al lado del otro mientras quepan.
      true: "flex flex-wrap gap-2",
      false:
        "flex flex-col gap-2 tablet:flex-row tablet:flex-wrap tablet:items-center tablet:gap-4",
    },
  },
  defaultVariants: { juntos: false },
});

/**
 * Una cosa con su ícono en un cuadro (EX-08), como «Cómo entra» en la maqueta: a la izquierda el cuadro y,
 * al lado, su nombre con peso y sus datos debajo, apagados. El ícono acompaña: no se anuncia ni se toca.
 */
export const conIcono = tv({
  slots: {
    raiz: "flex items-start gap-3 min-w-0",
    icono: [
      "grid place-items-center size-control shrink-0 rounded-control bg-muted text-muted-foreground",
      "[&>svg]:size-icon-md",
    ],
    cuerpo: "flex flex-col gap-1 min-w-0 wrap-anywhere",
    titulo: "m-0 text-body font-medium text-foreground",
  },
});

/** Lo que se anuncia después de una acción (EX-18). Vacío sigue en la página, sin ocupar sitio. */
export const anuncio = tv({
  variants: { vacio: { true: "sr-only", false: "flex flex-col gap-4" } },
});

/**
 * Un enlace dentro de una frase: del tamaño de su frase y sin aire a los lados. Su alto para el dedo (EX-18) sale de
 * un relleno que no separa los renglones, porque el enlace es parte del texto.
 */
export const enlaceEnFrase = tv({
  base: ["py-4 rounded-control font-medium text-link underline underline-offset-4", FOCO],
});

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
    opciones: "",
    leyenda: "text-body font-medium text-foreground mb-2 p-0",
    fila: [
      "flex gap-3 min-h-control cursor-pointer",
      "has-focus-visible:outline-solid has-focus-visible:outline-(length:--focus-ring-width) has-focus-visible:outline-offset-(--focus-ring-offset) has-focus-visible:outline-ring",
      // Trabajando no se apaga: el cursor de espera, como el botón (EX-20).
      "has-aria-busy:cursor-progress",
    ],
    control:
      "shrink-0 size-check cursor-pointer aria-busy:cursor-progress focus-visible:outline-none",
    // Solo en la casilla suelta que trabaja: su reloj, al final de la fila.
    espera: "ms-auto size-icon-md shrink-0",
    texto: "min-w-0 text-body leading-body wrap-break-word",
    // Con el máximo ya elegido, las demás se apagan: se ven, y no se tocan hasta quitar una.
    apagada: "opacity-(--opacity-disabled) cursor-not-allowed [&>input]:cursor-not-allowed",
    // Cuántas lleva de cuántas puede.
    alcance: "text-small text-muted-foreground",
    // Cuántos hay de cada opción. Hereda el color: en la píldora elegida el fondo es la tinta.
    cuenta: "font-regular tabular-nums",
    ayuda: "text-small text-muted-foreground",
    error: "flex items-start gap-2 text-small text-error",
  },
  variants: {
    // Las fichas (R12): las mismas casillas, en fila y redondas, como los oficios de Mi perfil. Siguen
    // midiendo lo que un control (EX-18).
    // Lo que cada forma cambia va en ella y no en la base: con las dos clases juntas gana la que
    // Tailwind escribe después, y las fichas no se centraban ni medían lo que un control.
    forma: {
      filas: {
        cuenta: "ms-1",
        opciones: "flex flex-col gap-2",
        fila: "items-start py-3 px-3 rounded-control border border-border-control bg-card has-checked:border-foreground",
        control: "accent-foreground",
        texto: "text-foreground",
      },
      // Como en la maqueta de Talento (FA, 30-dic-2026): la elegida se pinta de celeste, con su texto y su
      // borde en azul. El borde se engrosa, para no depender solo del color, y la casilla sigue ahí sin
      // pintarse: se recorre con el teclado y el anillo lo lleva la ficha (EX-18).
      fichas: {
        cuenta: "ms-1",
        opciones: "flex flex-row flex-wrap gap-2",
        // Con la letra al doble, una palabra larga se parte dentro de la ficha (lo hace el texto) y no la saca de la tarjeta.
        fila: "relative items-center rounded-pill px-4 py-2 max-w-full border border-border-control bg-card text-foreground has-checked:border-link has-checked:inset-ring has-checked:inset-ring-link has-checked:bg-secondary has-checked:text-secondary-foreground forced-colors:has-checked:border-4",
        control: "absolute inset-0 size-full m-0 opacity-0",
        texto: "font-medium text-inherit",
      },
      // Muchas casillas para leer y marcar, sin caja y de dos en dos en la computadora (Lo que sabe hacer).
      columnas: {
        cuenta: "ms-1",
        opciones: "grid grid-cols-1 tablet:grid-cols-2 gap-x-4",
        fila: "items-start py-3 rounded-control",
        control: "accent-link",
        texto: "text-foreground",
      },
      // Las píldoras de una sola elección (R12): la elegida se rellena en tinta. El control sigue ahí,
      // sin pintarse: se recorre con el teclado y el anillo lo lleva la píldora (EX-18).
      pildoras: {
        cuenta: "ms-1",
        opciones: "flex flex-row flex-wrap gap-1",
        // Con los colores forzados el relleno se pierde: la elegida se marca con el borde grueso.
        fila: "relative items-center rounded-pill px-4 py-2 border border-border-control bg-card text-foreground has-checked:border-foreground has-checked:bg-foreground has-checked:text-background forced-colors:has-checked:border-4",
        control: "absolute inset-0 size-full m-0 opacity-0",
        texto: "text-small font-medium text-inherit",
      },
      // Las píldoras que filtran la lista de abajo (R43): más juntas y con la letra chica. Lo que filtran ya se
      // ve, así que su leyenda solo la oye quien no las ve. Cada una sigue midiendo lo que un control (EX-18).
      filtro: {
        leyenda: "sr-only",
        opciones: "flex flex-row flex-wrap gap-1",
        fila: "relative items-center rounded-pill px-4 py-2 border border-border-control bg-card text-foreground has-checked:border-foreground has-checked:bg-foreground has-checked:text-background forced-colors:has-checked:border-4",
        control: "absolute inset-0 size-full m-0 opacity-0",
        texto: "text-small leading-small font-medium text-inherit",
        cuenta: "text-label",
      },
    },
  },
  defaultVariants: { forma: "filas" },
});
export type PropsDeGrupo = VariantProps<typeof grupo>;

/** La situación de algo en una pastilla: con ícono y texto, nunca solo con el color (EX-18). */
export const pastilla = tv({
  base: [
    "inline-flex items-center gap-2 self-start",
    "text-small leading-small font-medium [&>svg]:size-icon-sm [&>svg]:shrink-0",
  ],
  variants: {
    tono: { espera: "", correcto: "", aviso: "", cerrado: "" },
    forma: { pastilla: "rounded-pill px-3 py-1", texto: "" },
  },
  compoundVariants: [
    { forma: "pastilla", tono: "espera", class: "bg-muted text-foreground" },
    { forma: "pastilla", tono: "correcto", class: "bg-success-surface text-success" },
    { forma: "pastilla", tono: "aviso", class: "bg-warning-surface text-warning" },
    { forma: "pastilla", tono: "cerrado", class: "bg-muted text-muted-foreground" },
    { forma: "texto", tono: "espera", class: "text-foreground" },
    { forma: "texto", tono: "correcto", class: "text-success" },
    { forma: "texto", tono: "aviso", class: "text-warning" },
    { forma: "texto", tono: "cerrado", class: "text-muted-foreground" },
  ],
  defaultVariants: { tono: "espera", forma: "pastilla" },
});
export type PropsDePastilla = VariantProps<typeof pastilla>;

/**
 * Una tarjeta con sus cifras (EX-08, EX-21): el título, que es el enlace de la tarjeta entera; sus datos en
 * una línea apagada; cada opción con su cifra grande y su unidad al lado, las primeras y cuántas más hay; y
 * al pie, lo que la acompaña y lo que se hace al tocarla. Toda la tarjeta se toca: el enlace del título la cubre con
 * su ::after, y el anillo del foco rodea la tarjeta. La elegida (la que se ve al lado de una lista) lleva el
 * borde del enlace, hacia adentro: no es una sombra en reposo (EX-17).
 */
export const tarjetaDeCifra = tv({
  slots: {
    raiz: [
      "relative flex flex-col gap-1 min-w-0 rounded-card border border-border bg-card p-4 tablet:px-6",
      "shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]",
      "transition-[border-color] duration-(--duration-hover-out) ease-ui",
      "hover:border-border-strong hover:duration-(--duration-hover-in)",
      "has-[a:focus-visible]:outline-solid has-[a:focus-visible]:outline-(length:--focus-ring-width) has-[a:focus-visible]:outline-offset-(--focus-ring-offset) has-[a:focus-visible]:outline-ring",
    ],
    titulo: "m-0 min-w-0 text-card-title-wide font-medium text-foreground wrap-anywhere",
    enlace: [
      "flex items-center min-h-control text-foreground no-underline hover:underline underline-offset-4",
      "after:absolute after:inset-0 after:rounded-card focus-visible:outline-none",
    ],
    datos: "flex flex-wrap gap-x-3 gap-y-1 m-0 text-small text-muted-foreground wrap-anywhere",
    resto: "m-0 pt-2 border-t border-border text-small font-medium text-foreground",
    // Al pie, aunque la tarjeta de al lado sea más alta.
    pie: "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mt-auto pt-3 border-t border-border text-small text-muted-foreground",
    accion:
      "inline-flex items-center gap-1 ms-auto text-body font-medium text-link [&>svg]:size-icon-sm",
  },
  variants: {
    // Una muestra no se toca: no responde al puntero.
    muestra: { true: { raiz: "hover:border-border" }, false: {} },
    elegida: {
      true: { raiz: "border-link shadow-[inset_0_0_0_var(--line-width)_var(--link)]" },
      false: {},
    },
  },
  defaultVariants: { elegida: false, muestra: false },
});
export type PropsDeTarjetaDeCifra = VariantProps<typeof tarjetaDeCifra>;

/**
 * Una lista y, a su lado, lo que se eligió de ella (EX-08), desde la computadora: la lista en su ancho con
 * nombre (master, más angosta antes de 1200 px) y el detalle en el resto, en una tarjeta que queda a la
 * vista al bajar por la lista y se lee por su cuenta. Nada va elegido de entrada: el lado del detalle dice
 * qué hacer. En el teléfono no hay lado: va la lista o, si hay algo elegido, solo el detalle.
 */
// Las dos columnas y la caja del lado. Van aparte porque aquí no se mezclan clases que se pisan: sin nada
// elegido, la lista ancha no las lleva.
const AL_LADO = {
  raiz: [
    "desktop:grid-cols-[minmax(0,var(--size-master-narrow))_minmax(0,1fr)]",
    "wide:grid-cols-[minmax(0,var(--size-master))_minmax(0,1fr)]",
  ],
  detalle: [
    "desktop:sticky desktop:top-0 desktop:max-h-dvh desktop:overflow-y-auto",
    "desktop:rounded-card desktop:border desktop:border-border desktop:bg-card desktop:px-6 desktop:pt-6",
  ],
};

export const listaYDetalle = tv({
  slots: {
    raiz: "grid grid-cols-1 items-start gap-4 desktop:gap-6",
    lista: "flex flex-col gap-3 min-w-0",
    elementos: "flex flex-col gap-3 m-0 p-0 list-none",
    detalle: "min-w-0 flex flex-col",
  },
  variants: {
    elegido: {
      true: { lista: "max-desktop:hidden" },
      false: { detalle: "max-desktop:hidden" },
    },
    // Sin nada elegido, la lista toma todo el ancho (una tabla) y el lado solo dice qué hacer, debajo.
    anchaSinElegir: { true: {}, false: {} },
    // El detalle hecho de varias piezas, sin barra al pie: van separadas y con aire abajo.
    enPiezas: { true: { detalle: "gap-4 desktop:pb-6" } },
  },
  compoundVariants: [
    { anchaSinElegir: false, class: AL_LADO },
    { anchaSinElegir: true, elegido: true, class: AL_LADO },
    { anchaSinElegir: false, elegido: false, class: { detalle: "desktop:pb-6" } },
  ],
  defaultVariants: { elegido: false, anchaSinElegir: false },
});

/**
 * Lo que pasó, en orden. Tiene tres formas:
 * - `lista`: cada paso con su fecha, sobre una línea fina.
 * - `camino`: cada paso con su punto y su estado (hecho, el de ahora o lo que
 *   falta), unidos por un riel. Lo hecho va en tinta y con su marca; el de
 *   ahora, con el anillo del color de los enlaces y un punto dentro; lo que
 *   falta, con el anillo de los controles, que se ve sobre la tarjeta.
 * - `compacta`: solo los puntos, en fila, para una fila de una lista.
 * El estado nunca se dice solo con el color (EX-18): lo hecho lleva su marca,
 * y el componente lo dice con palabras a quien no ve.
 */
export const lineaDeTiempo = tv({
  slots: {
    raiz: "m-0 p-0 list-none",
    paso: "flex",
    riel: "flex shrink-0 items-center",
    punto:
      "grid shrink-0 place-items-center rounded-pill border-(length:--line-selected) text-background",
    // El punto de dentro: la forma que distingue al paso de ahora del que falta (EX-18).
    marca: "rounded-pill bg-link",
    tramo: "",
    cuerpo: "flex flex-col gap-1 min-w-0",
    titulo: "text-body font-medium text-foreground",
    detalle: "text-small text-muted-foreground",
    dicho: "sr-only",
  },
  variants: {
    forma: {
      lista: {
        raiz: "flex flex-col gap-4",
        paso: "flex-col gap-1 border-l-(length:--line-selected) border-border-strong pl-4",
      },
      camino: {
        raiz: "flex flex-col",
        paso: "gap-3",
        riel: "flex-col",
        punto: "size-icon-lg [&>svg]:size-icon-sm",
        marca: "size-2",
        tramo: "w-(--line-selected) flex-1",
      },
      compacta: {
        raiz: "inline-flex items-center",
        paso: "items-center",
        punto: "size-3",
        marca: "size-1",
        tramo: "h-(--line-selected) w-6",
      },
    },
    // Cada estado trae su color entero: ninguna clase pisa a otra.
    estado: {
      hecho: { punto: "border-foreground bg-foreground", tramo: "bg-foreground" },
      actual: { punto: "border-link bg-card", tramo: "bg-border" },
      pendiente: { punto: "border-border-control bg-card", tramo: "bg-border" },
    },
    ultimo: { true: {}, false: {} },
  },
  compoundVariants: [
    // El riel baja hasta el paso siguiente: el aire va dentro del cuerpo, no entre los pasos.
    { forma: "camino", ultimo: false, class: { cuerpo: "pb-4" } },
  ],
  defaultVariants: { forma: "lista", ultimo: false },
});
export type EstadoDelPaso = NonNullable<VariantProps<typeof lineaDeTiempo>["estado"]>;

/**
 * La caja de un diálogo: flota sobre la página, con borde y sin sombra, y la
 * página de atrás queda oscurecida.
 *
 * Las medidas salen de variables que existen en la página: max-w-column lee
 * --size-column e inset-x-gutter lee --space-gutter (los --spacing-*
 * del tema son solo referencias de Tailwind, no van a la hoja). Al angostarse
 * la pantalla, queda entre los márgenes de --space-gutter. El velo es la
 * tinta en claro y el fondo en oscuro, los dos más oscuros que la página, con
 * la opacidad del token: un número, por eso va en opacity y no en color-mix.
 */
const CAJA_DEL_DIALOGO = [
  // Entre los dos márgenes de la página, centrada y con el ancho de la columna como tope.
  "inset-x-gutter m-auto w-auto max-w-column rounded-panel border border-border bg-card text-foreground",
  "backdrop:bg-foreground dark:backdrop:bg-background backdrop:opacity-(--opacity-disabled)",
];

/** Una pregunta antes de lo que no se deshace (EX-11). */
export const confirmacion = tv({
  slots: {
    raiz: [...CAJA_DEL_DIALOGO, "p-6"],
    cuerpo: "flex flex-col gap-4",
    acciones: "flex flex-col gap-2",
  },
});

/**
 * El diálogo con algo que llenar (R12): la misma caja que la confirmación, con el título y «Volver» arriba.
 * Si no cabe, se corre entero y el pie, con el botón que envía, queda a la vista (EX-18).
 */
export const dialogo = tv({
  slots: {
    // Lo que recibe el foco no queda detrás del pie: el aire de abajo mide más que él.
    raiz: [...CAJA_DEL_DIALOGO, "p-0 scroll-pb-24 scroll-pt-16"],
    cabecera: "flex items-baseline justify-between gap-4 px-6 pt-6",
    // Un nombre largo se parte aquí: no empuja «Volver» fuera de la vista.
    titular: "min-w-0 wrap-anywhere",
    cuerpo: "flex flex-col gap-4 px-6 py-4",
    pie: "sticky bottom-0 border-t border-border bg-card px-6 py-4",
  },
});

/**
 * Lo que una pantalla deja dicho siempre a la vista, como un recordatorio de
 * cuidado: con ícono y texto, sobre la superficie apagada. No es un error ni
 * se anuncia al aparecer (EX-04 y EX-18).
 */
export const avisoFijo = tv({
  slots: {
    raiz: "flex items-start gap-3 rounded-panel text-foreground p-4",
    icono: "size-icon-md shrink-0",
    cuerpo: "flex flex-col gap-2 min-w-0 text-small leading-small wrap-break-word",
  },
  variants: {
    // Cada tono lleva su ícono, en el componente: nunca se lee solo por el color (EX-18).
    tono: {
      cuidado: { raiz: "bg-muted" },
      aviso: { raiz: "bg-warning-surface", icono: "text-warning" },
      correcto: { raiz: "bg-success-surface", icono: "text-success" },
    },
  },
  defaultVariants: { tono: "cuidado" },
});
export type PropsDeAvisoFijo = VariantProps<typeof avisoFijo>;

/** Lo que solo va en el teléfono (R12, T89): en la computadora está en el lado. */
export const soloEnElTelefono = tv({ base: "desktop:hidden" });

/**
 * Dos columnas (R12): lo principal y, a su lado, lo que acompaña, como «Así le ven los negocios» o la cita
 * de una postulación. En el teléfono, una sola columna, con el lado después; desde el corte de la
 * computadora, el lado mide lo de la maqueta y se queda a la vista al bajar.
 */
export const dosColumnas = tv({
  slots: {
    raiz: ["grid grid-cols-1 items-start tablet:gap-6"],
    arriba: "flex flex-col tablet:gap-6 min-w-0",
    principal: "flex flex-col tablet:gap-6 min-w-0",
    lado: "flex flex-col min-w-0 desktop:sticky desktop:top-4",
  },
  variants: {
    // Lo que separa a los bloques en el teléfono; desde la tableta, igual en los dos. El grande es para un
    // formulario: lo que sigue a un campo se separa de él como otro campo, y no se lee como parte suya.
    espacio: {
      medio: { raiz: "gap-4", arriba: "gap-4", principal: "gap-4" },
      grande: { raiz: "gap-6", arriba: "gap-6", principal: "gap-6" },
    },
    // Con algo arriba: en el teléfono va primero, después el lado y después lo demás; en la computadora,
    // arriba y lo demás van en la primera columna, y el lado ocupa las dos filas de la segunda.
    conArriba: {
      true: {
        raiz: "desktop:grid-rows-[auto_1fr]",
        arriba: "desktop:col-start-1 desktop:row-start-1",
        principal: "desktop:col-start-1 desktop:row-start-2",
        lado: "desktop:col-start-2 desktop:row-start-1 desktop:row-span-2",
      },
      false: {},
    },
    // El lado solo acompaña en la computadora: en el teléfono se guarda para cuando toca.
    ladoSoloEnComputadora: { true: { lado: "max-desktop:hidden" }, false: {} },
    // El lado con una ficha y una tabla corta (R46) pide más ancho.
    ladoAncho: {
      true: {
        raiz: [
          "desktop:grid-cols-[minmax(0,1fr)_var(--size-aside)]",
          "wide:grid-cols-[minmax(0,1fr)_var(--size-aside-wide)]",
        ],
        lado: "gap-6",
      },
      false: {
        raiz: [
          "desktop:grid-cols-[minmax(0,1fr)_var(--size-aside-narrow)]",
          "wide:grid-cols-[minmax(0,1fr)_var(--size-aside)]",
        ],
        lado: "gap-4",
      },
    },
    // El lado trae la barra de la acción: en el teléfono no hace caja, y la barra se queda abajo de la página.
    conBarra: { true: { lado: "max-desktop:contents" }, false: {} },
  },
  defaultVariants: {
    espacio: "medio",
    conArriba: false,
    ladoSoloEnComputadora: false,
    ladoAncho: false,
    conBarra: false,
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
    // Las frases listas (R12): píldoras que escriben en el campo, del alto de un control (EX-18).
    frases: "flex flex-row flex-wrap gap-2",
    frase: [
      "inline-flex items-center min-h-control px-4 py-2 rounded-pill border border-border-control",
      "bg-card text-small font-medium text-foreground text-start cursor-pointer",
      "disabled:opacity-(--opacity-disabled) disabled:cursor-not-allowed",
      FOCO,
    ],
  },
  variants: {
    propio: {
      // El propio, a la derecha y en el papel secundario, como en la maqueta (R12, T74); el de la otra
      // parte, a la izquierda y en el apagado. Cada relleno con su pareja de texto (foreground).
      true: { mensaje: "self-end items-end ms-12", burbuja: "bg-secondary" },
      false: { mensaje: "self-start items-start me-12", burbuja: "bg-muted" },
    },
  },
  defaultVariants: { propio: false },
});

/** El cuadro del ícono de un acceso o de una tarea: del mismo tamaño, y su tono dice si apura. */
const CUADRO_DEL_ICONO =
  "grid place-items-center size-control-md shrink-0 self-start rounded-control [&>svg]:size-icon-md";

/**
 * Una lista de filas (EX-08): una cosa por fila, con su nombre, sus datos en
 * el texto apagado, su situación y, si tiene, lo que se hace con ella. En el
 * teléfono, una columna; en la web ancha, la acción va a la derecha. Las filas
 * se separan con una línea fina, dentro del papel de la tarjeta.
 */
export const listaDeFilas = tv({
  slots: {
    raiz: "flex flex-col m-0 p-0 list-none",
    fila: [
      // La fila con enlace se toca entera y lleva el foco de su enlace.
      "relative flex border-border",
      "has-[a:focus-visible]:outline-solid has-[a:focus-visible]:outline-(length:--focus-ring-width) has-[a:focus-visible]:outline-offset-(--focus-ring-offset) has-[a:focus-visible]:outline-ring",
    ],
    icono: "contents [&>svg]:shrink-0 [&>svg]:size-icon-md",
    flecha: "shrink-0 size-icon-md text-muted-foreground",
    cuerpo: "flex flex-col gap-1 min-w-0",
    titulo: "text-body font-medium text-foreground wrap-anywhere",
    // El enlace cubre la fila: lo que está encima de él (la acción) se sigue tocando aparte. Él mismo mide
    // lo que un control (EX-18), aunque el título sea corto.
    enlace: [
      "flex min-h-control items-center text-foreground no-underline",
      "after:absolute after:inset-0 focus-visible:outline-none",
    ],
    detalle: "text-small leading-small wrap-anywhere",
    pie: "flex flex-col gap-2 [&_a]:relative [&_button]:relative",
    // La situación: la pastilla y lo que la acompaña, uno debajo del otro; en la web ancha, a la derecha.
    estado: "flex flex-col items-start gap-2",
    nota: "text-small leading-small text-muted-foreground wrap-anywhere desktop:basis-full",
    // Cuándo pasó, en una fila de noticias.
    cuando: "shrink-0 text-small leading-small text-muted-foreground",
  },
  variants: {
    forma: {
      // Lo que pasó y lo que falta hacer, como en una campana (RF-TAL-63): el título, una frase y, a la derecha,
      // cuándo pasó o la flecha de lo que se hace. En el teléfono, cuándo baja y la flecha se queda al lado. El
      // enlace mide lo que un control, pero no separa el título de su frase.
      noticias: {
        // Más oscura que cuándo pasó: la frase es lo que se lee.
        detalle: "text-subtle-foreground",
        raiz: [
          "rounded-card border border-border bg-card",
          "shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]",
        ],
        cuerpo: "flex-1",
        enlace: "-my-3",
        fila: [
          "items-center justify-between gap-x-4 gap-y-1 px-4 tablet:px-6 py-4 border-b last:border-b-0",
          "max-tablet:has-[time]:flex-col max-tablet:has-[time]:items-start",
          "transition-[background-color] duration-(--duration-hover-out) ease-ui",
          "has-[a:hover]:bg-muted has-[a:hover]:duration-(--duration-hover-in)",
          "first:rounded-t-card last:rounded-b-card",
        ],
      },
      // Una tarjeta con una fila por cosa: se resalta al pasar.
      caja: {
        detalle: "text-muted-foreground",
        raiz: [
          "rounded-card border border-border bg-card",
          "shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]",
        ],
        pie: "desktop:flex-row desktop:items-center desktop:shrink-0",
        estado: "desktop:items-end",
        fila: [
          "flex-col gap-3 px-4 py-4 border-b last:border-b-0",
          "desktop:flex-row desktop:flex-wrap desktop:items-center desktop:justify-between",
          "transition-[background-color] duration-(--duration-hover-out) ease-ui",
          "has-[a:hover]:bg-muted has-[a:hover]:duration-(--duration-hover-in)",
          "first:rounded-t-card last:rounded-b-card",
          // La elegida no se dice solo con color (EX-18): lleva además un filete grueso a la izquierda.
          "has-[a[aria-current=true]]:bg-muted has-[a[aria-current=true]]:shadow-[inset_var(--focus-ring-width)_0_0_var(--foreground)]",
          // Con los colores forzados el fondo y el filete se pierden: la marca un borde grueso, y el relleno
          // se angosta lo mismo para que el texto no se corra.
          "forced-colors:has-[a[aria-current=true]]:border-l-4 forced-colors:has-[a[aria-current=true]]:pl-3",
        ],
      },
      // Una tarjeta por fila, con todo en una columna a cualquier ancho: las de un Tablero (R41).
      tarjetas: {
        detalle: "text-muted-foreground",
        raiz: "gap-2",
        titulo: "flex items-center gap-2 [&>a]:min-w-0",
        enlace: "text-link underline underline-offset-4",
        fila: [
          "flex-col gap-2 p-3 rounded-card border bg-card",
          // Al pasar se marca el borde: el fondo gris es el de su columna, y la tarjeta se borraba.
          "transition-[border-color] duration-(--duration-hover-out) ease-ui",
          "has-[a:hover]:border-border-control has-[a:hover]:duration-(--duration-hover-in)",
          "has-[a[aria-current=true]]:border-foreground forced-colors:has-[a[aria-current=true]]:border-l-4",
        ],
      },
      // Los accesos a otras pantallas (R36): van dentro de una tarjeta, de borde a borde y separados por
      // una línea, también de lo que tienen encima. El ícono, el nombre y la flecha dicen que se tocan
      // (EX-18); al pasar, el nombre se subraya, como en las tarjetas que se tocan enteras.
      accesos: {
        detalle: "text-muted-foreground",
        fila: "items-center gap-3 py-1 border-t",
        cuerpo: "flex-1",
        enlace: "hover:underline underline-offset-4",
        pie: "desktop:flex-row desktop:items-center desktop:shrink-0",
        estado: "desktop:items-end",
      },
    },
  },
  defaultVariants: { forma: "caja" },
});

/**
 * Lo que falta hacer (R51, EX-15): el ícono en su cuadro, qué pasa y su botón. La fila no se toca entera: la decisión
 * es el botón, y ahí va el foco. En el teléfono baja, con todo el ancho para el texto. Va aparte de `listaDeFilas`
 * para que la baje solo la pantalla que la usa (RF-TAL-27).
 */
export const listaDeTareas = tv({
  slots: {
    raiz: [
      "flex flex-col m-0 p-0 list-none rounded-card border border-border bg-card",
      "shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]",
    ],
    fila: "flex gap-3 px-4 py-4 border-border border-b last:border-b-0 flex-wrap tablet:flex-nowrap tablet:items-center desktop:px-6",
    icono: CUADRO_DEL_ICONO,
    cuerpo: "flex flex-col gap-1 min-w-0 flex-1 basis-0",
    titulo: "text-body font-medium text-foreground wrap-anywhere",
    detalle: "text-small leading-small text-muted-foreground wrap-anywhere",
    pie: "flex flex-col gap-2 basis-full tablet:basis-auto tablet:shrink-0",
  },
  variants: {
    // El ícono de la que apura va en el color de aviso; lo que apura lo dice también el texto (EX-18).
    apura: {
      true: { icono: "bg-warning-surface text-warning" },
      false: { icono: "bg-muted text-foreground" },
    },
  },
  defaultVariants: { apura: false },
});

/**
 * Las que caben en cada renglón, todas del mismo ancho: el mínimo va en rem y crece con la letra de la persona, así
 * que con la letra grande van de a una y ninguna palabra se parte (EX-18). La última de un renglón lo llena.
 */
const LAS_QUE_CABEN = "flex flex-wrap [&>*]:grow [&>*]:basis-32";

/**
 * Lo que más se hace, arriba de un inicio (EX-07, R51): dos o tres accesos grandes, cada uno con su ícono, su
 * nombre y una línea que dice cómo va. Uno solo va en ámbar (EX-10), con el mismo filete y el mismo hundido del
 * botón principal. Se reparten la fila; en el teléfono van de a dos y, si sobra uno, el primero ocupa su renglón.
 */
export const accesos = tv({
  slots: {
    raiz: [
      LAS_QUE_CABEN,
      "gap-3 m-0 p-0 list-none",
      "[&>:first-child:nth-last-child(odd)]:basis-full tablet:[&>:first-child:nth-last-child(odd)]:basis-32",
    ],
    elemento: "grid min-w-0",
    enlace: [
      "flex flex-col gap-3 min-w-0 rounded-card border p-3 no-underline tablet:flex-row tablet:items-center tablet:p-4",
      "transition-[translate,scale,background-color,border-color,box-shadow] duration-(--duration-press) ease-ui",
      FOCO,
    ],
    icono: [CUADRO_DEL_ICONO, "tablet:self-center"],
    cuerpo: "flex flex-col min-w-0",
    titulo: "text-body leading-body font-medium wrap-anywhere",
    detalle: "text-small leading-small wrap-anywhere",
  },
  variants: {
    principal: {
      true: {
        enlace: [
          "border-transparent bg-primary text-primary-foreground",
          "hover:bg-primary-pressed hover:duration-(--duration-hover-in)",
          "shadow-[inset_0_calc(var(--line-primary-edge)*-1)_0_var(--primary-edge)]",
          "motion-safe:active:translate-y-(--line-primary-edge) active:shadow-none",
          "motion-reduce:active:bg-primary-pressed",
        ],
        icono: "border border-primary-foreground",
      },
      false: {
        enlace: [
          "border-border bg-card text-foreground hover:border-border-strong hover:duration-(--duration-hover-in)",
          "active:bg-muted motion-safe:active:scale-(--motion-press-scale)",
          "shadow-[inset_0_var(--line-width)_0_var(--card-highlight)]",
        ],
        icono: "bg-muted text-foreground",
        detalle: "text-muted-foreground",
      },
    },
  },
  defaultVariants: { principal: false },
});

/**
 * Las cifras de arriba, de una a cuatro, en una sola caja partida por líneas (EX-07, EX-30): cada una con su
 * rótulo, su número y, si hace falta, una nota. Se reparten el ancho; en el teléfono van de a dos y, si sobra
 * una, la última ocupa su renglón. Sin ícono: su rótulo dice qué es.
 */
export const bandaDeCifras = tv({
  slots: {
    raiz: [
      LAS_QUE_CABEN,
      "m-0 p-0 list-none overflow-hidden rounded-card border border-border bg-border gap-px",
    ],
    // Con los colores forzados se pierde el fondo que hace de línea: cada cifra lleva su contorno (EX-18).
    cifra: "flex flex-col gap-1 min-w-0 bg-card px-4 py-4 desktop:px-6 forced-colors:outline",
    rotulo: "text-small leading-small text-muted-foreground wrap-anywhere",
    numero: "text-h2 font-bold tabular-nums text-foreground wrap-anywhere",
    // El enlace suelto trae su relleno: se corre para que su texto empiece donde el número.
    nota: "text-small leading-small text-muted-foreground wrap-anywhere [&>a]:-ms-1",
  },
});

/**
 * Cuánto se avanzó hacia un tope (EX-21): el texto lo dice primero, con sus cifras, y la barra lo
 * muestra después. La barra no se lee: repetiría el texto. Va en tinta sobre el gris, sin el ámbar.
 */
export const barraDeAvance = tv({
  slots: {
    raiz: "flex flex-col gap-2",
    texto: "m-0 text-body text-foreground",
    pista: "block h-2 w-full overflow-hidden rounded-pill bg-muted",
    relleno: "block h-full rounded-pill bg-foreground",
  },
});

/**
 * Las pestañas de una lista partida en grupos (R41): el nombre de cada uno y cuántos tiene. Si no caben, se
 * desliza su fila y no la página. La elegida lleva además su línea, no solo otro color (EX-18).
 */
export const pestanas = tv({
  slots: {
    raiz: "flex flex-col gap-4 min-w-0",
    lista: "relative flex gap-1 border-b border-border overflow-x-auto [scrollbar-width:none]",
    pestana: [
      "inline-flex shrink-0 items-center gap-2 min-h-control px-3 bg-transparent cursor-pointer",
      "font-sans text-body font-medium whitespace-nowrap text-muted-foreground",
      "transition-[color] duration-(--duration-hover-out) ease-ui hover:text-foreground hover:duration-(--duration-hover-in)",
      "aria-selected:text-foreground aria-selected:shadow-[inset_0_calc(var(--line-selected)*-1)_0_var(--foreground)]",
      "forced-colors:aria-selected:border-b-4",
      "focus-visible:outline-solid focus-visible:outline-(length:--focus-ring-width) focus-visible:-outline-offset-(--focus-ring-width) focus-visible:outline-ring",
    ],
    cuenta:
      "inline-flex items-center justify-center min-w-6 px-2 rounded-pill bg-muted text-label text-foreground tabular-nums",
    panel: ["min-w-0", FOCO],
  },
});

/**
 * Un tablero (R41): una columna por grupo, de igual ancho, cada una con su nombre y cuántos tiene. Si no
 * caben, se desliza el tablero y no la página.
 */
export const tablero = tv({
  slots: {
    raiz: [
      "grid grid-flow-col auto-cols-[minmax(var(--size-board-column),1fr)] items-start gap-3",
      "overflow-x-auto",
      FOCO,
    ],
    // Arriba lleva su color, y un punto junto al nombre: ayudan a encontrarla, pero quien la dice es su nombre (EX-18).
    columna: "flex flex-col gap-2 min-w-0 p-2 rounded-card bg-muted border-t-4",
    cabecera:
      "flex items-baseline justify-between gap-2 m-0 px-1 py-1 text-body font-medium text-foreground",
    nombre: "flex items-center gap-2 min-w-0 wrap-anywhere [&>svg]:shrink-0 [&>svg]:size-icon-sm",
    punto: "shrink-0 size-2 rounded-pill",
    cuenta: "tabular-nums",
  },
  variants: {
    tono: {
      celeste: { columna: "border-t-chart", punto: "bg-chart" },
      ambar: { columna: "border-t-brand-stripe-6", punto: "bg-brand-stripe-6" },
      azul: { columna: "border-t-link", punto: "bg-link" },
      verde: { columna: "border-t-success", punto: "bg-success" },
      gris: { columna: "border-t-muted-foreground", punto: "bg-muted-foreground" },
    },
  },
  defaultVariants: { tono: "gris" },
});
export type TonoDeColumna = NonNullable<VariantProps<typeof tablero>["tono"]>;

/** Lo que se hace por pasos (R12, T88): un tramo por paso, los hechos en tinta, y en cuál va, en texto. */
export const barraDePasos = tv({
  slots: {
    raiz: "flex flex-col gap-2",
    tramos: "flex gap-2",
    tramo: "block h-2 flex-1 rounded-pill",
    texto: "m-0 text-small text-muted-foreground",
  },
  variants: {
    hecho: {
      // Con los colores forzados el relleno se pierde: el hecho se marca con su borde.
      true: { tramo: "bg-foreground forced-colors:border-4" },
      false: { tramo: "bg-border-strong forced-colors:border" },
    },
  },
  defaultVariants: { hecho: false },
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
      "border-l border-border bg-card text-foreground open:flex flex-col",
      "transition-[opacity,translate] duration-(--duration-panel-open) ease-ui",
      "starting:open:opacity-0 motion-safe:starting:open:-translate-y-(--motion-panel-drop)",
      "backdrop:bg-foreground dark:backdrop:bg-background backdrop:opacity-(--opacity-disabled)",
    ],
    cabecera: "flex shrink-0 items-start justify-between gap-4 border-b border-border px-4 py-4",
    cuerpo: "flex flex-1 flex-col gap-6 px-4 py-6 overflow-y-auto",
    // El pie, a la vista mientras lo de arriba se corre: la acción (R12).
    pie: "sticky bottom-0 flex flex-col gap-3 border-t border-border bg-card px-4 py-3",
  },
  variants: {
    // Con pie, el cuerpo no baja de la mitad del alto: en una pantalla muy baja, entre el título y el pie
    // se quedaba sin nada, y ahí se corre además el panel entero (EX-18).
    conPie: {
      false: { cuerpo: "min-h-0" },
      true: { raiz: "overflow-y-auto", cuerpo: "min-h-1/2 shrink-0" },
    },
  },
  defaultVariants: { conPie: false },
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
 * El código para escanear del cartel (RF-TAL-31): oscuro sobre claro en los dos modos, porque un
 * lector de códigos no siempre lee uno invertido. Ocupa el ancho que le da quien lo usa y no se
 * estira: el SVG guarda su proporción. Sus módulos pintan con el color del texto (`text-qr`).
 */
export const codigoQR = tv({
  base: "block w-full h-auto aspect-square bg-qr-background text-qr",
});

/**
 * El cartel para la puerta (RF-TAL-31, R19 decisión 6): un dibujo a escala del papel. Un solo diseño
 * sirve para A4 y para A5, que tienen la misma proporción: cada medida es una fracción del ancho de la
 * hoja (`cqw`), y por eso es la única receta que escribe sus medidas a mano. Los tokens no pueden
 * decirlas: una medida de DTCG solo existe en px o rem, y el papel no se mide así. Oscuro sobre claro
 * en los dos modos, con los colores del código (`qr`), porque es el dibujo de una hoja. Al imprimir
 * sale entero, con su fondo y su franja (`print-color-adjust`).
 */
export const cartel = tv({
  slots: {
    raiz: "@container block w-full overflow-hidden bg-qr-background text-qr [print-color-adjust:exact]",
    hoja: "flex size-full flex-col font-sans",
    franja: "flex h-[2.4cqw] shrink-0",
    cuerpo: "flex min-h-0 flex-1 flex-col justify-between gap-[2cqw] px-[7cqw] py-[5.5cqw]",
    encabezado: "text-[6cqw] leading-[1.1] font-medium",
    puesto: "text-[8.5cqw] leading-[1.05] font-medium wrap-break-word line-clamp-2",
    distrito: "mt-[1cqw] text-[4.5cqw] leading-[1.1]",
    sueldos: "flex flex-col gap-[1cqw]",
    sueldo: "text-[5cqw] leading-[1.15] font-medium tabular-nums",
    codigo: "flex items-center gap-[5cqw]",
    cuadro: "w-[33cqw] shrink-0",
    llamado: "flex flex-col gap-[1.5cqw]",
    llamadoTitulo: "text-[5cqw] leading-[1.1] font-medium",
    instruccion: "text-[4cqw] leading-[1.25]",
    direccion: "font-mono text-[3.8cqw] leading-[1.1] wrap-anywhere",
    nombre: "text-[4.5cqw] leading-[1.1] font-medium",
    pie: "flex flex-col gap-[0.6cqw] text-[2.8cqw] leading-[1.25]",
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

/**
 * Las iniciales de una persona en un círculo (EX-08): en la cabecera, junto al menú de su cuenta, y en
 * las listas de personas. Son un adorno: el nombre ya está escrito al lado o en el botón que las lleva.
 * Van en tinta, con su texto en el fondo, en claro y en oscuro.
 */
export const iniciales = tv({
  base: [
    "inline-grid place-items-center shrink-0",
    "font-sans font-medium select-none [&>svg]:shrink-0",
  ],
  variants: {
    // Una persona va en un círculo; un negocio, en un cuadro (R46): se distinguen sin leer.
    forma: { circulo: "rounded-pill", cuadro: "rounded-control" },
    tamano: {
      normal: "size-control-sm text-label [&>svg]:size-icon-sm",
      grande: "size-control text-lead [&>svg]:size-icon-md",
    },
    // La suave es para la portada: a la vista ya está la fuerte, la del menú de la cuenta.
    tono: {
      fuerte: "bg-foreground text-background",
      suave: "border border-border-strong bg-secondary text-foreground",
      // En una lista de personas: cada una con su color, siempre el mismo, para volver a encontrarla.
      uno: "bg-avatar-1 text-avatar-foreground",
      dos: "bg-avatar-2 text-avatar-foreground",
      tres: "bg-avatar-3 text-avatar-foreground",
      cuatro: "bg-avatar-4 text-avatar-foreground",
    },
  },
  defaultVariants: { forma: "circulo", tamano: "normal", tono: "fuerte" },
});
export type PropsDeIniciales = VariantProps<typeof iniciales>;

/** Las iniciales de una persona y, al lado, lo que se sabe de ella, en una fila de una tabla o de una lista. */
export const conIniciales = tv({
  slots: {
    raiz: "flex items-center gap-3 min-w-0",
    // Un nombre que es un enlace empieza donde los datos de abajo, también si baja de renglón.
    cuerpo: "flex flex-col items-start min-w-0 wrap-anywhere [&>button]:px-0 [&>button]:text-left",
  },
  variants: {
    // En una ficha (R46): si el texto no cabe al lado, como con la letra al doble, baja a su propio renglón.
    baja: {
      true: { raiz: "flex-wrap", cuerpo: "flex-1 basis-(--size-text-beside)" },
      false: {},
    },
  },
  defaultVariants: { baja: false },
});

/**
 * Un menú (EX-08): un botón que dice si está abierto y una lista de enlaces o botones, con el patrón de
 * divulgación: se recorre con Tab y se cierra con Escape. Con el atributo popover del navegador, va
 * encima de la página, en la capa de arriba, debajo de su botón o encima si el botón está abajo; sin
 * popover, se abre dentro de la página, junto a su botón. Sin sombra (EX-17): lo separa su borde. Entra
 * bajando lo que dice el token, en el tiempo de abrir un panel; con «reducir movimiento», solo aparece.
 */
export const menu = tv({
  slots: {
    raiz: "relative inline-flex",
    boton: [
      "inline-flex items-center justify-center gap-2 min-h-control min-w-control rounded-control",
      "border-0 bg-transparent text-muted-foreground cursor-pointer select-none [&>svg]:size-icon-md",
      "transition-[background-color,color] duration-(--duration-hover-out) ease-ui",
      "hover:bg-muted hover:text-foreground hover:duration-(--duration-hover-in) aria-expanded:text-foreground",
      FOCO,
    ],
    panel: [
      "m-0 w-max min-w-menu max-w-aside-narrow p-2 rounded-panel border border-border bg-popover text-popover-foreground",
      // Abierto flota sobre la página, así que lleva sombra; cerrado, no (EX-17).
      "open:shadow-menu data-abierto:shadow-menu",
      "transition-[opacity,translate] duration-(--duration-panel-open) ease-ui",
      "starting:open:opacity-0 motion-safe:starting:open:-translate-y-(--motion-panel-drop)",
    ],
    oculto: "sr-only",
    titulo: "px-3 py-2 text-label font-medium text-muted-foreground wrap-anywhere",
    lista: "m-0 p-0 list-none flex flex-col gap-1",
    separador: "my-1 border-0 border-t border-border",
    elemento: [
      "flex w-full items-center gap-3 min-h-control px-3 rounded-control",
      "border-0 bg-transparent text-body text-left text-foreground no-underline cursor-pointer",
      "[&>svg]:size-icon-md [&>svg]:shrink-0 [&>svg]:text-muted-foreground",
      "transition-[background-color] duration-(--duration-hover-out) ease-ui hover:bg-muted hover:duration-(--duration-hover-in)",
      // La fila de la página donde está la persona (EX-26).
      "aria-[current=true]:bg-muted aria-[current=true]:font-medium",
      FOCO,
    ],
  },
  variants: {
    // El botón: un ícono o unas iniciales en la cabecera o en una fila, o la última pestaña de la barra.
    forma: {
      icono: {},
      // Sin min-w-0, como las otras pestañas: mide por lo menos su palabra, y las demás le ceden sitio.
      pestana: { raiz: "flex flex-1", boton: PESTANA },
    },
    // Con popover, en la capa de arriba: lo ubica el programa al abrir. Sin popover, dentro de la página.
    encima: {
      true: { panel: "fixed inset-auto" },
      false: { panel: "absolute z-10 end-0 hidden data-abierto:block" },
    },
  },
  // Sin popover, debajo de su botón; el de la última pestaña, encima, porque la barra está abajo.
  compoundVariants: [
    { forma: "icono", encima: false, class: { panel: "top-full mt-2" } },
    { forma: "pestana", encima: false, class: { panel: "bottom-full mb-2" } },
  ],
  defaultVariants: { forma: "icono", encima: true },
});
export type PropsDeMenu = VariantProps<typeof menu>;

/**
 * El mensaje pasajero (EX-08, EX-11): lo que el sistema dice después de una acción («Su aviso ya está
 * publicado») y se va solo. La región está siempre en la página, para que el lector de pantalla anuncie lo
 * que entra; el mensaje flota abajo, centrado, sobre la barra de abajo del teléfono. Es del papel inverso
 * (tinta sobre el fondo de la página, en claro y en oscuro) y lo separa su borde, sin sombra (EX-17). Entra
 * subiendo lo que dice el token; con «reducir movimiento», solo aparece. «Deshacer» es un botón de la
 * misma altura que los demás controles.
 */
export const mensajePasajero = tv({
  slots: {
    region: [
      "pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4",
      "max-desktop:bottom-[calc(var(--size-tabbar)+var(--space-4))]",
      // Con la barra de la acción al pie, encima de ella: lo que pasó no tapa el botón de seguir.
      "in-[html:has([data-barra-de-accion])]:bottom-[calc(var(--size-actionbar)+var(--space-4))]",
      "max-desktop:in-[html:has([data-barra-de-accion])]:bottom-[calc(var(--size-tabbar)+var(--size-actionbar)+var(--space-4))]",
    ],
    mensaje: [
      "pointer-events-auto flex max-w-full items-center gap-3 min-h-control rounded-panel border border-border",
      "bg-foreground text-background ps-4 pe-2 py-2 text-body",
      "transition-[opacity,translate] duration-(--duration-panel-open) ease-ui",
      "starting:opacity-0 motion-safe:starting:translate-y-(--motion-panel-drop)",
    ],
    icono: "size-icon-md shrink-0",
    texto: "min-w-0 wrap-anywhere",
    deshacer: [
      "inline-flex items-center justify-center min-h-control px-3 rounded-control border-0 whitespace-nowrap",
      "bg-background/15 text-background font-medium cursor-pointer select-none",
      "transition-[background-color] duration-(--duration-hover-out) ease-ui hover:bg-background/25 hover:duration-(--duration-hover-in)",
      FOCO,
    ],
  },
});

/**
 * Una pantalla vacía (EX-14): cuando no hay nada que mostrar, lo dice con un ícono, una frase y, si lo hay, el
 * siguiente paso a la vista. Centrada y apagada: no es un error ni una alerta.
 */
export const vacio = tv({
  slots: {
    raiz: "flex flex-col items-center gap-3 px-4 py-12 text-center text-muted-foreground",
    icono: "size-icon-xl shrink-0 [&>svg]:size-full",
    titulo: "m-0 text-card-title font-medium text-foreground wrap-anywhere",
    detalle: "m-0 max-w-content-narrow text-body wrap-anywhere",
    // El paso no hereda el centrado: un aviso de varios renglones se lee desde el inicio.
    paso: "mt-1 flex flex-col items-stretch gap-2 w-full max-w-aside-narrow text-start",
  },
  variants: {
    // Si es la página entera (un error, algo que no existe), su título tiene la jerarquía de un h1.
    nivel: {
      1: { titulo: "text-h1" },
      2: {},
      3: {},
    },
  },
  defaultVariants: { nivel: 2 },
});

/**
 * El encabezado de una página (EX-08): «Volver» arriba, si lo hay; el título y, a su lado, las acciones;
 * debajo, la bajada. En el teléfono, una columna, y las acciones a todo el ancho. La portada es un bloque
 * oscuro a todo el ancho, con el título grande, que sigue a la cabecera y termina en la franja de la marca:
 * una línea fina la separa del bloque, porque su primer tono es el mismo cobalto (RF-TAL-19, EX-17).
 */
export const encabezado = tv({
  slots: {
    raiz: "flex flex-col gap-2",
    // La portada: el bloque oscuro (data-tema="oscuro") y, al pie, la franja. La franja queda fuera del
    // bloque para que su línea siga el modo de la página.
    bloque: "bg-card text-foreground",
    dentro: [
      DE_LA_PORTADA,
      "px-4 tablet:px-6 wide:px-8",
      "desktop:flex desktop:items-center desktop:gap-12",
    ],
    cuerpo: "flex flex-col min-w-0 flex-1",
    franja: [
      "flex box-content h-(--line-brand-stripe)",
      "border-y-(length:--line-brand-stripe-gap) border-brand-stripe-line",
      // Con colores forzados el navegador quita los siete tonos y dejaría solo las dos líneas.
      "forced-colors:hidden",
    ],
    // «Volver» es un botón discreto: aquí solo va su lugar. Queda por encima del título, que se le acerca y
    // si no le taparía el borde de abajo de sus 48 px.
    volver: "relative -my-2",
    fila: "flex flex-col gap-4 tablet:flex-row tablet:items-center tablet:justify-between",
    // La persona de la página: sus iniciales, si hay sitio, junto a qué página es (el h1, chico) y su nombre,
    // que lleva la letra del título.
    conPersona: "flex items-center gap-4 min-w-0",
    iniciales: "max-tablet:hidden",
    // De un negocio (R46): sus iniciales en su cuadro y, sobre el título, la firma de siete tonos.
    conNegocio: "flex flex-wrap items-center gap-4 min-w-0",
    delNegocio: "flex flex-col gap-2 min-w-0 flex-1 basis-(--size-text-beside)",
    // De noche, el primer tono es el del fondo: un borde fino deja ver los siete.
    firma: [
      "flex box-content w-16 h-(--line-brand-stripe) overflow-hidden rounded-pill forced-colors:hidden",
      "dark:border dark:border-border-control",
    ],
    persona: "flex flex-col min-w-0",
    pagina: "m-0 text-label text-subtle-foreground",
    titulo: "m-0 font-sans font-medium tracking-title text-foreground text-balance wrap-anywhere",
    // El título y su bajada, juntos: la acción queda al lado de los dos (R59).
    textos: "flex flex-col min-w-0",
    acciones: "flex flex-col gap-2 tablet:flex-row tablet:items-center tablet:shrink-0",
    bajada: "m-0 text-pretty wrap-anywhere",
    bajadaAparte: "block",
    // El sueldo de un aviso (R41): en la letra de las cifras, y lo que lo explica va detrás, más suave.
    dato: "font-mono text-h2 font-bold text-foreground",
    // Lo que explica la portada alta, tras una línea. En el teléfono no va: la página empieza antes.
    lado: "max-desktop:hidden shrink-0 w-aside border-l border-border-strong ps-8",
  },
  variants: {
    portada: {
      no: {
        titulo: "text-h2 tablet:text-h1",
        bajada: "text-body leading-body text-muted-foreground",
      },
      baja: {
        dentro: "pt-2 pb-3 tablet:pt-4 tablet:pb-6",
        cuerpo: "gap-1 tablet:gap-2",
        bajada: "text-subtle-foreground",
      },
      alta: {
        dentro: "pt-3 pb-6 tablet:pt-6 tablet:pb-8 desktop:pt-8 desktop:pb-12",
        cuerpo: "gap-4",
        titulo: "text-h1 desktop:text-h1-wide",
        bajada: "text-lead desktop:text-lead-wide text-subtle-foreground",
      },
    },
    // El nombre de una persona va en el tamaño de un título, no en el de un anuncio.
    dePersona: { true: {}, false: {} },
  },
  compoundVariants: [
    { portada: "baja", dePersona: true, class: { titulo: "text-h1", bajada: "text-small" } },
    {
      portada: "baja",
      dePersona: false,
      class: { titulo: "text-h1 desktop:text-h1-wide", bajada: "text-body desktop:text-lead" },
    },
  ],
  defaultVariants: { portada: "no", dePersona: false },
});
export type PropsDeCifra = VariantProps<typeof cifra>;
export type PropsDeEncabezado = VariantProps<typeof encabezado>;

/** Los márgenes y la separación de una página de la maqueta: 16 px en el teléfono, 24 en la tableta, 32 desde 1200. */
const ESPACIO_DE_PAGINA = [
  "px-4 pt-4 pb-6 gap-4",
  "tablet:px-6 tablet:pt-6 tablet:pb-12 tablet:gap-6",
  "wide:px-8 wide:pt-8 wide:pb-16",
];

/** El lema de una tarjeta de entrada (R12): la franja de la marca en pequeño y su rótulo al lado. */
export const lema = tv({
  slots: {
    raiz: "flex items-center gap-3",
    franja: "flex shrink-0 w-12 h-(--line-brand-stripe) overflow-hidden rounded-pill",
  },
});

/**
 * Píldoras que llevan de una página a otra (R12): son enlaces, y la de la página se rellena en tinta.
 * Miden lo que un control (EX-18).
 */
export const pildorasDeEnlaces = tv({
  slots: {
    raiz: "flex flex-row flex-wrap gap-1",
    enlace: [
      "inline-flex items-center min-h-control px-4 py-2 rounded-pill border border-border-control",
      "bg-card text-small font-medium text-foreground no-underline",
      "aria-[current=page]:bg-foreground aria-[current=page]:border-foreground aria-[current=page]:text-background",
      "forced-colors:aria-[current=page]:border-4",
      FOCO,
    ],
  },
});

/**
 * El ancho de una página (EX-08, EX-17), con las medidas con nombre de la maqueta: la ancha, para las
 * listas con su detalle al lado y para toda página con portada; la angosta, para llenar algo; la de lectura, una
 * columna para leer de corrido, como un aviso; y la de entrar, para una tarjeta
 * centrada. La columna es la de hoy, solo mientras dura la ronda R12: la de cada página que todavía no
 * tiene su par en la maqueta.
 */
export const pagina = tv({
  base: "mx-auto w-full flex flex-col",
  variants: {
    ancho: {
      ancha: ["max-w-content-wide", ...ESPACIO_DE_PAGINA],
      angosta: ["max-w-content-narrow", ...ESPACIO_DE_PAGINA],
      lectura: ["max-w-content-reading", ...ESPACIO_DE_PAGINA],
      entrar: ["max-w-content-entry", ...ESPACIO_DE_PAGINA],
      columna: "max-w-column px-4 py-6 gap-6",
    },
  },
  defaultVariants: { ancho: "ancha" },
});
export type PropsDePagina = VariantProps<typeof pagina>;

// Una tabla (EX-08): por debajo del corte «tablet» esconde sus columnas secundarias y, si aun así no
// cabe, se desliza dentro de su caja con la primera columna fija. La página nunca se desliza de lado.
// La primera columna nunca se angosta más que su mínimo: antes, la tabla se desliza (EX-29). Desde el
// corte «tablet», donde sobra ancho, solo ella baja de renglón: las demás van en uno, así un estado no
// se parte. En el teléfono las demás sí bajan de renglón, para dejarle el ancho al nombre de la fila.
/** Una celda con su dato y, debajo, lo que lo explica, más suave. */
export const celdaConDetalle = tv({
  slots: {
    raiz: "flex flex-col items-start text-left text-small leading-small",
    // Su enlace va en tinta y subrayado, como el nombre de la fila. Mide lo que un control (EX-18) sin separar los
    // renglones: el aire de arriba y abajo se le resta por fuera. A los lados, sin el margen no empieza donde el de abajo.
    // El anillo del foco lo lleva esta caja, que mide lo que el texto: el del enlace taparía el renglón de abajo.
    dato: [
      "min-w-0 [&>a]:-ms-1 [&>a]:min-w-8 [&>a]:justify-start [&>a]:text-small [&>a]:text-foreground",
      "[&>a]:py-4 [&>a]:-my-4 [&>a]:focus-visible:outline-none rounded-control",
      "has-[>a:focus-visible]:outline-solid has-[>a:focus-visible]:outline-(length:--focus-ring-width) has-[>a:focus-visible]:outline-ring",
    ],
    detalle: "text-label leading-label font-regular text-muted-foreground",
    // Lo que en la tabla ancha va en una columna secundaria: el mismo corte que la esconde.
    telefono: "tablet:hidden pt-2",
  },
});

export const tabla = tv({
  slots: {
    caja: ["overflow-x-auto", FOCO],
    tabla: "w-full border-collapse text-left",
    cabecera: "",
    cuerpo: "",
    titulo: "py-3 text-label font-medium text-muted-foreground border-b border-border align-bottom",
    fila: "border-b border-border last:border-b-0",
    celda: "py-3 align-middle",
    nota: "px-3 pb-3",
    oculto: "sr-only",
    // El nombre de la columna delante de su dato: solo cuando la tabla va en filas, sin sus títulos.
    rotulo: "hidden",
    // La flecha de la fila que lleva a algo (EX-18).
    flecha: "size-icon-sm shrink-0 text-muted-foreground",
    // El enlace de una fila que se toca entera: su ::after la cubre (la fila es su referencia).
    // Mide lo que un control (EX-18) y el anillo del foco rodea la fila entera.
    enlace: [
      "flex min-h-control items-center gap-2 text-foreground no-underline wrap-anywhere",
      "after:absolute after:inset-0 focus-visible:outline-none",
    ],
    detalle: "block text-small font-regular text-muted-foreground",
  },
  variants: {
    primera: {
      true: {
        celda: "min-w-table-first wrap-anywhere",
      },
      false: {},
    },
    secundaria: {
      true: { titulo: "hidden tablet:table-cell", celda: "hidden tablet:table-cell" },
    },
    tocable: { true: { fila: "hover:bg-muted" } },
    // La fila con nota y su nota son un solo bloque: la línea va debajo de la nota.
    unida: { arriba: { fila: "border-b-0" }, abajo: {} },
    // Dentro de una tarjeta (R46): la caja es la de la tarjeta. Es corta, de sí o no, y entra entera también en
    // el teléfono: letra de nota, menos aire y las respuestas al centro.
    enTarjeta: {
      // Si de verdad no cabe, como con la letra al doble en el teléfono, va en filas: cada respuesta con su título.
      true: {
        caja: "@container",
        tabla: "text-small @max-[theme(--breakpoint-table-short)]:block",
        cabecera: "@max-[theme(--breakpoint-table-short)]:hidden",
        cuerpo: "@max-[theme(--breakpoint-table-short)]:block",
        fila: "@max-[theme(--breakpoint-table-short)]:flex @max-[theme(--breakpoint-table-short)]:flex-col @max-[theme(--breakpoint-table-short)]:gap-1 @max-[theme(--breakpoint-table-short)]:py-3",
        rotulo:
          "@max-[theme(--breakpoint-table-short)]:inline me-2 text-small text-muted-foreground",
      },
      false: { caja: "rounded-card border border-border bg-card", tabla: "text-body" },
    },
    // Con menos aire a los lados: en el teléfono, ese ancho lo necesita el nombre de la fila.
    accion: {
      true: { titulo: "w-px px-1", celda: "w-px px-1 text-right" },
      false: {},
    },
    // Con la caja angosta (más angosta que una tableta), cada fila es un bloque con sus celdas una debajo de otra y sin
    // los títulos de las columnas (EX-29). Manda el ancho de la caja, no el de la pantalla. En el teléfono
    // va de borde a borde.
    enAngosto: {
      filas: {
        caja: "@container max-tablet:-mx-4 max-tablet:rounded-none max-tablet:border-x-0",
        tabla: "@max-[theme(--breakpoint-tablet)]:block",
        cabecera: "@max-[theme(--breakpoint-tablet)]:hidden",
        cuerpo: "@max-[theme(--breakpoint-tablet)]:block",
        fila: "relative @max-[theme(--breakpoint-tablet)]:flex @max-[theme(--breakpoint-tablet)]:flex-col @max-[theme(--breakpoint-tablet)]:gap-1 @max-[theme(--breakpoint-tablet)]:px-4 @max-[theme(--breakpoint-tablet)]:py-3 has-[a:focus-visible]:outline-solid has-[a:focus-visible]:outline-(length:--focus-ring-width) has-[a:focus-visible]:-outline-offset-(--focus-ring-width) has-[a:focus-visible]:outline-ring has-[a[aria-current=true]]:bg-muted has-[a[aria-current=true]]:shadow-[inset_var(--focus-ring-width)_0_0_var(--foreground)]",
        celda:
          "@max-[theme(--breakpoint-tablet)]:block @max-[theme(--breakpoint-tablet)]:w-auto @max-[theme(--breakpoint-tablet)]:min-w-0 @max-[theme(--breakpoint-tablet)]:p-0",
        nota: "@max-[theme(--breakpoint-tablet)]:block",
        rotulo: "@max-[theme(--breakpoint-tablet)]:inline me-2 text-small text-muted-foreground",
      },
      deslizar: {},
    },
  },
  // Solo la que se desliza deja fija su primera columna: en la de filas, una celda fija no dejaría que la
  // fila entera se toque.
  compoundVariants: [
    // En filas, entre una fila y su nota queda el mismo aire que entre dos de sus datos.
    {
      enAngosto: "filas",
      unida: "arriba",
      class: { fila: "@max-[theme(--breakpoint-tablet)]:pb-0" },
    },
    {
      enAngosto: "filas",
      unida: "abajo",
      class: {
        fila: "@max-[theme(--breakpoint-tablet)]:pt-1",
        nota: "@max-[theme(--breakpoint-tablet)]:p-0",
      },
    },
    {
      enAngosto: "deslizar",
      enTarjeta: false,
      primera: true,
      class: { celda: "sticky left-0 z-1 bg-card" },
    },
    { enTarjeta: false, primera: true, class: { titulo: "sticky left-0 z-1 bg-card" } },
    // Lo que ocupa cada columna: en su propia caja, la primera se lleva lo que sobra; en una tarjeta, la mitad.
    { enTarjeta: false, primera: true, class: { celda: "w-full" } },
    { enTarjeta: false, accion: false, class: { titulo: "px-3", celda: "px-3" } },
    // En su propia caja, la primera columna y la última dejan el mismo aire, y la nota empieza donde el nombre de su fila.
    {
      enAngosto: "deslizar",
      enTarjeta: false,
      primera: true,
      class: { titulo: "tablet:ps-6", celda: "tablet:ps-6" },
    },
    {
      enAngosto: "deslizar",
      enTarjeta: false,
      primera: false,
      accion: false,
      class: { titulo: "tablet:last:pe-6", celda: "tablet:last:pe-6" },
    },
    {
      enAngosto: "deslizar",
      enTarjeta: false,
      unida: "abajo",
      class: { nota: "tablet:px-6" },
    },
    {
      enTarjeta: true,
      primera: true,
      class: {
        titulo: "w-1/2 pe-2",
        celda:
          "w-1/2 pe-2 font-regular @max-[theme(--breakpoint-table-short)]:block @max-[theme(--breakpoint-table-short)]:w-auto @max-[theme(--breakpoint-table-short)]:p-0",
      },
    },
    {
      enTarjeta: true,
      primera: false,
      class: {
        titulo: "w-1/4 px-1 text-center",
        celda: [
          "w-1/4 px-1 text-center [&>*]:align-middle",
          "@max-[theme(--breakpoint-table-short)]:block @max-[theme(--breakpoint-table-short)]:w-auto @max-[theme(--breakpoint-table-short)]:p-0 @max-[theme(--breakpoint-table-short)]:text-left",
        ],
      },
    },
    { enAngosto: "deslizar", primera: false, class: { celda: "tablet:whitespace-nowrap" } },
    // En filas y con la caja ancha pasa lo mismo, y manda el ancho de la caja: solo la primera baja de
    // renglón. El nombre de la fila pesa como un enlace; no en negrita, como un título de la tabla.
    {
      enAngosto: "filas",
      primera: false,
      // Su título tampoco: la primera se queda con todo el ancho que sobra y lo partía.
      class: {
        celda: "@min-[theme(--breakpoint-tablet)]:whitespace-nowrap",
        titulo: "@min-[theme(--breakpoint-tablet)]:whitespace-nowrap",
      },
    },
    { enAngosto: "filas", primera: true, class: { celda: "font-medium" } },
    // El botón de una fila que se toca entera va encima de su enlace. En filas queda debajo de los datos.
    {
      enAngosto: "filas",
      accion: true,
      class: {
        celda:
          "[&_button]:relative pe-3 @max-[theme(--breakpoint-tablet)]:text-left @max-[theme(--breakpoint-tablet)]:not-empty:pt-2",
      },
    },
  ],
  defaultVariants: { accion: false, enAngosto: "deslizar", enTarjeta: false },
});

/**
 * Tarjetas en dos columnas desde la computadora y en una en el teléfono (EX-08, R36). Cada una llena el
 * alto de su fila: sus pies quedan a la misma altura.
 */
export const rejilla = tv({
  slots: {
    raiz: "grid grid-cols-1 gap-3 m-0 p-0 list-none desktop:grid-cols-2 desktop:gap-4",
    elemento: "grid min-w-0",
  },
});

/**
 * Los campos de una tarjeta, de dos en dos desde el corte «tablet» y de uno en uno en el teléfono (EX-08,
 * R45). Cada campo empieza a la misma altura que el de al lado, aunque uno lleve ayuda.
 */
export const deDosEnDos = tv({
  base: "grid grid-cols-1 items-start gap-4 tablet:grid-cols-2 [&>*]:min-w-0",
});

/**
 * Etiquetas cortas, una al lado de otra (EX-08, R45): los oficios que busca, los distritos que eligió. No
 * se tocan, salvo la que se quita: ahí la etiqueta entera es su botón, con su equis, y mide lo que un control.
 */
export const etiquetas = tv({
  slots: {
    raiz: "flex flex-wrap gap-2 m-0 p-0 list-none",
    elemento: "min-w-0",
    etiqueta: ["block rounded-pill px-3 py-1 text-small leading-small font-medium wrap-anywhere"],
    boton: [
      "inline-flex items-center gap-2 min-h-control rounded-panel border border-border-control bg-card px-4 py-2",
      "text-left text-body text-foreground wrap-anywhere cursor-pointer hover:bg-muted [&>svg]:shrink-0 [&>svg]:size-icon-sm",
      FOCO,
    ],
  },
  variants: {
    tono: {
      gris: { etiqueta: "bg-muted text-foreground" },
      // Lo que distingue a una tarjeta de otra (R41): a qué opción del aviso postuló.
      celeste: { etiqueta: "bg-secondary text-secondary-foreground" },
    },
  },
  defaultVariants: { tono: "gris" },
});

/**
 * Filas de campos que se suman y se quitan (EX-08, R45), como los trabajos anteriores: cada una con su
 * nombre, sus campos y su «Quitar», separadas por una línea. Sin caja: ya van dentro de una tarjeta. Los
 * campos van en una fila en la computadora y uno debajo de otro en el teléfono.
 */
export const filasDeCampos = tv({
  slots: {
    raiz: "flex flex-col gap-4 m-0 p-0 list-none",
    fila: "border-t border-border pt-4 first:border-t-0 first:pt-0",
    grupo: "flex flex-col gap-2 border-0 m-0 p-0 min-w-0",
    nombre: "text-body font-medium text-foreground mb-2 p-0",
    campos: "grid grid-cols-1 gap-4 tablet:grid-cols-3 [&>*]:min-w-0",
    alcance: "m-0 text-small text-muted-foreground",
    seOye: "sr-only",
  },
});

/** Los pasos para hacer algo, numerados: cada uno con su nombre y una frase (R36, la portada del inicio). */
export const listaDePasos = tv({
  slots: {
    raiz: "flex flex-col gap-4 m-0 p-0 list-none",
    paso: "flex gap-3",
    numero: [
      "flex shrink-0 items-center justify-center size-8 rounded-pill border border-border-strong",
      "text-small font-bold tabular-nums",
    ],
    cuerpo: "flex flex-col min-w-0",
    nombre: "m-0 font-medium wrap-anywhere",
    texto: "m-0 text-small text-subtle-foreground wrap-anywhere",
  },
});

/**
 * Una lista corta para leer (EX-08, R17): lo que hizo una persona en un trabajo, qué revisar si algo no salió. Cada
 * punto lleva su viñeta o, si la lista trae un ícono, ese ícono en el color del texto. No se toca.
 */
export const listaDePuntos = tv({
  slots: {
    raiz: "flex flex-col m-0 text-body leading-body text-foreground",
    punto: "wrap-anywhere",
    texto: "min-w-0",
  },
  variants: {
    conIcono: {
      true: {
        raiz: "gap-2 p-0 list-none",
        // Mide lo que un renglón: queda a la altura del primero.
        punto: "flex gap-2 [&>svg]:w-icon-md [&>svg]:h-lh [&>svg]:shrink-0",
      },
      false: { raiz: "gap-1 ps-6 list-disc" },
    },
  },
  defaultVariants: { conIcono: false },
});

/**
 * Opciones con su cifra, una debajo de otra (EX-08, R36): la cifra grande con su unidad y, debajo, su
 * detalle en letra normal. Muchas, al lado de algo que se decide, se desplazan dentro de su caja en la
 * computadora, para que lo que se toca siga a la vista.
 */
export const listaDeCifras = tv({
  slots: {
    raiz: ["flex flex-col m-0 p-0 list-none", FOCO],
    opcion: "flex flex-col gap-1 py-2 border-t border-border first:border-t-0 wrap-anywhere",
    detalle: "m-0 text-small text-muted-foreground",
  },
  variants: {
    conTope: { true: { raiz: "desktop:max-h-suggestions desktop:overflow-y-auto" }, false: {} },
  },
  defaultVariants: { conTope: false },
});

/** Una línea de datos cortos, cada uno con su ícono (R36): bajo la portada de una página. */
export const lineaDeDatos = tv({
  slots: {
    raiz: "flex flex-wrap items-center gap-x-4 gap-y-2 m-0 p-0 list-none",
    dato: [
      "inline-flex items-center gap-2 min-w-0 text-small text-muted-foreground wrap-anywhere",
      "[&>svg]:size-icon-sm [&>svg]:shrink-0",
    ],
  },
});
