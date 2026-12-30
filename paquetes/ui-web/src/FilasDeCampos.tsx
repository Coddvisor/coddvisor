// Filas de campos que se suman y se quitan (EX-08, EX-18, R45): los trabajos anteriores de una persona. Cada
// fila es un grupo con su nombre, así el lector de pantalla dice de cuál es cada campo. Al sumar, el foco va
// al primer campo de la fila nueva; al quitar, a la que sigue. En su máximo no ofrece otra y dice por qué.
import { filasDeCampos } from "@coddvisor/ui-recetas";
import { type ReactNode, useEffect, useRef } from "react";
import { QUITAR, useFocoAlQuitar } from "./al-quitar.ts";
import { Boton } from "./Boton.tsx";
import { FilaDeBotones } from "./Composicion.tsx";
import { IconoMas, IconoQuitar } from "./Iconos.tsx";

export interface FilaDeCampos {
  readonly clave: string;
  /** El nombre de la fila: «Trabajo 1». */
  readonly nombre: string;
  readonly campos: ReactNode;
}

export interface PropsDeFilasDeCampos {
  readonly filas: readonly FilaDeCampos[];
  readonly alSumar: () => void;
  readonly alQuitar: (clave: string) => void;
  readonly sumar: string;
  /** La palabra de cada botón: «Quitar». Se oye con el nombre de su fila. */
  readonly quitar: string;
  readonly maximo?: number | undefined;
  /** Qué se lee cuando ya están todas las que caben. */
  readonly completo?: ReactNode;
}

export function FilasDeCampos({
  filas,
  alSumar,
  alQuitar,
  sumar,
  quitar,
  maximo,
  completo,
}: PropsDeFilasDeCampos) {
  const s = filasDeCampos();
  const caja = useRef<HTMLUListElement>(null);
  const botonDeSumar = useRef<HTMLButtonElement>(null);
  const anotar = useFocoAlQuitar(caja, botonDeSumar);
  const sumo = useRef(false);
  useEffect(() => {
    if (!sumo.current) return;
    sumo.current = false;
    caja.current?.lastElementChild?.querySelector<HTMLElement>("select, input, textarea")?.focus();
  });
  const cabeOtra = maximo === undefined || filas.length < maximo;
  return (
    <>
      <ul ref={caja} className={s.raiz()}>
        {filas.map((f, i) => (
          <li key={f.clave} className={s.fila()}>
            <fieldset className={s.grupo()}>
              <legend className={s.nombre()}>{f.nombre}</legend>
              <div className={s.campos()}>{f.campos}</div>
              <Boton
                intent="discreto"
                icono={<IconoQuitar />}
                aria-label={`${quitar}: ${f.nombre}`}
                {...{ [QUITAR]: "" }}
                onClick={() => {
                  anotar(i);
                  alQuitar(f.clave);
                }}
              >
                {quitar}
              </Boton>
            </fieldset>
          </li>
        ))}
      </ul>
      {cabeOtra ? (
        <FilaDeBotones>
          <Boton
            ref={botonDeSumar}
            intent="secundario"
            icono={<IconoMas />}
            onClick={() => {
              sumo.current = true;
              alSumar();
            }}
          >
            {sumar}
          </Boton>
        </FilaDeBotones>
      ) : null}
      <p role="status" className={cabeOtra ? s.seOye() : s.alcance()}>
        {cabeOtra ? null : completo}
      </p>
    </>
  );
}
