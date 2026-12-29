// RF-TAL-29: las formas de responder una pregunta del CV: escribir, elegir una o tocar varias. Un cambio que no se puede
// (es muy largo, ya hay seis tareas) no entra, y se dice en su lugar (EX-04). Todo queda en la memoria apenas se toca o
// se escribe: no hay nada que guardar al salir de la pregunta (EX-12).
import { texto } from "@coddvisor/textos/cv";
import {
  Anuncio,
  Apartado,
  AvisoFijo,
  CampoDeTexto,
  Eleccion,
  GrupoDeCasillas,
  IconoAlerta,
  type Opcion as OpcionDelCatalogo,
  Parrafo,
  useMensajePasajero,
} from "@coddvisor/ui-web";
import { type ComponentProps, type ReactNode, useState } from "react";
import { faltaEn } from "./camino.ts";
import type { Opcion } from "./datos.ts";
import type { ElCv } from "./el-cv.ts";
import { type Cambio, type Cv, cuantasTareas, escribirPropias, type Motivo } from "./modelo.ts";
import { Pregunta } from "./pregunta.tsx";
import { arreglarLetras, textoDelMotivo } from "./textos.ts";
import topes from "./topes.json" with { type: "json" };

export const enElCatalogo = (opciones: readonly Opcion[]): readonly OpcionDelCatalogo[] =>
  opciones.map((o) => ({ valor: o.codigo, texto: o.texto }));

/**
 * El navegador recuerda lo que se escribe en un campo y se lo ofrece a quien venga después, y algunos lo mandan a su
 * corrector. Aquí no: nada de lo escrito sale, ni queda en el teléfono sin tocar «Guardar», porque puede ser prestado.
 * Se paga con que tampoco llena solo el nombre ni el celular.
 */
const NI_LO_RECUERDA_NI_LO_MANDA = { autoComplete: "off", spellCheck: false } as const;

const dice = (motivo: Motivo) => textoDelMotivo(motivo, texto);

/** En «Mi primer trabajo» las seis son entre todas las preguntas: la que sobra puede no estar en esta pantalla. */
const diceDeLasTareas = (motivo: Motivo, donde: Donde) =>
  motivo === "tope_de_tareas" && donde === "primer"
    ? texto("talento.cv.error.tope_en_total", { maximo: String(topes.tareasPorTrabajo) })
    : dice(motivo);

/** Lo que se cambió para que el PDF lo pueda escribir. Está antes que su texto: así se oye al aparecer. */
function AvisoDeLetras({ children }: { readonly children: string | null }) {
  return <Anuncio>{children ? <AvisoFijo tono="aviso">{children}</AvisoFijo> : null}</Anuncio>;
}

export function PreguntaDeTexto({
  el,
  titulo,
  ayuda,
  etiqueta,
  ayudaDelCampo,
  valor,
  poner,
  alBajar,
  seSalta = false,
  ...campo
}: {
  readonly el: ElCv;
  readonly titulo: string;
  readonly ayuda?: string;
  readonly etiqueta: string;
  readonly ayudaDelCampo?: string;
  readonly valor: string;
  readonly poner: (cv: Cv, escrito: string) => Cambio;
  /** Lo que se dice si llegó aquí porque quiso bajar el PDF y esto falta. */
  readonly alBajar?: string;
  readonly seSalta?: boolean;
} & Pick<ComponentProps<typeof CampoDeTexto>, "type" | "inputMode" | "autoCapitalize">) {
  const [escrito, setEscrito] = useState(valor);
  const [error, setError] = useState(el.lugar.paraBajar ? (alBajar ?? null) : null);
  const [letras, setLetras] = useState<string | null>(null);

  function escribir(nuevo: string) {
    const r = poner(el.ahora(), nuevo);
    if (!r.ok) return setError(dice(r.motivo));
    el.cambiar(r.cv);
    setEscrito(nuevo);
    setError(null);
    setLetras(null);
  }

  return (
    <Pregunta
      el={el}
      titulo={titulo}
      ayuda={ayuda}
      alSeguir={() => {
        const arreglo = arreglarLetras(escrito, texto);
        if (arreglo.aviso) {
          escribir(arreglo.texto);
          setLetras(arreglo.aviso);
        }
        const falta = faltaEn(el.lugar.paso, el.ahora());
        if (falta) return setError(texto(falta));
        // Con algo cambiado se queda aquí, para que vea cómo quedó.
        if (!arreglo.aviso) el.seguir();
      }}
      saltar={
        seSalta
          ? {
              hayAlgo: escrito.trim() !== "",
              dejarEnBlanco: () => {
                const r = poner(el.ahora(), "");
                el.seguir(r.ok ? r.cv : undefined);
              },
            }
          : undefined
      }
    >
      <CampoDeTexto
        {...campo}
        {...NI_LO_RECUERDA_NI_LO_MANDA}
        etiqueta={etiqueta}
        ayuda={ayudaDelCampo}
        error={error}
        value={escrito}
        onChange={(e) => escribir(e.currentTarget.value)}
      />
      <AvisoDeLetras>{letras}</AvisoDeLetras>
    </Pregunta>
  );
}

