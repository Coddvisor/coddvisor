// Mis avisos (RF-TAL-03 a 06): los avisos del negocio activo, con su estado y,
// si el equipo no lo publicó o el RUC lo pausó, qué hacer. Sin sesión, a entrar.
import type { Aviso, MisAvisos } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { ListaDeDatos, Parrafo, Tarjeta, Titulo } from "@coddvisor/ui-web";
import { createRoute, redirect } from "@tanstack/react-router";
import { pedir } from "../api.ts";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { fecha } from "../formato.ts";
import { raiz } from "./raiz.tsx";

/** El nombre de cada situación del aviso, en el catálogo. */
export const SITUACIONES: Readonly<Record<Aviso["situacion"], string>> = {
  borrador: "talento.situaciones.borrador",
  en_revision: "talento.situaciones.en_revision",
  publicado: "talento.situaciones.publicado",
  pausado: "talento.situaciones.pausado",
  rechazado: "talento.situaciones.rechazado",
  cerrado: "talento.situaciones.cerrado",
};

export async function misAvisos(): Promise<readonly Aviso[]> {
  const r = await pedir<MisAvisos>("/api/talento/avisos");
  if (r.ok) return r.datos.avisos;
  if (r.estado === 403) throw redirect({ to: "/entrar" });
  if (r.estado === 404) throw redirect({ to: "/cuenta" });
  throw new Error(r.clave);
}

/** Lo que el negocio tiene que saber de un aviso que no está a la vista. */
export function notaDelAviso(a: Aviso): string | null {
  if (a.situacion === "en_revision") return texto("talento.avisos.en_revision_texto");
  if (a.situacion === "pausado") return texto("talento.avisos.pausado_texto");
  if (a.situacion === "rechazado" && a.motivoDelEquipo)
    return texto("talento.avisos.rechazado_texto", {
      motivo: texto(`talento.motivos_del_equipo.${a.motivoDelEquipo}`),
    });
  return null;
}

function Avisos() {
  const avisos = avisos_.useLoaderData();
  return (
    <>
      <Titulo>{texto("talento.avisos.titulo")}</Titulo>
      <BotonALaPagina to="/avisos/nuevo" intent="principal" ancho="completo">
        {texto("talento.avisos.nuevo")}
      </BotonALaPagina>
      {avisos.length === 0 ? (
        <Tarjeta>
          <Titulo nivel={2}>{texto("talento.avisos.vacio_titulo")}</Titulo>
          <Parrafo>{texto("talento.avisos.vacio_texto")}</Parrafo>
        </Tarjeta>
      ) : (
        avisos.map((a) => {
          const nota = notaDelAviso(a);
          return (
            <Tarjeta key={a.id} titulo={a.puesto}>
              <ListaDeDatos
                datos={[
                  {
                    etiqueta: texto("talento.avisos.estado"),
                    valor: texto(SITUACIONES[a.situacion]),
                  },
                  ...(a.venceEn && a.situacion === "publicado"
                    ? [{ etiqueta: texto("talento.avisos.vence"), valor: fecha(a.venceEn) }]
                    : []),
                ]}
              />
              {nota ? <Parrafo tono="suave">{nota}</Parrafo> : null}
              <EnlaceALaPagina to="/avisos/$id" params={{ id: a.id }}>
                {texto("talento.avisos.abrir")}
              </EnlaceALaPagina>
            </Tarjeta>
          );
        })
      )}
    </>
  );
}

const avisos_ = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos",
  loader: misAvisos,
  component: Avisos,
});

export { avisos_ as avisos };
