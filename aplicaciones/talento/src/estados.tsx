// La carga, el error y lo que no existe: dentro del Marco, en palabras del
// dueño y con un paso que la persona puede tocar (EX-04). Cada uno es una
// pantalla vacía (Vacio) con su ícono, y el título es el h1 de la página.
import { existe, texto } from "@coddvisor/textos";
import {
  Anuncio,
  AvisoDeError,
  Boton,
  IconoAlerta,
  IconoBuscar,
  IconoEscudo,
  Parrafo,
  Vacio,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { BotonALaPagina } from "./enlaces.ts";
import { YA_NO_TIENE_ACCESO } from "./negocio.ts";

export function Cargando() {
  return (
    <Anuncio>
      <Parrafo tono="suave">{texto("talento.cargando")}</Parrafo>
    </Anuncio>
  );
}

/** El error de una página: el de su clave si llegó del servidor; si no, «algo falló». */
export function ErrorDeLaPagina({ error }: { error: unknown }) {
  const router = useRouter();
  const clave =
    error instanceof Error && existe(error.message)
      ? error.message
      : "identidad.errores.algo_fallo";
  // La cuenta ya no es parte del negocio activo: no hay qué reintentar, se va a su cuenta.
  if (clave === YA_NO_TIENE_ACCESO)
    return (
      <Vacio nivel={1} icono={<IconoEscudo />} titulo={texto("talento.sin_acceso.titulo")}>
        <AvisoDeError>{texto(clave)}</AvisoDeError>
        <BotonALaPagina to="/cuenta" intent="secundario" ancho="completo">
          {texto("talento.sin_acceso.elegir_otro")}
        </BotonALaPagina>
      </Vacio>
    );
  return (
    <Vacio nivel={1} icono={<IconoAlerta />} titulo={texto("talento.error.titulo")}>
      <AvisoDeError>{texto(clave)}</AvisoDeError>
      <Boton intent="secundario" ancho="completo" onClick={() => router.invalidate()}>
        {texto("talento.error.reintentar")}
      </Boton>
    </Vacio>
  );
}

/**
 * El aviso de un enlace que ya no se ve (RF-TAL-31): dice lo mismo que su vista
 * previa, sin datos suyos y sin contar por qué.
 */
export function AvisoNoEsta() {
  return (
    <Vacio nivel={1} icono={<IconoBuscar />} titulo={texto("talento.enlace.no_esta")}>
      <Parrafo>{texto("talento.enlace.no_esta_descripcion")}</Parrafo>
      <BotonALaPagina to="/" intent="secundario" ancho="completo">
        {texto("talento.no_existe.ir_a_los_avisos")}
      </BotonALaPagina>
    </Vacio>
  );
}

export function NoExiste() {
  return (
    <Vacio nivel={1} icono={<IconoBuscar />} titulo={texto("talento.no_existe.titulo")}>
      <AvisoDeError>{texto("identidad.errores.no_encontrado")}</AvisoDeError>
      <BotonALaPagina to="/" intent="secundario" ancho="completo">
        {texto("talento.no_existe.ir_a_los_avisos")}
      </BotonALaPagina>
    </Vacio>
  );
}
