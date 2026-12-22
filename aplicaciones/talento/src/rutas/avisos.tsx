// Mis avisos (RF-TAL-03 a 06): los avisos del negocio activo, con su estado y,
// si el equipo no lo publicó o el RUC lo pausó, qué hacer. Sin sesión, a entrar.
// Solo los de los locales donde la cuenta publica o revisa (RF-TAL-18): publicar
// se ofrece si su rol lo deja, y su equipo está en el menú del negocio (menu.ts); si ya no es parte del negocio, se dice.
import type { Aviso, MisAvisos } from "@coddvisor/empleo/contratos";
import type { MiNegocio, MisPermisos } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import {
  Encabezado,
  IconoMaletin,
  IconoOpciones,
  Menu,
  Parrafo,
  Pastilla,
  Pila,
  Tabla,
  Vacio,
} from "@coddvisor/ui-web";
import { createRoute, redirect } from "@tanstack/react-router";
import { pedir } from "../cliente.ts";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { dia } from "../formato.ts";
import {
  misPermisos,
  PUBLICAR_AVISOS,
  puede,
  REVISAR_POSTULANTES,
  sinNegocio,
} from "../negocio.ts";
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

/** Los avisos que ya salieron a la vista: pueden tener quienes postulan. */
export const CON_POSTULACIONES: ReadonlySet<Aviso["situacion"]> = new Set([
  "publicado",
  "pausado",
  "cerrado",
]);

export async function misAvisos(): Promise<readonly Aviso[]> {
  const r = await pedir<MisAvisos>("/api/talento/avisos");
  if (r.ok) return r.datos.avisos;
  if (r.estado === 403) throw redirect({ to: "/entrar" });
  if (r.estado === 404) return sinNegocio();
  throw new Error(r.clave);
}

/** El local de un aviso, si el negocio tiene más de uno: con uno solo no hace falta decirlo. */
export function localDelAviso(locales: MiNegocio["locales"], a: Aviso): string {
  if (locales.length < 2) return "";
  return locales.find((l) => l.id === a.establecimientoId)?.nombre ?? "";
}

/** Lo que el negocio tiene que saber de un aviso que no está a la vista. */
export function notaDelAviso(a: Aviso, publica: boolean): string | null {
  if (a.situacion === "en_revision") return texto("talento.avisos.en_revision_texto");
  // Quien no publica en ese local se entera de lo que pasó, sin pedirle lo que no puede hacer.
  if (a.situacion === "pausado")
    return texto(publica ? "talento.avisos.pausado_texto" : "talento.avisos.pausado_sin_publicar");
  if (a.situacion === "rechazado" && a.motivoDelEquipo)
    return texto(
      publica ? "talento.avisos.rechazado_texto" : "talento.avisos.rechazado_sin_publicar",
      {
        motivo: texto(`talento.motivos_del_equipo.${a.motivoDelEquipo}`),
      },
    );
  return null;
}

/** El tono de cada situación: con él, la pastilla pone su ícono (EX-18). */
const TONOS = {
  borrador: "espera",
  en_revision: "espera",
  publicado: "correcto",
  pausado: "aviso",
  rechazado: "aviso",
  cerrado: "cerrado",
} as const satisfies Record<Aviso["situacion"], string>;

function opciones(a: Aviso, permisos: MisPermisos) {
  return [
    { texto: texto("talento.avisos.abrir"), href: `/avisos/${a.id}` },
    ...(CON_POSTULACIONES.has(a.situacion) &&
    puede(permisos, REVISAR_POSTULANTES, a.establecimientoId)
      ? [{ texto: texto("talento.postulantes.ver"), href: `/avisos/${a.id}/postulaciones` }]
      : []),
  ];
}

function Avisos() {
  const { avisos, permisos, locales } = avisos_.useLoaderData();
  const publica = puede(permisos, PUBLICAR_AVISOS);
  return (
    <>
      <Encabezado
        titulo={texto("talento.avisos.titulo")}
        acciones={
          // Sin avisos, «Publicar» es el primer paso de la pantalla vacía: una sola acción principal (EX-10, EX-14).
          publica && avisos.length > 0 ? (
            <BotonALaPagina to="/avisos/nuevo" intent="principal" ancho="completo">
              {texto("talento.avisos.nuevo")}
            </BotonALaPagina>
          ) : null
        }
      />
      {avisos.length === 0 ? (
        <Vacio
          icono={<IconoMaletin />}
          titulo={texto("talento.avisos.vacio_titulo")}
          detalle={texto(
            // Quien no publica no puede «contar qué puesto busca»: ve los de su local.
            publica ? "talento.avisos.vacio_texto" : "talento.avisos.vacio_sin_publicar",
          )}
        >
          {publica ? (
            <BotonALaPagina to="/avisos/nuevo" intent="principal" ancho="completo">
              {texto("talento.avisos.nuevo")}
            </BotonALaPagina>
          ) : null}
        </Vacio>
      ) : (
        <Tabla
          nombre={texto("talento.avisos.titulo")}
          columnas={[
            { clave: "aviso", titulo: texto("talento.avisos.aviso") },
            { clave: "vence", titulo: texto("talento.avisos.vence"), secundaria: true },
            { clave: "estado", titulo: texto("talento.avisos.estado") },
            {
              clave: "opciones",
              titulo: texto("talento.avisos.columna_opciones"),
              accion: true,
            },
          ]}
          filas={avisos.map((a) => {
            const nota = notaDelAviso(a, puede(permisos, PUBLICAR_AVISOS, a.establecimientoId));
            const local = localDelAviso(locales, a);
            return {
              id: a.id,
              nota: nota ? <Parrafo tono="suave">{nota}</Parrafo> : null,
              celdas: {
                aviso: (
                  <Pila espacio="chico">
                    <EnlaceALaPagina to="/avisos/$id" params={{ id: a.id }}>
                      {a.puesto}
                    </EnlaceALaPagina>
                    {local ? <Parrafo tono="suave">{local}</Parrafo> : null}
                  </Pila>
                ),
                vence:
                  a.venceEn && a.situacion === "publicado" ? (
                    dia(a.venceEn)
                  ) : (
                    <Parrafo tono="suave">{texto("talento.avisos.sin_fecha")}</Parrafo>
                  ),
                estado: (
                  <Pastilla tono={TONOS[a.situacion]}>{texto(SITUACIONES[a.situacion])}</Pastilla>
                ),
                opciones: (
                  <Menu
                    etiqueta={texto("talento.avisos.opciones", { puesto: a.puesto })}
                    boton={<IconoOpciones />}
                    grupos={[opciones(a, permisos)]}
                  />
                ),
              },
            };
          })}
        />
      )}
    </>
  );
}

const avisos_ = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "ancha" },
  loader: async () => {
    const avisos = await misAvisos();
    // Sin los nombres de los locales, la lista se ve igual, solo que sin decirlos.
    const [permisos, negocio] = await Promise.all([
      misPermisos(),
      pedir<MiNegocio>("/api/negocio"),
    ]);
    return { avisos, permisos, locales: negocio.ok ? negocio.datos.locales : [] };
  },
  component: Avisos,
});

export { avisos_ as avisos };
