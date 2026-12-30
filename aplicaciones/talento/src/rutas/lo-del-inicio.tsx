// Lo que se ve en el Inicio del negocio (RF-TAL-58, R51): el saludo, los dos accesos, las cifras y «Por resolver», con
// un renglón y un botón por cosa (EX-07, EX-15). Todo lo cuenta el servidor en un solo pedido; aquí solo se escribe.
// Lo que a la persona no le toca ver llega vacío y no se dibuja: nunca un cero (RF-TAL-18). Baja aparte: la ruta y lo
// que carga están en inicio-del-negocio.tsx (RF-TAL-27).
import type { InicioDelNegocio } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { existe, texto } from "@coddvisor/textos/negocio";
import {
  Accesos,
  Apartado,
  BandaDeCifras,
  type CifraDeLaBanda,
  DosColumnas,
  Encabezado,
  IconoAlerta,
  IconoCorrecto,
  IconoMaletin,
  IconoMas,
  IconoMensaje,
  IconoReloj,
  IconoUsuarios,
  ListaDeTareas,
  Parrafo,
  Pastilla,
  type TareaPorHacer,
  Tarjeta,
  Vacio,
} from "@coddvisor/ui-web";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { diasDesde, fecha, momento, numero } from "../formato.ts";
import { zonaDelDia } from "../pais.ts";
import { claveSegunCantidad } from "../plural.ts";
import { horasDelSaludo, saludo } from "../saludo.ts";

const CLAVE = "talento.inicio_del_negocio";

export interface LoCargadoDelInicio {
  /** El nombre de la cuenta. */
  readonly nombre: string;
  readonly negocio: MiNegocio;
  /** Si publica avisos en algún local. */
  readonly publica: boolean;
  readonly inicio: InicioDelNegocio;
}

/** Una frase que cambia con la cantidad: «1 persona…» o «{n} personas…». */
const segun = (n: number, cual: string, datos: Readonly<Record<string, string>> = {}): string =>
  texto(claveSegunCantidad(n, { una: `${CLAVE}.${cual}.una`, varias: `${CLAVE}.${cual}.varias` }), {
    n: numero(n),
    ...datos,
  });

/** Las postulaciones de un aviso o, si ninguno se publicó, Mis avisos. */
const aPostulantes = (id: string | null): string =>
  id === null ? "/avisos" : `/avisos/${id}/postulaciones`;

type PorResolver = InicioDelNegocio["porResolver"]["filas"][number];

/** Hasta cuándo conviene responder; o, si esos días ya pasaron, desde cuándo espera la primera (RF-TAL-15). */
function plazo(f: PorResolver & { tipo: "esperan" }): string {
  if (f.hasta === null) {
    const cual = claveSegunCantidad(f.cuantas, { una: "una", varias: "varias" });
    const deUnDia = claveSegunCantidad(f.dias, { una: "_un_dia", varias: "" });
    return texto(`${CLAVE}.espera_desde.${cual}${deUnDia}`, {
      puesto: f.puesto,
      ...(deUnDia ? {} : { dias: numero(f.dias) }),
    });
  }
  if (diasDesde(f.hasta, f.zonaHoraria) === 0)
    return texto(`${CLAVE}.responda_hoy`, { puesto: f.puesto });
  return texto(`${CLAVE}.responda_hasta`, {
    puesto: f.puesto,
    fecha: fecha(f.hasta, f.zonaHoraria),
  });
}

/** Cuándo vence, contado por el calendario de su local (RF-TAL-51). */
function vence({ puesto, diasParaVencer: n }: PorResolver & { tipo: "por_vencer" }): string {
  if (n === 0) return texto(`${CLAVE}.vence_hoy`, { puesto });
  if (n === 1) return texto(`${CLAVE}.vence_manana`, { puesto });
  return texto(`${CLAVE}.vence_en`, { puesto, n: numero(n) });
}

