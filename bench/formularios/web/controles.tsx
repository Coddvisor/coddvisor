// Los controles del navegador: el mismo contrato que los del teléfono,
// dibujados con HTML. No son los del sistema (esos están en paquetes/ui-web):
// siguen su forma (la etiqueta asociada, la ayuda y el error leídos con el
// campo, lo inválido marcado) y son lo mínimo para llenar, tocar y medir.
import { type ReactNode, useId, useLayoutEffect } from "react";
import type {
  Controles,
  PropsDeAreaDeTexto,
  PropsDeCampoDeTexto,
  PropsDeCasilla,
  PropsDeGrupoDeCasillas,
  PropsDeUnaDeVarias,
} from "../comun/controles.ts";
import {
  contarDibujo,
  gastarCarga,
  llegoUnaTecla,
  seDibujo,
  terminoElManejador,
} from "../comun/medicion.ts";

function useDescripcion(ayuda: string | undefined, error: string | undefined) {
  const id = useId();
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const describe = [idAyuda, idError].filter(Boolean).join(" ") || undefined;
  return { id, idAyuda, idError, describe };
}

function Pie({
  nombre,
  idAyuda,
  ayuda,
  idError,
  error,
}: {
  nombre: string;
  idAyuda: string | undefined;
  ayuda: string | undefined;
  idError: string | undefined;
  error: string | undefined;
}) {
  return (
    <>
      {ayuda ? <p id={idAyuda}>{ayuda}</p> : null}
      {error ? (
        <p id={idError} data-testid={`error-${nombre}`} role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}

function CampoDeTexto(p: PropsDeCampoDeTexto) {
  contarDibujo(`campo:${p.nombre}`);
  useLayoutEffect(() => {
    seDibujo(p.nombre);
  });
  const d = useDescripcion(p.ayuda, p.error);
  return (
    <div className="campo">
      <label htmlFor={d.id}>{p.etiqueta}</label>
      <input
        type="text"
        id={d.id}
        name={p.nombre}
        data-testid={`campo-${p.nombre}`}
        value={p.valor}
        onChange={(e) => {
          llegoUnaTecla(p.nombre, e.timeStamp);
          gastarCarga();
          p.alCambiar(e.currentTarget.value);
          terminoElManejador();
        }}
        onBlur={p.alSalir}
        inputMode={p.inputMode}
        autoComplete={p.autoComplete}
        enterKeyHint={p.enterKeyHint}
        aria-describedby={d.describe}
        aria-invalid={p.error ? true : undefined}
      />
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} idAyuda={d.idAyuda} idError={d.idError} />
    </div>
  );
}

function AreaDeTexto(p: PropsDeAreaDeTexto) {
  contarDibujo(`campo:${p.nombre}`);
  useLayoutEffect(() => {
    seDibujo(p.nombre);
  });
  const d = useDescripcion(p.ayuda, p.error);
  return (
    <div className="campo">
      <label htmlFor={d.id}>{p.etiqueta}</label>
      <textarea
        rows={3}
        id={d.id}
        name={p.nombre}
        data-testid={`campo-${p.nombre}`}
        value={p.valor}
        onChange={(e) => {
          llegoUnaTecla(p.nombre, e.timeStamp);
          gastarCarga();
          p.alCambiar(e.currentTarget.value);
          terminoElManejador();
        }}
        onBlur={p.alSalir}
        aria-describedby={d.describe}
        aria-invalid={p.error ? true : undefined}
      />
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} idAyuda={d.idAyuda} idError={d.idError} />
    </div>
  );
}

function Selector(p: PropsDeUnaDeVarias) {
  contarDibujo(`campo:${p.nombre}`);
  const d = useDescripcion(p.ayuda, p.error);
  return (
    <div className="campo">
      <label htmlFor={d.id}>{p.etiqueta}</label>
      <select
        id={d.id}
        name={p.nombre}
        data-testid={`campo-${p.nombre}`}
        value={p.valor}
        onChange={(e) => p.alCambiar(e.currentTarget.value)}
        aria-describedby={d.describe}
        aria-invalid={p.error ? true : undefined}
      >
        <option value="" />
        {p.opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} idAyuda={d.idAyuda} idError={d.idError} />
    </div>
  );
}

function Grupo({
  p,
  children,
}: {
  p: PropsDeUnaDeVarias | PropsDeGrupoDeCasillas;
  children: (id: string) => ReactNode;
}) {
  const d = useDescripcion(p.ayuda, p.error);
  return (
    <fieldset className="campo" aria-describedby={d.describe}>
      <legend>{p.etiqueta}</legend>
      {children(d.id)}
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} idAyuda={d.idAyuda} idError={d.idError} />
    </fieldset>
  );
}

