// RF-TAL-29: «Revise su CV»: lo que va a salir en el PDF, entero y con las mismas letras, y cada parte se corrige o se
// quita antes de bajarlo. Lo que está vacío no aparece aquí, porque tampoco sale en el PDF.
import { texto } from "@coddvisor/textos/cv";
import {
  Apartado,
  Boton,
  FilaDeBotones,
  Formulario,
  IconoBasura,
  IconoCorregir,
  IconoMas,
  ListaDePuntos,
  Parrafo,
  Pila,
  Tarjeta,
} from "@coddvisor/ui-web";
import type { ReactNode } from "react";
import type { Paso } from "./camino.ts";
import { CODIGOS_DE_PRIMER_TRABAJO, type CvDePais } from "./datos.ts";
import type { ElCv } from "./el-cv.ts";
import { agregarTrabajo, armarDocumento, conLasLetrasDelPdf } from "./modelo.ts";
import { EncabezadoDelPaso, enfocarLaPregunta } from "./pregunta.tsx";
import { useQuitarTrabajo } from "./quitar.ts";
import { rotulosDelPdf } from "./textos.ts";
import topes from "./topes.json" with { type: "json" };

export function Revisa({ el, datos }: { readonly el: ElCv; readonly datos: CvDePais }) {
  const quitarConDeshacer = useQuitarTrabajo(el);
  const enElPdf = conLasLetrasDelPdf(el.cv);
  const doc = armarDocumento(enElPdf, datos);
  const rotulos = rotulosDelPdf(texto);

  const corregir = (que: string, paso: Paso) => (
    <Boton
      intent="discreto"
      icono={<IconoCorregir />}
      aria-label={texto("talento.cv.revisa.corregir_que", { que })}
      onClick={() => el.ir(paso, { corrige: 1 })}
    >
      {texto("talento.cv.revisa.corregir")}
    </Boton>
  );
  const parte = (que: string, paso: Paso, contenido: ReactNode) => (
    <Apartado titulo={que} nivel={3}>
      {contenido}
      <FilaDeBotones>{corregir(que, paso)}</FilaDeBotones>
    </Apartado>
  );

  function quitar(trabajo: number) {
    quitarConDeshacer(trabajo);
    enfocarLaPregunta();
  }

  /** Cada trabajo como sale en el PDF, con su lugar en lo escrito: los que quedaron vacíos no salen. */
  const trabajos = enElPdf.trabajos.flatMap((t, i) =>
    armarDocumento({ ...enElPdf, trabajos: [t] }, datos).trabajos.map((sale) => ({ ...sale, i })),
  );

  /** Otro trabajo, sus cuatro preguntas y de vuelta. Si ya había uno sin empezar, ese. */
  function agregarOtro() {
    const antes = el.ahora();
    const vacio = antes.trabajos.findIndex((t) => t.oficio === "");
    if (vacio >= 0) return el.ir({ que: "oficio", trabajo: vacio }, { corrige: 1 });
    const r = agregarTrabajo(antes);
    if (!r.ok) return;
    el.cambiar(r.cv);
    el.ir({ que: "oficio", trabajo: antes.trabajos.length }, { corrige: 1 });
  }

  // Lo que se saltó se agrega desde aquí, sin repasar todo.
  const agregar = (que: string, paso: Paso) => ({
    que,
    alTocar: () => el.ir(paso, { corrige: 1 }),
  });
  const yaTrabajo = el.cv.respuesta === "si";
  const cabeOtro =
    el.cv.trabajos.length < topes.trabajos || el.cv.trabajos.some((t) => t.oficio === "");
  const faltan = [
    ...(doc.celular ? [] : [agregar(texto("talento.cv.celular.etiqueta"), { que: "celular" })]),
    ...(doc.busca.length > 0 ? [] : [agregar(rotulos.busca, { que: "busca" })]),
    ...(doc.horarios.length > 0 ? [] : [agregar(rotulos.horarios, { que: "horarios" })]),
    ...(yaTrabajo && cabeOtro
      ? [{ que: texto("talento.cv.revisa.otro_trabajo"), alTocar: agregarOtro }]
      : []),
    ...(yaTrabajo && !doc.estudios ? [agregar(rotulos.estudios, { que: "estudios" })] : []),
    ...(!yaTrabajo && doc.primerTrabajo.length === 0
      ? [agregar(rotulos.sabeHacer, { que: "hecho", hecho: CODIGOS_DE_PRIMER_TRABAJO[0] })]
      : []),
  ];

  return (
    <>
      <EncabezadoDelPaso
        el={el}
        titulo={texto("talento.cv.revisa.pregunta")}
        ayuda={texto("talento.cv.revisa.ayuda")}
      />
      <Formulario
        onSubmit={(e) => {
          e.preventDefault();
          el.seguir();
        }}
      >
        <Tarjeta titulo={doc.nombre || texto("talento.cv.revisa.sin_nombre")}>
          <Pila espacio="chico">
            {doc.distrito ? <Parrafo>{doc.distrito}</Parrafo> : null}
            {doc.celular ? (
              <Parrafo>
                {texto("talento.cv.revisa.celular", {
                  rotulo: rotulos.celular,
                  celular: doc.celular,
                })}
              </Parrafo>
            ) : null}
            <FilaDeBotones>
              {corregir(texto("talento.cv.revisa.nombre"), { que: "nombre" })}
            </FilaDeBotones>
          </Pila>
          {doc.busca.length > 0
            ? parte(rotulos.busca, { que: "busca" }, <Parrafo>{doc.busca.join(", ")}</Parrafo>)
            : null}
          {doc.horarios.length > 0
            ? parte(
                rotulos.horarios,
                { que: "horarios" },
                <Parrafo>{doc.horarios.join(", ")}</Parrafo>,
              )
            : null}
          {trabajos.length > 0 ? (
            <Apartado titulo={rotulos.experiencia} nivel={3}>
              {trabajos.map(({ oficio, lugar, tiempo, tareas, i }) => {
                const que = [oficio, lugar].filter(Boolean).join(", ");
                return (
                  <Pila key={i} espacio="chico">
                    <Parrafo tono="rotulo">{que}</Parrafo>
                    {tiempo ? <Parrafo tono="suave">{tiempo}</Parrafo> : null}
                    {tareas.length > 0 ? <ListaDePuntos puntos={tareas} /> : null}
                    <FilaDeBotones>
                      {corregir(que, { que: "oficio", trabajo: i })}
                      <Boton
                        intent="discreto"
                        icono={<IconoBasura />}
                        aria-label={texto("talento.cv.revisa.quitar_que", { que })}
                        onClick={() => quitar(i)}
                      >
                        {texto("talento.cv.oficio.quitar")}
                      </Boton>
                    </FilaDeBotones>
                  </Pila>
                );
              })}
            </Apartado>
          ) : null}
          {doc.primerTrabajo.length > 0
            ? parte(
                rotulos.sabeHacer,
                { que: "hecho", hecho: CODIGOS_DE_PRIMER_TRABAJO[0] },
                <ListaDePuntos puntos={doc.primerTrabajo} />,
              )
            : null}
          {doc.estudios
            ? parte(rotulos.estudios, { que: "estudios" }, <Parrafo>{doc.estudios}</Parrafo>)
            : null}
          {faltan.length > 0 ? (
            <Apartado titulo={texto("talento.cv.revisa.agregar")} nivel={3}>
              {faltan.map(({ que, alTocar }) => (
                <Boton key={que} intent="discreto" icono={<IconoMas />} onClick={alTocar}>
                  {que}
                </Boton>
              ))}
            </Apartado>
          ) : null}
        </Tarjeta>
        <FilaDeBotones>
          <Boton type="submit" intent="principal">
            {texto("talento.cv.revisa.seguir")}
          </Boton>
          {/* Para cambiar la primera respuesta: quien siguió con uno guardado no pasó por las preguntas. */}
          <Boton onClick={() => el.ir({ que: "antes" })}>
            {texto("talento.cv.revisa.repasar")}
          </Boton>
        </FilaDeBotones>
      </Formulario>
    </>
  );
}
