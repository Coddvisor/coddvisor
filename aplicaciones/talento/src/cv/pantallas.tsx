// RF-TAL-29, EX-10: cada pregunta del CV, por su paso. Las palabras son del catálogo; las tarjetas y las opciones, del
// país.
import { texto } from "@coddvisor/textos/cv";
import { Boton, IconoAlerta, Parrafo, useMensajePasajero } from "@coddvisor/ui-web";
import { useState } from "react";
import { idDe, type Paso } from "./camino.ts";
import { type CodigoDePrimerTrabajo, type CvDePais, OTRO } from "./datos.ts";
import type { ElCv } from "./el-cv.ts";
import { Entrada } from "./entrada.tsx";
import type { ElGuardado } from "./guardado.ts";
import { Listo } from "./listo.tsx";
import {
  agregarTrabajo,
  alternarTarea,
  type Cambio,
  type Campo,
  type Cv,
  cambiarCampo,
  cambiarRespuesta,
  escribirPropias,
  marcarTareaDeHecho,
  responderHecho,
  tarjetasDelOficio,
} from "./modelo.ts";
import { Pregunta } from "./pregunta.tsx";
import {
  ConSusPalabras,
  cuantasLleva,
  enElCatalogo,
  PreguntaDeTexto,
  PreguntaDeUna,
  PreguntaDeVarias,
  TarjetasDeTareas,
  usePropias,
} from "./preguntas.tsx";
import { useQuitarTrabajo } from "./quitar.ts";
import { Revisa } from "./revisa.tsx";
import topes from "./topes.json" with { type: "json" };

interface Lo {
  readonly el: ElCv;
  readonly datos: CvDePais;
}
interface LoDelPaso extends Lo {
  readonly guardado: ElGuardado;
  readonly paso: Paso;
}

const nombresDeLosOficios = (datos: CvDePais, conOtro: boolean) =>
  Object.entries(datos.nombres)
    .filter(([codigo]) => conOtro || codigo !== OTRO)
    .map(([valor, nombre]) => ({ valor, texto: nombre }));

const enCampo = (campo: Campo, trabajo?: number) => (cv: Cv, valor: string | readonly string[]) =>
  cambiarCampo(cv, campo, valor, trabajo);

function Antes({ el }: Lo) {
  return (
    <PreguntaDeUna
      el={el}
      titulo={texto("talento.cv.antes.pregunta")}
      leyenda={texto("talento.cv.antes.leyenda")}
      opciones={[
        { valor: "si", texto: texto("talento.cv.antes.si") },
        { valor: "todavia", texto: texto("talento.cv.antes.todavia") },
      ]}
      elegida={el.cv.respuesta}
      elegir={(cv, valor) => cambiarRespuesta(cv, valor === "si" ? "si" : "todavia")}
    />
  );
}

function Oficio({ el, datos, trabajo }: Lo & { readonly trabajo: number }) {
  const quitar = useQuitarTrabajo(el);
  // Como estaba al llegar: tocar otro oficio y volver al suyo no le borra las tarjetas que ya había tocado.
  const [alLlegar] = useState(el.cv.trabajos[trabajo]);
  return (
    <PreguntaDeUna
      el={el}
      titulo={texto(
        trabajo === 0 ? "talento.cv.oficio.pregunta" : "talento.cv.oficio.pregunta_otro",
      )}
      leyenda={texto("talento.cv.oficio.leyenda")}
      opciones={nombresDeLosOficios(datos, true)}
      elegida={el.cv.trabajos[trabajo]?.oficio ?? null}
      elegir={(cv, valor) => {
        // El primer trabajo empieza al decir en qué fue.
        const con = cv.trabajos[trabajo] ? { ok: true as const, cv } : agregarTrabajo(cv);
        if (!con.ok) return con;
        const r = cambiarCampo(con.cv, "oficio", valor, trabajo);
        if (!r.ok || valor !== alLlegar?.oficio) return r;
        return alLlegar.tareas
          .filter((t) => !r.cv.trabajos[trabajo]?.tareas.includes(t))
          .reduce((a: Cambio, t) => (a.ok ? alternarTarea(a.cv, trabajo, t) : a), r);
      }}
      otro={
        trabajo > 0 && el.lugar.corrige === undefined ? (
          <Boton
            onClick={() => {
              quitar(trabajo);
              el.ir({ que: "otro" }, { reemplaza: true });
            }}
          >
            {texto("talento.cv.oficio.quitar")}
          </Boton>
        ) : undefined
      }
    />
  );
}

