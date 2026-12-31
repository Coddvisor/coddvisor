// «Me interesa este plan» (RF-TAL-62, R55): le escribe a Coddvisor con el plan anotado, por el mismo camino de
// «Escríbanos» (RF-TAL-47). No cambia el plan, y lo dice antes de enviar. El nombre del plan va fuera de lo que se
// escribe, para que no se borre sin querer: se pone al comienzo del mensaje al enviar. Lo escrito y sin enviar sigue
// ahí al volver a abrirlo.
import type { Catalogos, MensajeRecibido } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
import {
  AreaDeTexto,
  AvisoDeError,
  Boton,
  Dialogo,
  Formulario,
  IconoEnviar,
  letrasDe,
  Parrafo,
} from "@coddvisor/ui-web";
import { type FormEvent, useId, useState } from "react";
import { operar } from "../cliente.ts";
import { textoDelFallo } from "../fallo.ts";
import { guardarMensajeAMedias, mensajeAMedias } from "../mensajes-a-medias.ts";
import { nombreDelPlan } from "../nombre-del-plan.ts";
import { paisDelCatalogo } from "../pais.ts";
import { type LoCargadoDeLosPlanes, OTRO_PLAN, type Plan } from "../planes-del-negocio.ts";

const RUTA = "/api/talento/mensajes";
const MUY_LARGO = "talento.errores.mensaje_largo";

export function PedirUnPlan({
  plan,
  cuenta,
  negocio,
  escribanos,
  alVolver,
  alRecibir,
}: {
  readonly plan: Plan;
  readonly cuenta: LoCargadoDeLosPlanes["cuenta"];
  readonly negocio: string;
  readonly escribanos: NonNullable<Catalogos["escribanos"]>;
  readonly alVolver: () => void;
  readonly alRecibir: () => void;
}) {
  const aMedias = `${RUTA}#${OTRO_PLAN}#${plan.codigo}`;
  const [escrito, setEscrito] = useState(() => mensajeAMedias(cuenta.id, aMedias));
  const [enviando, setEnviando] = useState(false);
  const [errorDelCampo, setErrorDelCampo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const formulario = useId();

  const pais = paisDelCatalogo();
  const largo =
    escribanos.largos.find((l) => l.pais === pais) ??
    escribanos.largos.find((l) => l.pais === null);
  const anotado = `${texto("talento.planes.pedir.mensaje", { plan: nombreDelPlan(plan), negocio })}\n`;
  // Lo anotado también cuenta para el tope: se dice lo que queda para escribir.
  const caben = largo ? largo.maximo - letrasDe(anotado) : null;

  function escribir(valor: string) {
    setEscrito(valor);
    guardarMensajeAMedias(cuenta.id, aMedias, valor);
    setErrorDelCampo(null);
    setError(null);
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setErrorDelCampo(null);
    if (caben !== null && letrasDe(escrito.trim()) > caben)
      return setErrorDelCampo(texto(MUY_LARGO));
    setEnviando(true);
    const r = await operar<MensajeRecibido>(`${OTRO_PLAN}:${plan.codigo}:${cuenta.id}`, RUTA, {
      cuerpo: { pais, asunto: OTRO_PLAN, texto: `${anotado}${escrito}`.trim() },
      // Dice de quién es: con otra cuenta abierta en otra pestaña, no sale a nombre de ella.
      deLaCuenta: cuenta.id,
    });
    setEnviando(false);
    if (!r.ok) {
      if (r.clave === MUY_LARGO) return setErrorDelCampo(texto(MUY_LARGO));
      return setError(textoDelFallo(r));
    }
    guardarMensajeAMedias(cuenta.id, aMedias, "");
    alRecibir();
  }

  return (
    <Dialogo
      abierto
      titulo={texto("talento.planes.pedir.titulo", { plan: nombreDelPlan(plan) })}
      volver={texto("talento.planes.pedir.volver")}
      alVolver={alVolver}
      ocupado={enviando}
      pie={
        <Boton
          type="submit"
          form={formulario}
          intent="secundario"
          ancho="completo"
          icono={<IconoEnviar />}
          cargando={enviando}
        >
          {texto("talento.escribanos.enviar")}
        </Boton>
      }
    >
      <Formulario id={formulario} onSubmit={enviar}>
        <Parrafo>{texto("talento.planes.pedir.aclara", { correo: cuenta.correo })}</Parrafo>
        <AreaDeTexto
          name="mensaje"
          etiqueta={texto("talento.planes.pedir.campo")}
          ayuda={texto("talento.planes.pedir.ayuda")}
          cuenta={
            caben !== null
              ? texto("talento.escribanos.letras", {
                  n: String(letrasDe(escrito)),
                  maximo: String(caben),
                })
              : undefined
          }
          error={errorDelCampo ?? undefined}
          value={escrito}
          onChange={(e) => escribir(e.currentTarget.value)}
          // Mientras viaja no se cambia: lo que se escriba ahí se perdería al limpiarse.
          readOnly={enviando}
        />
        {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      </Formulario>
    </Dialogo>
  );
}
