// La conversación de una postulación (RF-TAL-13), igual para la persona y para
// el negocio: el aviso fijo arriba, los mensajes del más viejo al más nuevo y,
// si se puede escribir, el campo. La primera página llega con la página; las
// que siguen, y los mensajes nuevos, se piden con el cursor (el id del último
// que se ve). Sin tiempo real: «Ver si hay mensajes nuevos» y, al enviar, se
// traen los que siguen. Un mensaje lleva su op_id: reenviarlo tras una falla de
// red no lo escribe dos veces (operar, en paquetes/cliente-web).
import type {
  Conversacion as ConversacionLeida,
  Mensaje,
  MensajeEscrito,
} from "@coddvisor/empleo/contratos";
import { LARGO_DEL_MENSAJE } from "@coddvisor/empleo/contratos/valores";
import { texto } from "@coddvisor/textos";
import { Anuncio, AvisoDeError, Boton, Conversacion, Parrafo } from "@coddvisor/ui-web";
import { useState } from "react";
import { operar, pedir } from "./cliente.ts";
import { useCuentaQueMira } from "./cuenta-que-mira.ts";
import { type Fallo, textoDelFallo } from "./fallo.ts";
import { frase, numero } from "./formato.ts";
import { guardarMensajeAMedias, mensajeAMedias } from "./mensajes-a-medias.ts";

/** Lo que trae la página al abrirse: la primera página de mensajes, o por qué no llegó. */
export type PrimeraPagina =
  | { readonly ok: true; readonly datos: ConversacionLeida }
  | { readonly ok: false; readonly fallo: Fallo };

/** La primera página de la conversación, para el cargador de la ruta. Un fallo se dice en la tarjeta. */
export async function primeraPagina(ruta: string): Promise<PrimeraPagina> {
  const r = await pedir<ConversacionLeida>(ruta, { sinCache: true });
  return r.ok ? { ok: true, datos: r.datos } : { ok: false, fallo: r };
}

const DEL_LADO = {
  persona: {
    aviso: "talento.conversacion.aviso_datos",
    vacio: "talento.conversacion.vacio",
    propio: "talento.conversacion.pie_usted",
    ajeno: "talento.conversacion.pie_negocio",
  },
  negocio: {
    aviso: "talento.conversacion.aviso_datos_negocio",
    vacio: "talento.conversacion.vacio_negocio",
    propio: "talento.conversacion.pie_su_negocio",
    ajeno: "talento.conversacion.pie_persona",
  },
} as const;

/** Las frases listas de cada lado, como en la maqueta: qué dice el botón y qué escribe en el campo. */
const FRASES: Readonly<
  Record<"persona" | "negocio", readonly (readonly [boton: string, mensaje: string])[]>
> = {
  persona: [
    [
      "talento.conversacion.frases_persona.ahi_estare",
      "talento.conversacion.frases_persona.ahi_estare",
    ],
    [
      "talento.conversacion.frases_persona.cambiar_hora",
      "talento.conversacion.frases_persona.cambiar_hora",
    ],
    ["talento.conversacion.frases_persona.horario", "talento.conversacion.frases_persona.horario"],
  ],
  negocio: [
    [
      "talento.conversacion.frases_negocio.invitar",
      "talento.conversacion.frases_negocio.invitar_mensaje",
    ],
    [
      "talento.conversacion.frases_negocio.dato",
      "talento.conversacion.frases_negocio.dato_mensaje",
    ],
    [
      "talento.conversacion.frases_negocio.agradecer",
      "talento.conversacion.frases_negocio.agradecer_mensaje",
    ],
  ],
};

/** El pie de cada mensaje: quién y cuándo, con una frase para hoy, otra para ayer y otra para los demás días (EX-19). */
const PIE = {
  hoy: "talento.conversacion.pie_hoy",
  ayer: "talento.conversacion.pie_ayer",
  otro: "talento.conversacion.pie_otro",
} as const;

const alEmpezar = (p: PrimeraPagina): { mensajes: readonly Mensaje[]; hayMas: boolean } => ({
  mensajes: p.ok ? p.datos.mensajes : [],
  hayMas: p.ok && p.datos.siguiente !== null,
});

