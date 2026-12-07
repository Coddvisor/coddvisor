// Las recetas de los componentes: la forma de cada uno, sus variantes y el
// tipo de sus props. Solo clases de token (paquetes/tokens): ningún color,
// tamaño ni tiempo escrito a mano. La web las extiende en paquetes/ui-web y la
// app, cuando llegue, en paquetes/ui-movil, con las mismas props.
//
// Lo que se mueve (EX-17): solo la forma, la opacidad y el color, con los
// tiempos y la curva de los tokens. El desplazamiento va con motion-safe: con
// «reducir movimiento», el principal presionado toma un tono más hondo.
import tokens from "@coddvisor/tokens/tokens.json" with { type: "json" };
import { createTV, type VariantProps } from "tailwind-variants/config";

/** Los nombres de un grupo de tokens, para que la fusión de clases los conozca. */
const nombres = (grupo: object) => Object.keys(grupo).filter((k) => !k.startsWith("$"));

// Sin esto, la fusión de clases cree que text-body (un tamaño) y
// text-foreground (un color) son lo mismo, y borra uno.
const tv = createTV({
  twMergeConfig: {
    extend: {
      theme: {
        color: nombres(tokens.role),
        text: nombres(tokens.text),
        "font-weight": nombres(tokens.weight),
        leading: nombres(tokens.leading),
        tracking: nombres(tokens.tracking),
        spacing: [...nombres(tokens.spacing), ...nombres(tokens.size)],
        radius: nombres(tokens.radius),
        ease: nombres(tokens.ease),
      },
    },
  },
});

/** El foco: un anillo en el papel del enlace, separado del control. Nunca se anima. */
const FOCO =
  "focus-visible:outline-solid focus-visible:outline-(length:--border-width-focus) focus-visible:outline-offset-2 focus-visible:outline-ring";

export const boton = tv({
  base: [
    "inline-flex items-center justify-center gap-2 min-h-control-height px-6 rounded-control",
    "font-sans text-body leading-body font-medium no-underline cursor-pointer select-none",
    "transition-[translate,scale,background-color,color,box-shadow] duration-(--duration-press) ease-ui",
    "disabled:opacity-(--opacity-disabled) disabled:cursor-not-allowed aria-disabled:opacity-(--opacity-disabled) aria-disabled:cursor-not-allowed",
    FOCO,
  ],
  variants: {
    intent: {
      // El único botón lleno de la vista (EX-10): ámbar, con su borde tostado
      // hacia adentro. Al presionarlo se hunde lo que mide ese borde.
      principal: [
        "bg-primary text-primary-foreground font-strong",
        "shadow-[inset_0_calc(var(--border-width-edge)*-1)_0_var(--primary-edge)]",
        "motion-safe:enabled:active:translate-y-(--border-width-edge) enabled:active:shadow-none",
        "motion-reduce:enabled:active:bg-primary-pressed",
      ],
      secundario: [
        "bg-secondary text-secondary-foreground",
        "motion-safe:enabled:active:translate-y-px motion-safe:enabled:active:scale-(--scale-press)",
      ],
      enlace: "bg-transparent text-link underline underline-offset-4 px-1",
    },
    ancho: {
      completo: "w-full",
      propio: "",
    },
  },
  defaultVariants: { intent: "secundario", ancho: "propio" },
});
export type PropsDeBoton = VariantProps<typeof boton>;

/** El marco de cada página: la cabecera con el nombre completo, la línea fija y el pie. */
export const marco = tv({
  slots: {
    raiz: "min-h-dvh flex flex-col bg-background text-foreground font-sans text-body leading-body",
    cabecera: "bg-card border-b border-border",
    cabeceraDentro: "mx-auto w-full max-w-(--spacing-column) px-4 py-2 flex flex-col gap-1",
    marca: [
      "inline-flex items-center gap-2 min-h-control-height self-start rounded-control",
      "text-lead font-strong tracking-title text-foreground no-underline",
      FOCO,
    ],
    logo: "size-control-height shrink-0",
    lineaPrivada: "text-note text-muted-foreground",
    contenido: "mx-auto w-full max-w-(--spacing-column) px-4 py-6 flex-1 flex flex-col gap-6",
    pie: "bg-surface border-t border-border",
    pieDentro:
      "mx-auto w-full max-w-(--spacing-column) px-4 py-6 flex flex-col gap-2 text-note text-muted-foreground",
    enlacePie: [
      "inline-flex items-center self-start min-h-control-height rounded-control",
      "text-link underline underline-offset-4",
      FOCO,
    ],
  },
});

export const titulo = tv({
  base: "font-sans font-strong leading-title tracking-title text-foreground text-balance",
  variants: {
    nivel: { 1: "text-title", 2: "text-subtitle" },
  },
  defaultVariants: { nivel: 1 },
});
export type PropsDeTitulo = VariantProps<typeof titulo>;

export const parrafo = tv({
  base: "font-sans leading-body text-pretty",
  variants: {
    tono: {
      normal: "text-body text-foreground",
      suave: "text-note text-muted-foreground",
    },
  },
  defaultVariants: { tono: "normal" },
});
export type PropsDeParrafo = VariantProps<typeof parrafo>;

/** Un error dice qué pasó y qué hacer (EX-04), con ícono y texto (EX-18). */
export const avisoDeError = tv({
  slots: {
    raiz: "flex items-start gap-3 rounded-panel bg-danger-surface text-danger p-4",
    icono: "size-icon shrink-0",
    cuerpo: "flex flex-col gap-2 text-body leading-body",
  },
});

export const campo = tv({
  slots: {
    raiz: "flex flex-col gap-2",
    etiqueta: "text-body font-medium text-foreground",
    control: [
      "min-h-control-height w-full rounded-control border border-input bg-card px-3",
      "font-sans text-body text-foreground",
      FOCO,
      "aria-invalid:border-danger",
    ],
    ayuda: "text-note text-muted-foreground",
    error: "flex items-start gap-2 text-note text-danger",
  },
});

export const tarjeta = tv({
  base: "flex flex-col gap-4 rounded-card border border-border bg-card p-6",
});

export const listaDeDatos = tv({
  slots: {
    raiz: "flex flex-col gap-3",
    fila: "flex flex-col gap-1",
    termino: "text-note text-muted-foreground",
    valor: "text-body font-medium text-foreground",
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