function Tareas({ el, datos, trabajo }: Lo & { readonly trabajo: number }) {
  const propias = usePropias(el, trabajo);
  const este = el.cv.trabajos[trabajo];
  return (
    <Pregunta
      el={el}
      titulo={texto("talento.cv.tareas.pregunta")}
      ayuda={texto("talento.cv.se_salta")}
      alSeguir={propias.alSeguir}
    >
      <TarjetasDeTareas
        el={el}
        donde={trabajo}
        leyenda={texto("talento.cv.tareas.leyenda", { maximo: String(topes.tareasPorTrabajo) })}
        tarjetas={tarjetasDelOficio(datos, este?.oficio ?? OTRO)}
        tocadas={este?.tareas ?? []}
        tocar={(cv, codigo) => alternarTarea(cv, trabajo, codigo)}
      />
      <ConSusPalabras>{propias.campos}</ConSusPalabras>
    </Pregunta>
  );
}

function OtroTrabajo({ el }: Lo) {
  const lleva = el.cv.trabajos.length;
  return (
    <Pregunta
      el={el}
      titulo={texto("talento.cv.otro.pregunta")}
      ayuda={texto("talento.cv.otro.lleva", {
        cuantos: String(lleva),
        maximo: String(topes.trabajos),
      })}
      sigue={texto("talento.cv.otro.no")}
      alSeguir={() => el.seguir()}
      otro={
        <Boton
          onClick={() => {
            const r = agregarTrabajo(el.ahora());
            if (!r.ok) return;
            el.cambiar(r.cv);
            // Toma el lugar de esta pregunta, que vuelve a salir después de ese trabajo.
            el.ir({ que: "oficio", trabajo: lleva }, { reemplaza: true });
          }}
        >
          {texto("talento.cv.otro.agregar")}
        </Boton>
      }
    />
  );
}

/** Cómo se pregunta por las tareas de cada hecho. */
const QUE_HIZO: Readonly<Record<CodigoDePrimerTrabajo, string>> = {
  vender: "talento.cv.hecho.que_vender",
  atender: "talento.cv.hecho.que_atender",
  organizar: "talento.cv.hecho.que_organizar",
  preparar: "talento.cv.hecho.que_preparar",
};

function Hecho({ el, datos, hecho }: Lo & { readonly hecho: CodigoDePrimerTrabajo }) {
  const pedirMensaje = useMensajePasajero();
  return (
    <PreguntaDeUna
      el={el}
      titulo={datos.primerTrabajo.find((p) => p.codigo === hecho)?.pregunta ?? ""}
      leyenda={texto("talento.cv.hecho.leyenda")}
      opciones={[
        { valor: "si", texto: texto("talento.cv.hecho.si") },
        { valor: "no", texto: texto("talento.cv.hecho.no") },
      ]}
      elegida={el.cv.primer.respuestas[hecho] ?? null}
      elegir={(cv, valor) => {
        const r = responderHecho(cv, hecho, valor === "si" ? "si" : "no");
        const cuantas = (c: Cv) => c.primer.tareas[hecho]?.length ?? 0;
        // Dijo que no, llenó otras y volvió al sí: las que ya no caben se fueron, y se dice.
        if (r.ok && cuantas(r.cv) < cuantas(cv))
          pedirMensaje({
            texto: texto("talento.cv.hecho.no_caben", { maximo: String(topes.tareasPorTrabajo) }),
            icono: <IconoAlerta />,
          });
        return r;
      }}
    />
  );
}

function TareasDeHecho({ el, datos, hecho }: Lo & { readonly hecho: CodigoDePrimerTrabajo }) {
  const tocadas = el.cv.primer.tareas[hecho] ?? [];
  return (
    <Pregunta
      el={el}
      titulo={texto(QUE_HIZO[hecho])}
      ayuda={texto("talento.cv.se_salta")}
      alSeguir={() => el.seguir()}
    >
      <TarjetasDeTareas
        el={el}
        donde="primer"
        leyenda={texto("talento.cv.hecho.leyenda_tareas", {
          maximo: String(topes.tareasPorTrabajo),
        })}
        tarjetas={datos.primerTrabajo.find((p) => p.codigo === hecho)?.tareas ?? []}
        tocadas={tocadas}
        tocar={(cv, codigo) => marcarTareaDeHecho(cv, hecho, codigo, !tocadas.includes(codigo))}
      />
    </Pregunta>
  );
}

function PropiasDelPrimero({ el }: Lo) {
  const propias = usePropias(el, "primer");
  return (
    <Pregunta
      el={el}
      titulo={texto("talento.cv.propias.pregunta")}
      ayuda={texto("talento.cv.se_salta")}
      alSeguir={propias.alSeguir}
      saltar={{
        hayAlgo: propias.hayAlgo,
        dejarEnBlanco: () => {
          const r = escribirPropias(el.ahora(), "primer", []);
          el.seguir(r.ok ? r.cv : undefined);
        },
      }}
    >
      <Parrafo>{cuantasLleva(el.cv, "primer")}</Parrafo>
      {propias.campos}
    </Pregunta>
  );
}

