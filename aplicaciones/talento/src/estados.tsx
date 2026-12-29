// La carga, el error y lo que no existe: dentro del Marco, en palabras del
// dueño y con un paso que la persona puede tocar (EX-04). Cada uno es una
// pantalla vacía (Vacio) con su ícono, y el título es el h1 de la página.
//
// Ninguno lleva portada: lo que ella dice (un nombre, un puesto) es justo lo que
// no llegó, y la franja vuelve a la cabecera (R36). Por eso cada uno va en una
// Pagina con el ancho de su ruta: una página con portada pone la suya, y al fallar
// no alcanzó a ponerla. Si ya están dentro de una, manda esa. La página cuya
// portada no depende de lo que se pide la pone en una ruta aparte, sin `loader`,
// como el inicio: se ve desde el primer momento y nada salta al llegar los datos.
import { existe, texto } from "@coddvisor/textos";
import {
  Anuncio,
  AvisoDeError,
  Boton,
  IconoAlerta,
  IconoBuscar,
  IconoEscudo,
  Pagina,
  Parrafo,
  Vacio,
} from "@coddvisor/ui-web";
import { useMatches, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { intentarOtraVez, PantallaQueNoBajo } from "./archivo-aparte.ts";
import { BotonALaPagina } from "./enlaces.ts";
import { quedaAlgoEscrito } from "./lo-escrito.ts";
import { YA_NO_TIENE_ACCESO } from "./negocio.ts";
import { recuperarElFoco } from "./pagina-abierta.ts";

/** La Pagina de la ruta donde está la persona, con su ancho. */
function EnSuPagina({ children }: { readonly children: ReactNode }) {
  const ancho = useMatches({ select: (m) => m.at(-1)?.staticData?.ancho });
  return <Pagina ancho={ancho}>{children}</Pagina>;
}

export function Cargando() {
  return (
    <EnSuPagina>
      <Anuncio>
        <Parrafo tono="suave">{texto("talento.cargando")}</Parrafo>
      </Anuncio>
    </EnSuPagina>
  );
}

/** Qué dice el error: que la pantalla no bajó, lo de su clave si llegó del servidor o, si no se sabe, «algo falló». */
function claveDelError(error: unknown): string {
  if (error instanceof PantallaQueNoBajo)
    return quedaAlgoEscrito() ? "talento.error.no_bajo_y_queda_escrito" : "talento.error.no_bajo";
  return error instanceof Error && existe(error.message)
    ? error.message
    : "identidad.errores.algo_fallo";
}

/** El error de una página, dentro del Marco y con «Intentar otra vez». */
export function ErrorDeLaPagina({ error }: { error: unknown }) {
  const router = useRouter();
  // Lo que tenía el foco se fue con la página que cayó.
  useEffect(recuperarElFoco, []);
  const clave = claveDelError(error);
  // La cuenta ya no es parte del negocio activo: no hay qué reintentar, se va a su cuenta.
  if (clave === YA_NO_TIENE_ACCESO)
    return (
      <EnSuPagina>
        <Vacio nivel={1} icono={<IconoEscudo />} titulo={texto("talento.sin_acceso.titulo")}>
          <AvisoDeError>{texto(clave)}</AvisoDeError>
          <BotonALaPagina to="/cuenta" intent="secundario" ancho="completo">
            {texto("talento.sin_acceso.elegir_otro")}
          </BotonALaPagina>
        </Vacio>
      </EnSuPagina>
    );
  return (
    <EnSuPagina>
      <Vacio nivel={1} icono={<IconoAlerta />} titulo={texto("talento.error.titulo")}>
        <AvisoDeError>{texto(clave)}</AvisoDeError>
        <Boton
          intent="secundario"
          ancho="completo"
          // Si la página vuelve, este botón se va con el error. Con `sync` se espera a que vuelva: si lo que falló fue
          // el archivo de la pantalla y no sus datos, sin él se buscaría el foco antes de tiempo.
          onClick={() =>
            intentarOtraVez(() => router.invalidate({ sync: true })).then(recuperarElFoco)
          }
        >
          {texto("talento.error.reintentar")}
        </Boton>
      </Vacio>
    </EnSuPagina>
  );
}

/**
 * El aviso de un enlace que ya no se ve (RF-TAL-31): dice lo mismo que su vista
 * previa, sin datos suyos y sin contar por qué.
 */
export function AvisoNoEsta() {
  return (
    <EnSuPagina>
      <Vacio nivel={1} icono={<IconoBuscar />} titulo={texto("talento.enlace.no_esta")}>
        <Parrafo>{texto("talento.enlace.no_esta_descripcion")}</Parrafo>
        <BotonALaPagina to="/" intent="secundario" ancho="completo">
          {texto("talento.no_existe.ir_a_los_avisos")}
        </BotonALaPagina>
      </Vacio>
    </EnSuPagina>
  );
}

export function NoExiste() {
  return (
    <EnSuPagina>
      <Vacio nivel={1} icono={<IconoBuscar />} titulo={texto("talento.no_existe.titulo")}>
        <AvisoDeError>{texto("identidad.errores.no_encontrado")}</AvisoDeError>
        <BotonALaPagina to="/" intent="secundario" ancho="completo">
          {texto("talento.no_existe.ir_a_los_avisos")}
        </BotonALaPagina>
      </Vacio>
    </EnSuPagina>
  );
}
