// El formulario sin librería: la referencia. Todo lo escrito vive en un solo
// estado del formulario, así que cada tecla vuelve a dibujar el formulario
// entero. Sirve para saber cuánto pesa la app sin ninguna librería y cuánto
// ahorra cada una.
import { useState } from "react";
import type { Controles, PropsDeFormulario } from "./controles.ts";
import { CAMPOS, type CampoDefinido, TEXTOS_DEL_FORMULARIO } from "./definicion.ts";
import { type Escrito, esquema, type NombreDeCampo, VACIO } from "./esquema.ts";
import { contarDibujo } from "./medicion.ts";
import { opcionesConTexto, texto, textoDelError } from "./textos.ts";

type Errores = Partial<Record<NombreDeCampo, string>>;

function revisar(escrito: Escrito) {
  const resultado = esquema.safeParse(escrito);
  if (resultado.success) return { errores: {} as Errores, enviado: resultado.data };
  const errores: Errores = {};
  for (const falla of resultado.error.issues) {
    const campo = falla.path[0] as NombreDeCampo;
    // Queda el primer error de cada campo.
    errores[campo] ??= falla.message;
  }
  return { errores, enviado: null };
}

export function crearFormularioAMano(c: Controles) {
  return function FormularioAMano({ validar, alEnviar }: PropsDeFormulario) {
    contarDibujo("formulario");
    const [escrito, setEscrito] = useState<Escrito>(VACIO);
    const [errores, setErrores] = useState<Errores>({});
    const [intento, setIntento] = useState(false);

    function cambiar<N extends NombreDeCampo>(nombre: N, valor: Escrito[N]) {
      const nuevo = { ...escrito, [nombre]: valor };
      setEscrito(nuevo);
      if (validar === "al-cambiar" || intento) setErrores(revisar(nuevo).errores);
    }

    function enviar() {
      setIntento(true);
      const { errores: fallas, enviado } = revisar(escrito);
      setErrores(fallas);
      if (enviado !== null) alEnviar(enviado);
    }

    function dibujar(campo: CampoDefinido) {
      const comunes = {
        nombre: campo.nombre,
        etiqueta: texto(campo.etiqueta),
        ayuda: campo.ayuda === undefined ? undefined : texto(campo.ayuda),
        error: textoDelError(errores[campo.nombre]),
      };
      switch (campo.tipo) {
        case "texto":
          return (
            <c.CampoDeTexto
              key={campo.nombre}
              {...comunes}
              valor={escrito[campo.nombre]}
              alCambiar={(v) => cambiar(campo.nombre, v)}
              alSalir={() => {}}
              inputMode={campo.inputMode}
              autoComplete={campo.autoComplete}
              enterKeyHint={campo.enterKeyHint}
            />
          );
        case "area":
          return (
            <c.AreaDeTexto
              key={campo.nombre}
              {...comunes}
              valor={escrito[campo.nombre]}
              alCambiar={(v) => cambiar(campo.nombre, v)}
              alSalir={() => {}}
            />
          );
        case "selector":
          return (
            <c.Selector
              key={campo.nombre}
              {...comunes}
              valor={escrito[campo.nombre]}
              alCambiar={(v) => cambiar(campo.nombre, v)}
              opciones={opcionesConTexto(campo.opciones)}
            />
          );
        case "eleccion":
          return (
            <c.Eleccion
              key={campo.nombre}
              {...comunes}
              valor={escrito[campo.nombre]}
              alCambiar={(v) => cambiar(campo.nombre, v)}
              opciones={opcionesConTexto(campo.opciones)}
            />
          );
        case "casillas":
          return (
            <c.GrupoDeCasillas
              key={campo.nombre}
              {...comunes}
              valores={escrito[campo.nombre]}
              alCambiar={(v) => cambiar(campo.nombre, v)}
              opciones={opcionesConTexto(campo.opciones)}
            />
          );
        case "casilla":
          return (
            <c.Casilla
              key={campo.nombre}
              {...comunes}
              marcada={escrito[campo.nombre]}
              alCambiar={(v) => cambiar(campo.nombre, v)}
            />
          );
      }
    }

    return (
      <c.Formulario alEnviar={enviar}>
        {CAMPOS.map(dibujar)}
        {Object.keys(errores).length > 0 ? (
          <c.Aviso texto={texto(TEXTOS_DEL_FORMULARIO.faltan)} />
        ) : null}
        <c.BotonDeEnviar texto={texto(TEXTOS_DEL_FORMULARIO.enviar)} alTocar={enviar} />
      </c.Formulario>
    );
  };
}