/** Qué pasa, su detalle, su ícono y a dónde lleva su botón. */
function loQuePasa(f: PorResolver) {
  const alAviso = { boton: "abrir_aviso", href: `/avisos/${f.avisoId}`, apura: true };
  switch (f.tipo) {
    case "pausado":
      return {
        ...alAviso,
        icono: <IconoAlerta />,
        titulo: texto(`${CLAVE}.pausado`, { puesto: f.puesto }),
        detalle: texto("talento.avisos.pausado_texto"),
      };
    case "no_publicado": {
      const motivo = `talento.motivos_del_equipo.${f.motivo}`;
      return {
        ...alAviso,
        icono: <IconoAlerta />,
        titulo: texto(`${CLAVE}.no_publicado`, { puesto: f.puesto }),
        detalle:
          f.motivo !== null && existe(motivo)
            ? texto("talento.avisos.rechazado_texto", { motivo: texto(motivo) })
            : texto(`${CLAVE}.no_publicado_sin_motivo`),
      };
    }
    case "esperan":
      return {
        boton: "responder",
        href: aPostulantes(f.avisoId),
        apura: true,
        icono: <IconoUsuarios />,
        titulo: segun(f.cuantas, "esperan"),
        detalle: plazo(f),
      };
    case "escribieron":
      return {
        boton: "contestar",
        href: aPostulantes(f.avisoId),
        apura: false,
        icono: <IconoMensaje />,
        titulo: segun(f.cuantas, "escribieron"),
        detalle: f.puesto,
      };
    case "por_vencer":
      return { ...alAviso, icono: <IconoReloj />, titulo: vence(f), detalle: null };
  }
}

function tareaDe(f: PorResolver, locales: MiNegocio["locales"]): TareaPorHacer {
  const t = loQuePasa(f);
  // Con un solo local no hace falta decirlo.
  const local =
    locales.length > 1 ? locales.find((l) => l.id === f.establecimientoId)?.nombre : undefined;
  return {
    id: `${f.tipo}-${f.avisoId}`,
    icono: t.icono,
    apura: t.apura,
    titulo: t.titulo,
    detalles: [t.detalle, local].filter((d): d is string => typeof d === "string"),
    accion: (
      <BotonALaPagina to={t.href} intent="secundario">
        {texto(`${CLAVE}.${t.boton}`)}
      </BotonALaPagina>
    ),
  };
}

function cifrasDe({ avisos, revisa }: InicioDelNegocio): CifraDeLaBanda[] {
  const cifras: CifraDeLaBanda[] = [];
  if (avisos)
    cifras.push({
      id: "abiertos",
      rotulo: texto(`${CLAVE}.abiertos`),
      valor: numero(avisos.abiertos),
      nota: <EnlaceALaPagina to="/avisos">{texto(`${CLAVE}.ver_avisos`)}</EnlaceALaPagina>,
    });
  if (revisa) {
    const { esperan, entrevistas } = revisa;
    const { proxima } = entrevistas;
    const cuando = proxima ? momento(proxima.iniciaEn, proxima.zonaHoraria) : null;
    cifras.push(
      {
        id: "nuevos",
        rotulo: texto(`${CLAVE}.nuevos`),
        valor: numero(esperan),
        nota: (
          <Pastilla tono={esperan > 0 ? "aviso" : "correcto"} forma="texto">
            {texto(`${CLAVE}.${esperan > 0 ? "por_responder" : "todo_respondido"}`)}
          </Pastilla>
        ),
      },
      {
        id: "entrevistas",
        rotulo: segun(entrevistas.dias, "entrevistas"),
        valor: numero(entrevistas.cuantas),
        nota:
          cuando === null
            ? texto(`${CLAVE}.sin_entrevistas`)
            : proxima?.primerNombre
              ? texto(`${CLAVE}.proxima`, { cuando, nombre: proxima.primerNombre })
              : cuando,
      },
    );
  }
  return cifras;
}

function PorResolverAhora({ negocio, inicio }: Pick<LoCargadoDelInicio, "negocio" | "inicio">) {
  const { filas, total } = inicio.porResolver;
  const faltan = total - filas.length;
  return (
    <Apartado titulo={texto(`${CLAVE}.por_resolver`)}>
      {filas.length > 0 ? (
        <ListaDeTareas
          nombre={texto(`${CLAVE}.por_resolver`)}
          tareas={filas.map((f) => tareaDe(f, negocio.locales))}
        />
      ) : (
        <Vacio nivel={2} icono={<IconoCorrecto />} titulo={texto(`${CLAVE}.nada_por_resolver`)} />
      )}
      {faltan > 0 ? (
        <Parrafo>
          <EnlaceALaPagina to="/avisos">{segun(faltan, "hay_mas")}</EnlaceALaPagina>
        </Parrafo>
      ) : null}
    </Apartado>
  );
}