export function ConversacionDeLaPostulacion({
  ruta,
  lado,
  inicial,
  nombre,
  escribible,
}: {
  /** La ruta de los mensajes de esta postulación, del lado que mira. */
  readonly ruta: string;
  readonly lado: "persona" | "negocio";
  readonly inicial: PrimeraPagina;
  /** El título de la tarjeta: nombra también la lista. */
  readonly nombre: string;
  /** Si hoy se puede escribir; si no, la conversación solo se lee. */
  readonly escribible: boolean;
}) {
  const t = DEL_LADO[lado];
  const [{ mensajes, hayMas }, setLeidos] = useState(() => alEmpezar(inicial));
  const [trayendo, setTrayendo] = useState(false);
  const [falloAlTraer, setFalloAlTraer] = useState<Fallo | null>(inicial.ok ? null : inicial.fallo);
  const cuenta = useCuentaQueMira();
  const [valor, setValor] = useState(() => mensajeAMedias(cuenta, ruta));
  const escribir = (v: string) => {
    setValor(v);
    guardarMensajeAMedias(cuenta, ruta, v);
  };
  // Cuántas veces seguidas se buscó sin que hubiera nada: cada una se dice.
  const [sinNuevos, setSinNuevos] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [errorAlEnviar, setErrorAlEnviar] = useState<string | null>(null);
  // Al volver a la página, el enrutador puede traer los datos de nuevo: la lista empieza otra vez.
  const [desde, setDesde] = useState(inicial);
  if (desde !== inicial) {
    setDesde(inicial);
    setLeidos(alEmpezar(inicial));
    setFalloAlTraer(inicial.ok ? null : inicial.fallo);
    // Lo que se dijo de la búsqueda anterior no vale para la lista nueva.
    setSinNuevos(0);
  }

  /** Los que siguen al último que se ve: la página siguiente o los nuevos. */
  async function traerLosQueSiguen(despuesDe = mensajes.at(-1)?.id) {
    setTrayendo(true);
    const r = await pedir<ConversacionLeida>(
      despuesDe ? `${ruta}?despuesDe=${encodeURIComponent(despuesDe)}` : ruta,
      { sinCache: true },
    );
    setTrayendo(false);
    if (!r.ok) return setFalloAlTraer(r);
    setFalloAlTraer(null);
    const hayAlgo = r.datos.mensajes.some((m) => !mensajes.some((v) => v.id === m.id));
    setSinNuevos((n) => (hayAlgo ? 0 : n + 1));
    setLeidos((antes) => {
      const ya = new Set(antes.mensajes.map((m) => m.id));
      // La lista empezó otra vez mientras viajaba: lo que sigue a un mensaje que ya no se ve dejaría un hueco.
      if (despuesDe && !ya.has(despuesDe)) return antes;
      return {
        mensajes: [...antes.mensajes, ...r.datos.mensajes.filter((m) => !ya.has(m.id))],
        hayMas: r.datos.siguiente !== null,
      };
    });
  }

  async function enviar() {
    const limpio = valor.trim();
    if (limpio.length < LARGO_DEL_MENSAJE.minimo)
      return setErrorAlEnviar(texto("talento.conversacion.escriba_algo"));
    setEnviando(true);
    setErrorAlEnviar(null);
    // Mientras viaja no es algo a medias: abierta otra vez, la conversación no lo ofrece para enviarlo de nuevo.
    guardarMensajeAMedias(cuenta, ruta, "");
    const r = await operar<MensajeEscrito>(`mensaje:${ruta}`, ruta, { cuerpo: { texto: limpio } });
    setEnviando(false);
    if (!r.ok) {
      if (!mensajeAMedias(cuenta, ruta)) guardarMensajeAMedias(cuenta, ruta, valor);
      return setErrorAlEnviar(textoDelFallo(r));
    }
    // Lo que se escribió mientras viajaba se queda.
    setValor((v) => (v === valor ? "" : v));
    await traerLosQueSiguen();
  }

  return (
    <Conversacion
      nombre={nombre}
      aviso={texto(t.aviso)}
      vacio={
        // Si los mensajes no llegaron, no se dice que no hay: lo dice el error.
        falloAlTraer ? undefined : texto(escribible ? t.vacio : "talento.conversacion.sin_mensajes")
      }
      mensajes={mensajes.map((m) => ({
        id: m.id,
        propio: m.quien === lado,
        texto: m.texto,
        pie: frase(PIE, m.escritoEn, { quien: texto(m.quien === lado ? t.propio : t.ajeno) }),
      }))}
      despues={
        <>
          {falloAlTraer ? <AvisoDeError>{textoDelFallo(falloAlTraer)}</AvisoDeError> : null}
          <Anuncio>
            {sinNuevos > 0 && !falloAlTraer ? (
              <Parrafo key={sinNuevos} tono="suave">
                {texto("talento.conversacion.sin_nuevos")}
              </Parrafo>
            ) : null}
          </Anuncio>
          <Boton intent="enlace" cargando={trayendo} onClick={() => void traerLosQueSiguen()}>
            {texto(hayMas ? "talento.conversacion.mas" : "talento.conversacion.nuevos")}
          </Boton>
        </>
      }
      escribir={
        escribible
          ? {
              etiqueta: texto("talento.conversacion.su_mensaje"),
              ayuda: texto("talento.conversacion.ayuda", {
                maximo: numero(LARGO_DEL_MENSAJE.maximo),
              }),
              maximo: LARGO_DEL_MENSAJE.maximo,
              valor,
              alCambiar: (v) => {
                escribir(v);
                if (errorAlEnviar) setErrorAlEnviar(null);
              },
              alEnviar: () => void enviar(),
              enviar: texto("talento.conversacion.enviar"),
              enviando,
              frases: {
                nombre: texto("talento.conversacion.frases"),
                lista: FRASES[lado].map(([boton, mensaje]) => ({
                  texto: texto(boton),
                  mensaje: texto(mensaje),
                })),
              },
              error: errorAlEnviar ?? undefined,
            }
          : undefined
      }
    />
  );
}