function Eleccion(p: PropsDeUnaDeVarias) {
  contarDibujo(`campo:${p.nombre}`);
  return (
    <Grupo p={p}>
      {(id) =>
        p.opciones.map((o) => (
          <label key={o.valor} htmlFor={`${id}-${o.valor}`} className="opcion">
            <input
              type="radio"
              id={`${id}-${o.valor}`}
              name={p.nombre}
              data-testid={`campo-${p.nombre}-${o.valor}`}
              value={o.valor}
              checked={p.valor === o.valor}
              onChange={() => p.alCambiar(o.valor)}
              aria-invalid={p.error ? true : undefined}
            />
            {o.texto}
          </label>
        ))
      }
    </Grupo>
  );
}

function GrupoDeCasillas(p: PropsDeGrupoDeCasillas) {
  contarDibujo(`campo:${p.nombre}`);
  return (
    <Grupo p={p}>
      {(id) =>
        p.opciones.map((o) => {
          const marcada = p.valores.includes(o.valor);
          return (
            <label key={o.valor} htmlFor={`${id}-${o.valor}`} className="opcion">
              <input
                type="checkbox"
                id={`${id}-${o.valor}`}
                name={p.nombre}
                data-testid={`campo-${p.nombre}-${o.valor}`}
                value={o.valor}
                checked={marcada}
                onChange={() =>
                  p.alCambiar(
                    marcada ? p.valores.filter((v) => v !== o.valor) : [...p.valores, o.valor],
                  )
                }
                aria-invalid={p.error ? true : undefined}
              />
              {o.texto}
            </label>
          );
        })
      }
    </Grupo>
  );
}

function Casilla(p: PropsDeCasilla) {
  contarDibujo(`campo:${p.nombre}`);
  const d = useDescripcion(p.ayuda, p.error);
  return (
    <div className="campo">
      <label htmlFor={d.id} className="opcion">
        <input
          type="checkbox"
          id={d.id}
          name={p.nombre}
          data-testid={`campo-${p.nombre}`}
          checked={p.marcada}
          onChange={(e) => p.alCambiar(e.currentTarget.checked)}
          aria-describedby={d.describe}
          aria-invalid={p.error ? true : undefined}
        />
        {p.etiqueta}
      </label>
      <Pie nombre={p.nombre} ayuda={p.ayuda} error={p.error} idAyuda={d.idAyuda} idError={d.idError} />
    </div>
  );
}

export const controles: Controles = {
  CampoDeTexto,
  AreaDeTexto,
  Selector,
  Eleccion,
  GrupoDeCasillas,
  Casilla,
  Formulario: ({ alEnviar, children }) => (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        alEnviar();
      }}
    >
      {children}
    </form>
  ),
  // El botón envía el formulario: no hace falta su propio aviso.
  BotonDeEnviar: ({ texto }) => (
    <button type="submit" data-testid="enviar">
      {texto}
    </button>
  ),
  Aviso: ({ texto }) => (
    <p data-testid="aviso" role="alert">
      {texto}
    </p>
  ),
};
