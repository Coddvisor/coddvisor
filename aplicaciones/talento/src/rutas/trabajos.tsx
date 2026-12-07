// Lo público de Talento (RF-TAL-07): la lista de trabajos y la ficha de cada
// uno, sin cuenta. La lista no dice qué negocio está detrás ni la dirección;
// la ficha dice su nombre (nunca el de una persona con RUC 10) y la insignia.
import type { Catalogos, FichaPublica, ListaPublica } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, Boton, ListaDeDatos, Parrafo, Tarjeta, Titulo } from "@coddvisor/ui-web";
import { createRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { pedir } from "../api.ts";
import { catalogos, nombre } from "../catalogos.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { fecha } from "../formato.ts";
import { detalleDeOpcion, sueldoDeOpcion } from "../opciones.ts";
import { raiz } from "./raiz.tsx";

type Opciones = ListaPublica["avisos"][number]["opciones"];

function datosDeLasOpciones(opciones: Opciones) {
  return opciones.map((o) => ({
    etiqueta: sueldoDeOpcion(o) ?? "",
    valor: detalleDeOpcion(o) ?? "",
  }));
}

/** Un dato vacío no se muestra: un rótulo sin valor no le dice nada a nadie. */
const conValor = <T extends { valor: string }>(datos: T[]) => datos.filter((d) => d.valor !== "");

export async function primeraPagina(): Promise<ListaPublica> {
  const r = await pedir<ListaPublica>("/api/talento/publico/avisos");
  if (r.ok) return r.datos;
  throw new Error(r.clave);
}

/** La lista pública, con «Ver más» por cursor. Se usa en el inicio. */
export function ListaDeTrabajos({ inicial, cat }: { inicial: ListaPublica; cat: Catalogos }) {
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
          <Parrafo tono="suave">
            {texto("talento.publico.publicado", { fecha: fecha(a.publicadoEn) })}
          </Parrafo>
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

function Ficha() {
  const { ficha: a, cat } = ficha.useLoaderData();
  return (
    <>
      <Titulo>{a.puesto}</Titulo>
      <Parrafo tono="suave">
        {texto("talento.publico.publicado", { fecha: fecha(a.publicadoEn) })}
      </Parrafo>
      {a.rucActivoYHabido ? <Parrafo>{texto("talento.publico.insignia")}</Parrafo> : null}
      <Tarjeta>
        <ListaDeDatos
          datos={conValor([
            {
              etiqueta: texto("talento.publico.negocio"),
              valor: a.nombrePublico ?? texto("talento.publico.negocio_persona"),
            },
            { etiqueta: texto("talento.publico.distrito"), valor: a.distrito },
            { etiqueta: texto("talento.publico.oficio"), valor: nombre(cat.oficios, a.oficio) },
            { etiqueta: texto("talento.publico.tareas"), valor: a.tareas },
            {
              etiqueta: texto("talento.publico.experiencia"),
              valor: texto(
                a.pideExperiencia
                  ? "talento.editor.experiencia_si"
                  : "talento.editor.experiencia_no",
              ),
            },
            ...datosDeLasOpciones(a.opciones),
          ])}
        />
      </Tarjeta>
      <EnlaceALaPagina to="/">{texto("talento.publico.volver")}</EnlaceALaPagina>
    </>
  );
}

export const ficha = createRoute({
  getParentRoute: () => raiz,
  path: "/trabajos/$id",
  loader: async ({ params }) => {
    const [r, cat] = await Promise.all([
      pedir<FichaPublica>(`/api/talento/publico/avisos/${params.id}`),
      catalogos(),
    ]);
    if (!r.ok) {
      if (r.estado === 404) throw notFound();
      throw new Error(r.clave);
    }
    return { ficha: r.datos, cat };
  },
  component: Ficha,
});
