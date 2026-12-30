// El pie de Talento (RF-TAL-66, RF-TAL-19): qué es y de quién es parte, y sus enlaces. Lo comparten la web y el CV a
// toques, que se arma aparte y trae su propio catálogo: por eso los textos llegan escritos, y aquí no entran el
// catálogo, el enrutador ni nada más de la web (.dependency-cruiser.cjs).
import { type EnlaceDelPieDelMarco, EnlaceEnFrase, IconoLibro, Resaltado } from "@coddvisor/ui-web";
import type { ReactNode } from "react";
import { MARCA_DE_PRIVACIDAD } from "../paginas-legales/marca.ts";

/** Lo que va en los huecos de la frase del catálogo, para partirla ahí. */
export const HUECOS = { producto: "[producto]", empresa: "[empresa]" } as const;

export interface TextosDelPie {
  /** La frase del catálogo con `HUECOS` en sus huecos: el orden de las palabras es del idioma. */
  readonly frase: string;
  readonly producto: string;
  readonly empresa: string;
  readonly direccionDeLaEmpresa: string;
  readonly paraNegocios: string;
  readonly privacidad: string;
  readonly libro: string;
  readonly direccionDelLibro: string;
}

export function FraseDelPie({
  t,
  aparte,
}: {
  readonly t: TextosDelPie;
  readonly aparte?: boolean;
}) {
  const salida = aparte ? { target: "_blank", rel: "noreferrer" } : undefined;
  const partes: Readonly<Record<string, ReactNode>> = {
    [HUECOS.producto]: <Resaltado key="producto">{t.producto}</Resaltado>,
    [HUECOS.empresa]: (
      <EnlaceEnFrase key="empresa" {...salida} href={t.direccionDeLaEmpresa}>
        {t.empresa}
      </EnlaceEnFrase>
    ),
  };
  return t.frase.split(/(\[producto\]|\[empresa\])/).map((p) => partes[p] ?? p);
}

/** Dónde está el aviso de privacidad, si esta compilación lo armó (paginas-legales/complemento.ts); si no, null. */
export const direccionDeLaPrivacidad = (): string | null =>
  // Fuera del navegador (una prueba que escribe la página en texto) no hay HTML que mirar.
  typeof document === "undefined"
    ? null
    : (document.querySelector(`meta[name="${MARCA_DE_PRIVACIDAD}"]`)?.getAttribute("content") ??
      null);

/** Los enlaces del pie. «Para negocios» no va para quien ya está del lado de un negocio o del equipo. */
export function enlacesDelPie(
  t: TextosDelPie,
  { conParaNegocios }: { readonly conParaNegocios: boolean },
): EnlaceDelPieDelMarco[] {
  const privacidad = direccionDeLaPrivacidad();
  return [
    ...(conParaNegocios
      ? [{ texto: t.paraNegocios, href: "/para-negocios", deLaMismaWeb: true }]
      : []),
    // Es HTML fijo, fuera del enrutador: un enlace común.
    ...(privacidad === null ? [] : [{ texto: t.privacidad, href: privacidad }]),
    { texto: t.libro, href: t.direccionDelLibro, icono: <IconoLibro /> },
  ];
}