export function PreguntaDeUna({
  el,
  titulo,
  ayuda,
  leyenda,
  opciones,
  elegida,
  elegir,
  dejarEnBlanco,
  otro,
}: {
  readonly el: ElCv;
  readonly titulo: string;
  readonly ayuda?: string;
  readonly leyenda: string;
  readonly opciones: readonly OpcionDelCatalogo[];
  readonly elegida: string | null;
  readonly elegir: (cv: Cv, valor: string) => Cambio;
  /** Si se puede saltar: el CV sin esta respuesta. Una opción elegida no se desmarca tocándola. */
  readonly dejarEnBlanco?: (cv: Cv) => Cv;
  readonly otro?: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  return (
    <Pregunta
      el={el}
      titulo={titulo}
      ayuda={ayuda}
      alSeguir={() => {
        const falta = faltaEn(el.lugar.paso, el.ahora());
        if (falta) return setError(texto(falta));
        el.seguir();
      }}
      saltar={
        dejarEnBlanco
          ? { hayAlgo: Boolean(elegida), dejarEnBlanco: () => el.seguir(dejarEnBlanco(el.ahora())) }
          : undefined
      }
      otro={otro}
    >
      <Eleccion
        name="respuesta"
        leyenda={leyenda}
        opciones={opciones}
        elegida={elegida}
        alElegir={(valor) => {
          const r = elegir(el.ahora(), valor);
          if (!r.ok) return setError(dice(r.motivo));
          el.cambiar(r.cv);
          setError(null);
        }}
        error={error}
      />
    </Pregunta>
  );
}

/** Tocar varias de una lista que se puede dejar vacía: lo que busca, sus horarios. */
export function PreguntaDeVarias({
  el,
  titulo,
  leyenda,
  opciones,
  elegidas,
  poner,
}: {
  readonly el: ElCv;
  readonly titulo: string;
  readonly leyenda: string;
  readonly opciones: readonly OpcionDelCatalogo[];
  readonly elegidas: readonly string[];
  readonly poner: (cv: Cv, elegidas: readonly string[]) => Cambio;
}) {
  const conEstas = (nuevas: readonly string[]) => {
    const r = poner(el.ahora(), nuevas);
    return r.ok ? r.cv : el.ahora();
  };
  return (
    <Pregunta
      el={el}
      titulo={titulo}
      ayuda={texto("talento.cv.se_salta")}
      alSeguir={() => el.seguir()}
      saltar={{ hayAlgo: elegidas.length > 0, dejarEnBlanco: () => el.seguir(conEstas([])) }}
    >
      <GrupoDeCasillas
        name="respuesta"
        leyenda={leyenda}
        opciones={opciones}
        elegidas={elegidas}
        alCambiar={(nuevas) => el.cambiar(conEstas(nuevas))}
      />
    </Pregunta>
  );
}

/** De qué son las tareas: de uno de sus trabajos o de «Mi primer trabajo». */
type Donde = number | "primer";

export const cuantasLleva = (cv: Cv, donde: Donde) =>
  texto("talento.cv.tareas.lleva", {
    cuantas: String(cuantasTareas(cv, donde)),
    maximo: String(topes.tareasPorTrabajo),
  });

/** Las tarjetas de tareas. La que ya no cabe no se marca, y se dice sin perder de vista las demás. */
export function TarjetasDeTareas({
  el,
  donde,
  leyenda,
  tarjetas,
  tocadas,
  tocar,
}: {
  readonly el: ElCv;
  readonly donde: Donde;
  readonly leyenda: string;
  readonly tarjetas: readonly Opcion[];
  readonly tocadas: readonly string[];
  readonly tocar: (cv: Cv, codigo: string) => Cambio;
}) {
  const pedirMensaje = useMensajePasajero();
  return (
    <GrupoDeCasillas
      name="tarea"
      leyenda={leyenda}
      opciones={enElCatalogo(tarjetas)}
      elegidas={tocadas}
      alCambiar={(nuevas) => {
        // La que se tocó: la que se suma o la que falta.
        const codigo =
          nuevas.find((n) => !tocadas.includes(n)) ?? tocadas.find((t) => !nuevas.includes(t));
        if (codigo === undefined) return;
        const r = tocar(el.ahora(), codigo);
        if (r.ok) return el.cambiar(r.cv);
        pedirMensaje({ texto: diceDeLasTareas(r.motivo, donde), icono: <IconoAlerta /> });
      }}
      alcance={cuantasLleva(el.cv, donde)}
    />
  );
}

/** Los espacios para escribir tareas con sus palabras. La pregunta pone los campos y, al seguir, mira las letras. */
export function usePropias(el: ElCv, donde: Donde) {
  const [escritas, setEscritas] = useState<readonly string[]>(() => {
    const suyas = donde === "primer" ? el.cv.primer.propias : el.cv.trabajos[donde]?.propias;
    return Array.from({ length: topes.propiasPorTrabajo }, (_, i) => suyas?.[i] ?? "");
  });
  // Lo que no entró, y cuántas tareas llevaba entonces: al quitar una tarjeta ya no viene al caso.
  const [mal, setMal] = useState<{
    readonly cual: number;
    readonly dice: string;
    readonly con: number;
  } | null>(null);
  const [letras, setLetras] = useState<string | null>(null);
  const lleva = cuantasTareas(el.cv, donde);

  /** Las deja así, o dice por qué no se puede. */
  function poner(nuevas: readonly string[], cual: number) {
    const r = escribirPropias(el.ahora(), donde, nuevas);
    if (!r.ok) return setMal({ cual, dice: diceDeLasTareas(r.motivo, donde), con: lleva });
    el.cambiar(r.cv);
    setEscritas(nuevas);
    setMal(null);
    setLetras(null);
  }

  return {
    hayAlgo: escritas.some((e) => e.trim() !== ""),
    /** Sigue si las letras están bien; si algo cambió, se queda para que se vea. */
    alSeguir() {
      const arreglos = escritas.map((e) => arreglarLetras(e, texto));
      // Uno solo por los dos espacios: nombra lo de ambos.
      const { aviso } = arreglarLetras(escritas.join(" "), texto);
      if (!aviso) return el.seguir();
      poner(
        arreglos.map((a) => a.texto),
        0,
      );
      setLetras(aviso);
    },
    campos: (
      <>
        <Parrafo tono="suave">{texto("talento.cv.consejo")}</Parrafo>
        {escritas.map((escrita, i) => (
          <CampoDeTexto
            // La llave es su lugar: son dos espacios fijos.
            key={i}
            etiqueta={texto("talento.cv.propias.etiqueta", { numero: String(i + 1) })}
            value={escrita}
            error={mal?.cual === i && mal.con === lleva ? mal.dice : undefined}
            onChange={(e) => {
              const nueva = e.currentTarget.value;
              poner(
                escritas.map((otra, j) => (j === i ? nueva : otra)),
                i,
              );
            }}
            {...NI_LO_RECUERDA_NI_LO_MANDA}
          />
        ))}
        <AvisoDeLetras>{letras}</AvisoDeLetras>
      </>
    ),
  };
}

/** Debajo de las tarjetas de un trabajo: lo que hizo y no estaba en ninguna. */
export function ConSusPalabras({ children }: { readonly children: ReactNode }) {
  return (
    <Apartado titulo={texto("talento.cv.propias.titulo")}>
      <Parrafo>{texto("talento.cv.propias.ayuda")}</Parrafo>
      {children}
    </Apartado>
  );
}