function PantallaDelPaso({ el, datos, guardado, paso }: LoDelPaso) {
  const { cv } = el;
  const lo = { el, datos };
  switch (paso.que) {
    case "inicio":
      return <Entrada el={el} guardado={guardado} />;
    case "antes":
      return <Antes {...lo} />;
    case "oficio":
      return <Oficio {...lo} trabajo={paso.trabajo} />;
    case "lugar":
      return (
        <PreguntaDeTexto
          el={el}
          titulo={texto("talento.cv.lugar.pregunta")}
          ayuda={texto("talento.cv.se_salta")}
          etiqueta={texto("talento.cv.lugar.etiqueta")}
          ayudaDelCampo={texto("talento.cv.consejo")}
          valor={cv.trabajos[paso.trabajo]?.lugar ?? ""}
          poner={enCampo("lugar", paso.trabajo)}
          autoCapitalize="words"
          seSalta
        />
      );
    case "tiempo":
      return (
        <PreguntaDeUna
          el={el}
          titulo={texto("talento.cv.tiempo.pregunta")}
          leyenda={texto("talento.cv.tiempo.leyenda")}
          opciones={enElCatalogo(datos.tiempos)}
          elegida={cv.trabajos[paso.trabajo]?.tiempo ?? null}
          elegir={enCampo("tiempo", paso.trabajo)}
        />
      );
    case "tareas":
      return <Tareas {...lo} trabajo={paso.trabajo} />;
    case "otro":
      return <OtroTrabajo {...lo} />;
    case "estudios":
      return (
        <PreguntaDeUna
          el={el}
          titulo={texto("talento.cv.estudios.pregunta")}
          ayuda={texto("talento.cv.se_salta")}
          leyenda={texto("talento.cv.estudios.leyenda")}
          opciones={enElCatalogo(datos.estudios)}
          elegida={cv.estudios}
          elegir={enCampo("estudios")}
          dejarEnBlanco={(antes) => ({ ...antes, estudios: "" })}
        />
      );
    case "hecho":
      return <Hecho {...lo} hecho={paso.hecho} />;
    case "tareas_de_hecho":
      return <TareasDeHecho {...lo} hecho={paso.hecho} />;
    case "propias":
      return <PropiasDelPrimero {...lo} />;
    case "nombre":
      return (
        <PreguntaDeTexto
          el={el}
          titulo={texto("talento.cv.nombre.pregunta")}
          etiqueta={texto("talento.cv.nombre.etiqueta")}
          ayudaDelCampo={texto("talento.cv.nombre.ayuda")}
          valor={cv.nombre}
          poner={enCampo("nombre")}
          alBajar={texto("talento.cv.nombre.para_bajar")}
          autoCapitalize="words"
        />
      );
    case "distrito":
      return (
        <PreguntaDeTexto
          el={el}
          titulo={texto("talento.cv.distrito.pregunta")}
          etiqueta={texto("talento.cv.distrito.etiqueta")}
          ayudaDelCampo={texto("talento.cv.distrito.ayuda")}
          valor={cv.distrito}
          poner={enCampo("distrito")}
          alBajar={texto("talento.cv.distrito.para_bajar")}
          autoCapitalize="words"
        />
      );
    case "celular":
      return (
        <PreguntaDeTexto
          el={el}
          titulo={texto("talento.cv.celular.pregunta")}
          ayuda={texto("talento.cv.se_salta")}
          etiqueta={texto("talento.cv.celular.etiqueta")}
          ayudaDelCampo={texto("talento.cv.celular.ayuda")}
          valor={cv.celular}
          poner={enCampo("celular")}
          type="tel"
          inputMode="tel"
          seSalta
        />
      );
    case "busca":
      return (
        <PreguntaDeVarias
          el={el}
          titulo={texto("talento.cv.busca.pregunta")}
          leyenda={texto("talento.cv.busca.leyenda")}
          opciones={nombresDeLosOficios(datos, false)}
          elegidas={cv.buscaOficios}
          poner={enCampo("buscaOficios")}
        />
      );
    case "horarios":
      return (
        <PreguntaDeVarias
          el={el}
          titulo={texto("talento.cv.horarios.pregunta")}
          leyenda={texto("talento.cv.horarios.leyenda")}
          opciones={enElCatalogo(datos.horarios)}
          elegidas={cv.horarios}
          poner={enCampo("horarios")}
        />
      );
    case "revisa":
      return <Revisa {...lo} />;
    case "listo":
      return <Listo {...lo} guardado={guardado} />;
  }
}

/** La pantalla de donde está. Cada paso se dibuja desde cero: nada de una pregunta queda en la siguiente. */
export function Pantalla(lo: Omit<LoDelPaso, "paso">) {
  const { paso } = lo.el.lugar;
  return <PantallaDelPaso key={idDe(paso)} {...lo} paso={paso} />;
}