/** Sin nada que contar: quien publica aprende a empezar; a quien no, se le dice qué verá aquí (EX-14). */
function SinNadaQueContar({ publica, avisos }: { publica: boolean; avisos: boolean }) {
  if (!avisos)
    return (
      <Vacio
        icono={<IconoUsuarios />}
        titulo={texto(`${CLAVE}.sin_papel_titulo`)}
        detalle={texto(`${CLAVE}.sin_papel_texto`)}
      >
        <BotonALaPagina to="/negocio" intent="secundario" ancho="completo">
          {texto("talento.negocio.titulo")}
        </BotonALaPagina>
      </Vacio>
    );
  return (
    <Vacio
      icono={<IconoMaletin />}
      titulo={texto(publica ? `${CLAVE}.sin_avisos_titulo` : "talento.avisos.vacio_titulo")}
      detalle={texto(`${CLAVE}.${publica ? "sin_avisos_texto" : "sin_avisos_sin_publicar"}`)}
    >
      {publica ? (
        <BotonALaPagina to="/avisos/nuevo" intent="principal" ancho="completo">
          {texto("talento.avisos.nuevo")}
        </BotonALaPagina>
      ) : null}
    </Vacio>
  );
}

export function LoDelInicio({ nombre, negocio, publica, inicio }: LoCargadoDelInicio) {
  const { avisos, revisa } = inicio;
  const zona = inicio.zonaHoraria ?? zonaDelDia();
  const [local] = negocio.locales;
  // Con varios locales no hay un distrito que decir.
  const distrito = negocio.locales.length === 1 ? local?.distrito : null;
  const hoy = { negocio: negocio.nombre, fecha: fecha(new Date().toISOString(), zona) };
  const postularon = revisa?.postularon ?? 0;
  return (
    <>
      <Encabezado
        titulo={texto(`${CLAVE}.titulo`)}
        pregunta={saludo({ nombre, zona, horas: horasDelSaludo() })}
        bajada={
          distrito
            ? texto(`${CLAVE}.donde_y_cuando_con_distrito`, { ...hoy, distrito })
            : texto(`${CLAVE}.donde_y_cuando`, hoy)
        }
      />
      {avisos?.hay ? (
        <>
          <Accesos
            nombre={texto(`${CLAVE}.accesos`)}
            principal={
              publica
                ? {
                    id: "publicar",
                    titulo: texto("talento.avisos.nuevo"),
                    href: "/avisos/nuevo",
                    icono: <IconoMas />,
                  }
                : undefined
            }
            otros={
              revisa
                ? [
                    {
                      id: "revisar",
                      titulo: texto(`${CLAVE}.revisar`),
                      detalle:
                        revisa.esperan > 0
                          ? segun(revisa.esperan, "esperan_respuesta")
                          : texto(`${CLAVE}.al_dia`),
                      href: aPostulantes(revisa.avisoQueLleva),
                      icono: <IconoUsuarios />,
                    },
                  ]
                : []
            }
          />
          <BandaDeCifras nombre={texto(`${CLAVE}.cifras`)} cifras={cifrasDe(inicio)} />
          {postularon > 0 ? (
            <DosColumnas
              nombreDelLado={texto(`${CLAVE}.lograron`)}
              lado={
                <Tarjeta titulo={texto(`${CLAVE}.lograron`)}>
                  <Parrafo>{segun(postularon, "postularon")}</Parrafo>
                </Tarjeta>
              }
            >
              <PorResolverAhora negocio={negocio} inicio={inicio} />
            </DosColumnas>
          ) : (
            <PorResolverAhora negocio={negocio} inicio={inicio} />
          )}
        </>
      ) : (
        <SinNadaQueContar publica={publica} avisos={avisos !== null} />
      )}
    </>
  );
}
