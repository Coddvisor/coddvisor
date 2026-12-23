// Píldoras que llevan de una página a otra, como «Busco trabajo» y «Busco gente» al entrar. Son enlaces y
// no opciones: cambian de página al tocarlos, nunca al pasar por ellos con las flechas. La de la página
// lo dice con `aria-current`, además de su relleno (EX-18).
import { pildorasDeEnlaces } from "@coddvisor/ui-recetas";
import { EnlaceDeLaPagina } from "./navegacion.tsx";

export interface PropsDeLasPildorasDeEnlaces {
  /** El nombre del grupo, para quien no lo ve: «¿Qué busca?». */
  readonly nombre: string;
  readonly enlaces: readonly {
    readonly texto: string;
    readonly href: string;
    readonly actual?: boolean | undefined;
  }[];
}

export function PildorasDeEnlaces({ nombre, enlaces }: PropsDeLasPildorasDeEnlaces) {
  const s = pildorasDeEnlaces();
  return (
    // Un grupo y no un <nav>: el único menú de la página es el del marco (EX-26).
    // biome-ignore lint/a11y/useSemanticElements: un fieldset agrupa campos, y esto son enlaces.
    <div role="group" aria-label={nombre} className={s.raiz()}>
      {enlaces.map((e) => (
        <EnlaceDeLaPagina
          key={e.href}
          href={e.href}
          aria-current={e.actual ? "page" : undefined}
          className={s.enlace()}
        >
          {e.texto}
        </EnlaceDeLaPagina>
      ))}
    </div>
  );
}
