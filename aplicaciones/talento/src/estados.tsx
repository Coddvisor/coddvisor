// La carga, el error y lo que no existe: dentro del Marco, en palabras del
// dueño y con un paso que la persona puede tocar (EX-04).
import { existe, texto } from "@coddvisor/textos";
import { AvisoDeError, Boton, Parrafo, Pila, Titulo } from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";

export function Cargando() {
  return <Parrafo tono="suave">{texto("talento.cargando")}</Parrafo>;
}

/** El error de una página: el de su clave si llegó del servidor; si no, «algo falló». */
export function ErrorDeLaPagina({ error }: { error: unknown }) {
  const router = useRouter();
  const clave =
    error instanceof Error && existe(error.message)
      ? error.message
      : "identidad.errores.algo_fallo";
  return (
    <Pila>
      <Titulo>{texto("talento.error.titulo")}</Titulo>
      <AvisoDeError>{texto(clave)}</AvisoDeError>
      <Boton intent="secundario" ancho="completo" onClick={() => router.invalidate()}>
        {texto("talento.error.reintentar")}
      </Boton>
    </Pila>
  );
}

export function NoExiste() {
  return (
    <Pila>
      <Titulo>{texto("talento.no_existe.titulo")}</Titulo>
      <AvisoDeError>{texto("identidad.errores.no_encontrado")}</AvisoDeError>
    </Pila>
  );
}
