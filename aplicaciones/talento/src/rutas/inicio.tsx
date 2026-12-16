// El inicio: se ve sin cuenta, con los trabajos publicados (RF-TAL-07). Con
// cuenta, lleva a su cuenta; sin ella, a entrar.
import type { Catalogos, ListaPublica } from "@coddvisor/empleo/contratos";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, Boton, ListaDeDatos, Parrafo, Tarjeta, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { useState } from "react";
import { catalogos, nombre } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { frase } from "../formato.ts";
import { conValor, datosDeLasOpciones } from "../piezas/aviso.tsx";
import { PUBLICADO } from "../piezas/tarjeta-de-aviso.tsx";
import { raiz } from "./raiz.tsx";

async function primeraPagina(): Promise<ListaPublica> {
  const r = await pedir<ListaPublica>("/api/talento/publico/avisos");
  if (r.ok) return r.datos;
  throw new Error(r.clave);
}

/** La lista pública, con «Ver más» por cursor. Se usa en el inicio. */
function ListaDeTrabajos({ inicial, cat }: { inicial: ListaPublica; cat: Catalogos }) {
  const [avisos, setAvisos] = useState(inicial.avisos);
  const [siguiente, setSiguiente] = useState(inicial.siguiente);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function mas() {
    if (!siguiente) return;
    setCargando(true);
    const r = await pedir<ListaPublica>(
      `/api/talento/publico/avisos?cursor=${encodeURIComponent(siguiente)}`,
    );
    setCargando(false);
    if (!r.ok) return setError(texto(r.clave));
    setAvisos((a) => [...a, ...r.datos.avisos]);
    setSiguiente(r.datos.siguiente);
  }

  return (
    <>
      <Titulo nivel={2}>{texto("talento.publico.titulo")}</Titulo>
      {avisos.length === 0 ? (
        <Parrafo tono="suave">{texto("talento.publico.vacio")}</Parrafo>
      ) : null}
      {avisos.map((a) => (
        <Tarjeta key={a.id} titulo={a.puesto}>
          <Parrafo tono="suave">{frase(PUBLICADO, a.publicadoEn)}</Parrafo>
          <ListaDeDatos
            datos={conValor([
              { etiqueta: texto("talento.publico.distrito"), valor: a.distrito },
              { etiqueta: texto("talento.publico.oficio"), valor: nombre(cat.oficios, a.oficio) },
              ...datosDeLasOpciones(a.opciones),
            ])}
          />
          <EnlaceALaPagina to="/trabajos/$id" params={{ id: a.id }}>
            {texto("talento.publico.ver")}
          </EnlaceALaPagina>
        </Tarjeta>
      ))}
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {siguiente ? (
        <Boton intent="secundario" ancho="completo" cargando={cargando} onClick={mas}>
          {texto("talento.publico.mas")}
        </Boton>
      ) : null}
    </>
  );
}

function Inicio() {
  const { conCuenta, trabajos, cat } = inicio.useLoaderData();
  return (
    <>
      <Titulo>{texto("talento.inicio.titulo")}</Titulo>
      <Parrafo>{texto("talento.inicio.texto")}</Parrafo>
      {conCuenta ? (
        <BotonALaPagina to="/cuenta" intent="principal" ancho="completo">
          {texto("talento.inicio.ir_a_cuenta")}
        </BotonALaPagina>
      ) : (
        <BotonALaPagina to="/entrar" intent="principal" ancho="completo">
          {texto("talento.inicio.entrar")}
        </BotonALaPagina>
      )}
      {trabajos && cat ? (
        <ListaDeTrabajos inicial={trabajos} cat={cat} />
      ) : (
        <AvisoDeError>{texto("talento.publico.no_carga")}</AvisoDeError>
      )}
    </>
  );
}

export const inicio = createRoute({
  getParentRoute: () => raiz,
  path: "/",
  staticData: { lado: "persona", pestana: "avisos", ancho: "columna" },
  loader: async () => {
    // Si la lista no llega, el inicio igual se ve: entrar no depende de ella.
    const [cuenta, trabajos, cat] = await Promise.all([
      pedir<CuentaActual>("/api/cuenta"),
      primeraPagina().catch(() => null),
      catalogos().catch(() => null),
    ]);
    return { conCuenta: cuenta.ok, trabajos, cat };
  },
  component: Inicio,
});
