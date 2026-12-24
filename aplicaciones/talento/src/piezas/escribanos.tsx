// «Escríbanos», en Mi cuenta (RF-TAL-47): escribirle a Coddvisor, como en la maqueta. Los asuntos y el largo vienen
// del servidor; si todavía no los da, la tarjeta no aparece. Lo escrito y sin enviar sigue ahí al volver a la página.
import type { Catalogos, MensajeRecibido } from "@coddvisor/empleo/contratos";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  AreaDeTexto,
  AvisoDeError,
  AvisoFijo,
  Boton,
  EnlaceEnFrase,
  FilaDeBotones,
  Formulario,
  IconoEnviar,
  letrasDe,
  Parrafo,
  Selector,
  Tarjeta,
} from "@coddvisor/ui-web";
import { type FormEvent, useState } from "react";
import { operar } from "../cliente.ts";
import { textoDelFallo } from "../fallo.ts";
import { guardarMensajeAMedias, mensajeAMedias } from "../mensajes-a-medias.ts";
import { paisDelCatalogo } from "../pais.ts";

const RUTA = "/api/talento/mensajes";
/** El asunto elegido se guarda a medias junto con el mensaje, con su propia clave. */
const ASUNTO = `${RUTA}#asunto`;
/** El asunto con el que conviene más reportar desde el aviso. */
const SOSPECHOSO = "algo_sospechoso";
/** Los fallos que se dicen junto al campo, porque se arreglan ahí. */
const DEL_CAMPO: ReadonlySet<string> = new Set([
  "talento.errores.mensaje_corto",
  "talento.errores.mensaje_largo",
]);
/** Donde va el enlace dentro de su frase. */
const HUECO = "\u0000";

export function TarjetaEscribanos({
  cuenta,
  escribanos,
}: {
  readonly cuenta: CuentaActual;
  readonly escribanos: NonNullable<Catalogos["escribanos"]>;
}) {
  const [asunto, setAsunto] = useState(() => {
    const elegido = mensajeAMedias(cuenta.id, ASUNTO);
    return escribanos.asuntos.some((a) => a.codigo === elegido)
      ? elegido
      : (escribanos.asuntos[0]?.codigo ?? "");
  });
  const [mensaje, setMensaje] = useState(() => mensajeAMedias(cuenta.id, RUTA));
  const [enviando, setEnviando] = useState(false);
  const [errorDelCampo, setErrorDelCampo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recibido, setRecibido] = useState(false);

  const pais = paisDelCatalogo();
  const largo =
    escribanos.largos.find((l) => l.pais === pais) ??
    escribanos.largos.find((l) => l.pais === null);
  const letras = letrasDe(mensaje);
  const [antes = "", despues = ""] = texto("talento.escribanos.reclamo", { libro: HUECO }).split(
    HUECO,
  );

  function escribir(valor: string) {
    setMensaje(valor);
    guardarMensajeAMedias(cuenta.id, RUTA, valor);
    setErrorDelCampo(null);
    setError(null);
    setRecibido(false);
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const campo = e.currentTarget.querySelector("textarea");
    const faltaEnElCampo = (clave: string) => {
      setErrorDelCampo(texto(clave));
      campo?.focus();
    };
    setError(null);
    setErrorDelCampo(null);
    setRecibido(false);
    if (largo && letrasDe(mensaje.trim()) < largo.minimo)
      return faltaEnElCampo("talento.errores.mensaje_corto");
    if (largo && letrasDe(mensaje.trim()) > largo.maximo)
      return faltaEnElCampo("talento.errores.mensaje_largo");
    setEnviando(true);
    // Dice de quién es: con otra cuenta abierta en otra pestaña, no sale a nombre de ella.
    const r = await operar<MensajeRecibido>(`escribanos:${cuenta.id}`, RUTA, {
      cuerpo: { pais, asunto, texto: mensaje },
      deLaCuenta: cuenta.id,
    });
    setEnviando(false);
    if (!r.ok) {
      if (DEL_CAMPO.has(r.clave)) return faltaEnElCampo(r.clave);
      return setError(textoDelFallo(r));
    }
    escribir("");
    setRecibido(true);
  }

  return (
    <Tarjeta titulo={texto("talento.escribanos.titulo")}>
      <Formulario onSubmit={enviar}>
        <Selector
          name="asunto"
          etiqueta={texto("talento.escribanos.sobre_que")}
          opciones={escribanos.asuntos.map((a) => ({ valor: a.codigo, texto: texto(a.clave) }))}
          value={asunto}
          onChange={(e) => {
            setAsunto(e.currentTarget.value);
            guardarMensajeAMedias(cuenta.id, ASUNTO, e.currentTarget.value);
          }}
          ayuda={asunto === SOSPECHOSO ? texto("talento.escribanos.sospechoso") : undefined}
        />
        <AreaDeTexto
          name="mensaje"
          etiqueta={texto("talento.escribanos.mensaje")}
          ayuda={texto("talento.escribanos.ayuda")}
          cuenta={
            largo
              ? texto("talento.escribanos.letras", {
                  n: String(letras),
                  maximo: String(largo.maximo),
                })
              : undefined
          }
          error={errorDelCampo ?? undefined}
          value={mensaje}
          onChange={(e) => escribir(e.currentTarget.value)}
          // Mientras viaja no se cambia: lo que se escriba ahí se perdería al limpiarse.
          readOnly={enviando}
        />
        <Parrafo tono="suave">
          {texto("talento.escribanos.sin_claves")} {antes}
          <EnlaceEnFrase
            href={texto("talento.marco.libro_direccion")}
            target="_blank"
            rel="noopener"
          >
            {texto("talento.escribanos.libro")}
          </EnlaceEnFrase>
          {despues}
        </Parrafo>
        {error ? <AvisoDeError>{error}</AvisoDeError> : null}
        <FilaDeBotones>
          <Boton type="submit" intent="secundario" icono={<IconoEnviar />} cargando={enviando}>
            {texto("talento.escribanos.enviar")}
          </Boton>
        </FilaDeBotones>
      </Formulario>
      <Anuncio>
        {recibido ? (
          <AvisoFijo tono="correcto">
            {texto("talento.escribanos.recibido", { correo: cuenta.correo })}
          </AvisoFijo>
        ) : null}
      </Anuncio>
    </Tarjeta>
  );
}
