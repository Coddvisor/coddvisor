// Lo que se ve en el Inicio del negocio (RF-TAL-58, R51): el saludo, los dos accesos, las cifras y «Por resolver», con
// un renglón y un botón por cosa (EX-07, EX-15). Todo lo cuenta el servidor en un solo pedido; aquí solo se escribe.
// Lo que a la persona no le toca ver llega vacío y no se dibuja: nunca un cero (RF-TAL-18). Baja aparte: la ruta y lo
// que carga están en inicio-del-negocio.tsx (RF-TAL-27).
import type { InicioDelNegocio, PublicacionesDelMes } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { existe, texto } from "@coddvisor/textos/negocio";
import {
  Accesos,
  BandaDeCifras,
  BarraDeAvance,
  Cifra,
  type CifraDeLaBanda,
  DosColumnas,
  Encabezado,
  IconoAlerta,
  IconoBandeja,
  IconoCorrecto,
  IconoMaletin,
  IconoMas,
  IconoMensaje,
  IconoReloj,
  IconoUsuarios,
  ListaDeTareas,
  Parrafo,
  Pastilla,
  Pila,
  type TareaPorHacer,
  Tarjeta,
  Titulo,
  Vacio,
} from "@coddvisor/ui-web";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { diasDesde, fecha, momento, numero } from "../formato.ts";
import { zonaDelDia } from "../pais.ts";
import { usoDelPlan, VerPlanes } from "../piezas/uso-del-plan.tsx";
import { claveSegunCantidad } from "../plural.ts";
import { horasDelSaludo, saludo } from "../saludo.ts";

export interface LoCargadoDelInicio {
  /** El nombre de la cuenta. */
  readonly nombre: string;
  readonly negocio: MiNegocio;
  /** Si publica avisos en algún local. */
  readonly publica: boolean;
  readonly inicio: InicioDelNegocio;
  /** Lo que usó de su plan (RF-TAL-62), o null si no publica o no se pudo leer: no se inventa un cero. */
  readonly uso: PublicacionesDelMes | null;
}

/** Una frase que cambia con la cantidad: «1 persona…» o «{n} personas…». */
const segun = (n: number, una: string, varias: string): string =>
  texto(claveSegunCantidad(n, { una, varias }), { n: numero(n) });

/**
 * Las postulaciones de un aviso o, si ninguno se publicó, Mis avisos. «Revisar postulantes» va directo al aviso que
 * eligió el servidor, con el mismo orden que usa «Postulantes» del menú: pasar por esa página costaría otro pedido.
 */
const aPostulantes = (id: string | null): string =>
  id === null ? "/avisos" : `/avisos/${id}/postulaciones`;

type PorResolver = InicioDelNegocio["porResolver"]["filas"][number];

/** Hasta cuándo conviene responder; o, si esos días ya pasaron, desde cuándo espera la primera (RF-TAL-15). */
function plazo(f: PorResolver & { tipo: "esperan" }): string {
  const { puesto } = f;
  if (f.hasta === null) {
    const sola = claveSegunCantidad(f.cuantas, { una: "una", varias: "varias" }) === "una";
    if (claveSegunCantidad(f.dias, { una: "una", varias: "varias" }) === "una")
      return texto(
        sola
          ? "talento.inicio_del_negocio.espera_desde.una_un_dia"
          : "talento.inicio_del_negocio.espera_desde.varias_un_dia",
        { puesto },
      );
    return texto(
      sola
        ? "talento.inicio_del_negocio.espera_desde.una"
        : "talento.inicio_del_negocio.espera_desde.varias",
      { puesto, dias: numero(f.dias) },
    );
  }
  if (diasDesde(f.hasta, f.zonaHoraria) === 0)
    return texto("talento.inicio_del_negocio.responda_hoy", { puesto: f.puesto });
  return texto("talento.inicio_del_negocio.responda_hasta", {
    puesto: f.puesto,
    fecha: fecha(f.hasta, f.zonaHoraria),
  });
}

/** Cuándo vence, contado por el calendario de su local (RF-TAL-51). */
function vence({ puesto, diasParaVencer: n }: PorResolver & { tipo: "por_vencer" }): string {
  if (n === 0) return texto("talento.inicio_del_negocio.vence_hoy", { puesto });
  if (n === 1) return texto("talento.inicio_del_negocio.vence_manana", { puesto });
  return texto("talento.inicio_del_negocio.vence_en", { puesto, n: numero(n) });
}

/** Qué pasa, su detalle, su ícono y a dónde lleva su botón. */
function loQuePasa(f: PorResolver) {
  const alAviso = {
    boton: "talento.inicio_del_negocio.abrir_aviso",
    href: `/avisos/${f.avisoId}`,
    apura: true,
  };
  switch (f.tipo) {
    case "pausado":
      return {
        ...alAviso,
        icono: <IconoAlerta />,
        titulo: texto("talento.inicio_del_negocio.pausado", { puesto: f.puesto }),
        detalle: texto("talento.inicio_del_negocio.pausado_texto"),
      };
    case "no_publicado": {
      const motivo = `talento.motivos_del_equipo.${f.motivo}`;
      return {
        ...alAviso,
        icono: <IconoAlerta />,
        titulo: texto("talento.inicio_del_negocio.no_publicado", { puesto: f.puesto }),
        detalle:
          f.motivo !== null && existe(motivo)
            ? texto("talento.inicio_del_negocio.no_publicado_texto", { motivo: texto(motivo) })
            : texto("talento.inicio_del_negocio.no_publicado_sin_motivo"),
      };
    }
    case "esperan":
      return {
        boton: "talento.inicio_del_negocio.responder",
        href: aPostulantes(f.avisoId),
        apura: true,
        icono: <IconoBandeja />,
        titulo: segun(
          f.cuantas,
          "talento.inicio_del_negocio.esperan.una",
          "talento.inicio_del_negocio.esperan.varias",
        ),
        detalle: plazo(f),
      };
    case "escribieron":
      return {
        // La lista no dice todavía quién escribió: el botón promete solo lo que abre.
        boton: "talento.inicio_del_negocio.responder",
        href: aPostulantes(f.avisoId),
        apura: false,
        icono: <IconoMensaje />,
        titulo: segun(
          f.cuantas,
          "talento.inicio_del_negocio.escribieron.una",
          "talento.inicio_del_negocio.escribieron.varias",
        ),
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
        {texto(t.boton)}
      </BotonALaPagina>
    ),
  };
}

function cifrasDe({ avisos, revisa }: InicioDelNegocio): CifraDeLaBanda[] {
  const cifras: CifraDeLaBanda[] = [];
  if (avisos)
    cifras.push({
      id: "abiertos",
      rotulo: texto("talento.inicio_del_negocio.abiertos"),
      valor: numero(avisos.abiertos),
      nota: (
        <EnlaceALaPagina to="/avisos">
          {texto("talento.inicio_del_negocio.ver_avisos")}
        </EnlaceALaPagina>
      ),
    });
  if (revisa) {
    const { esperan, entrevistas } = revisa;
    const { proxima } = entrevistas;
    const cuando = proxima ? momento(proxima.iniciaEn, proxima.zonaHoraria) : null;
    cifras.push(
      {
        id: "nuevos",
        rotulo: texto("talento.inicio_del_negocio.nuevos"),
        valor: numero(esperan),
        nota:
          esperan > 0 ? (
            <Pastilla tono="aviso" forma="texto">
              {texto("talento.inicio_del_negocio.por_responder")}
            </Pastilla>
          ) : (
            texto("talento.inicio_del_negocio.sin_nuevos")
          ),
      },
      {
        id: "entrevistas",
        rotulo: segun(
          entrevistas.dias,
          "talento.inicio_del_negocio.entrevistas.una",
          "talento.inicio_del_negocio.entrevistas.varias",
        ),
        valor: numero(entrevistas.cuantas),
        nota:
          cuando === null
            ? texto("talento.inicio_del_negocio.sin_entrevistas")
            : proxima?.primerNombre
              ? texto("talento.inicio_del_negocio.proxima", {
                  cuando,
                  nombre: proxima.primerNombre,
                })
              : texto("talento.inicio_del_negocio.proxima_sin_nombre", { cuando }),
      },
    );
  }
  return cifras;
}

function PorResolverAhora({ negocio, inicio }: Pick<LoCargadoDelInicio, "negocio" | "inicio">) {
  const { filas, total } = inicio.porResolver;
  const faltan = total - filas.length;
  return (
    <Pila>
      <Titulo nivel={2}>{texto("talento.inicio_del_negocio.por_resolver")}</Titulo>
      {filas.length > 0 ? (
        <ListaDeTareas
          nombre={texto("talento.inicio_del_negocio.por_resolver")}
          tareas={filas.map((f) => tareaDe(f, negocio.locales))}
        />
      ) : (
        <Vacio
          nivel={3}
          icono={<IconoCorrecto />}
          titulo={texto("talento.inicio_del_negocio.nada_por_resolver")}
        />
      )}
      {faltan > 0 ? (
        <Parrafo>
          <EnlaceALaPagina to="/avisos">
            {segun(
              faltan,
              "talento.inicio_del_negocio.hay_mas.una",
              "talento.inicio_del_negocio.hay_mas.varias",
            )}
          </EnlaceALaPagina>
        </Parrafo>
      ) : null}
    </Pila>
  );
}

/** Sin nada que contar: quien publica aprende a empezar; a quien no, se le dice qué verá aquí (EX-14). */
function SinNadaQueContar({ publica, inicio }: Pick<LoCargadoDelInicio, "publica" | "inicio">) {
  if (inicio.avisos === null && (publica || inicio.revisa))
    return (
      <Vacio
        icono={<IconoMaletin />}
        titulo={texto("talento.inicio_del_negocio.sin_locales_titulo")}
        detalle={texto("talento.inicio_del_negocio.sin_locales_texto")}
      >
        <BotonALaPagina to="/negocio" intent="secundario" ancho="completo">
          {texto("talento.negocio.titulo")}
        </BotonALaPagina>
      </Vacio>
    );
  if (inicio.avisos === null)
    return (
      <Vacio
        icono={<IconoUsuarios />}
        titulo={texto("talento.inicio_del_negocio.sin_papel_titulo")}
        detalle={texto("talento.inicio_del_negocio.sin_papel_texto")}
      >
        <BotonALaPagina to="/negocio" intent="secundario" ancho="completo">
          {texto("talento.negocio.titulo")}
        </BotonALaPagina>
      </Vacio>
    );
  return (
    <Vacio
      icono={<IconoMaletin />}
      titulo={texto(
        publica ? "talento.inicio_del_negocio.sin_avisos_titulo" : "talento.avisos.vacio_titulo",
      )}
      detalle={texto(
        !publica
          ? "talento.inicio_del_negocio.sin_avisos_sin_publicar"
          : inicio.revisa
            ? "talento.inicio_del_negocio.sin_avisos_texto"
            : "talento.inicio_del_negocio.sin_avisos_solo_publica",
      )}
    >
      {publica ? (
        <BotonALaPagina to="/avisos/nuevo" intent="principal" ancho="completo">
          {texto("talento.avisos.nuevo")}
        </BotonALaPagina>
      ) : null}
    </Vacio>
  );
}

export function LoDelInicio({ nombre, negocio, publica, inicio, uso }: LoCargadoDelInicio) {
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
        titulo={texto("talento.inicio_del_negocio.titulo")}
        pregunta={saludo({ nombre, zona, horas: horasDelSaludo() })}
        bajada={
          distrito
            ? texto("talento.inicio_del_negocio.donde_y_cuando_con_distrito", { ...hoy, distrito })
            : texto("talento.inicio_del_negocio.donde_y_cuando", hoy)
        }
      />
      {avisos?.hay ? (
        <>
          <Accesos
            nombre={texto("talento.inicio_del_negocio.accesos")}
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
                      titulo: texto("talento.inicio_del_negocio.revisar"),
                      detalle:
                        revisa.esperan > 0
                          ? segun(
                              revisa.esperan,
                              "talento.inicio_del_negocio.esperan_respuesta.una",
                              "talento.inicio_del_negocio.esperan_respuesta.varias",
                            )
                          : // Si queda algo por resolver, no se dice que está al día.
                            inicio.porResolver.total > 0
                            ? undefined
                            : texto("talento.inicio_del_negocio.al_dia"),
                      href: aPostulantes(revisa.avisoQueLleva),
                      icono: <IconoBandeja />,
                    },
                  ]
                : []
            }
          />
          <BandaDeCifras
            nombre={texto("talento.inicio_del_negocio.cifras")}
            cifras={cifrasDe(inicio)}
          />
          {postularon > 0 ? (
            <DosColumnas
              nombreDelLado={texto("talento.inicio_del_negocio.lograron")}
              lado={
                <Tarjeta titulo={texto("talento.inicio_del_negocio.lograron")}>
                  <Cifra
                    tamano="mediana"
                    numero={numero(postularon)}
                    unidad={texto(
                      claveSegunCantidad(postularon, {
                        una: "talento.inicio_del_negocio.postularon.una",
                        varias: "talento.inicio_del_negocio.postularon.varias",
                      }),
                    )}
                  />
                  {uso && uso.delMes > 0 ? (
                    <BarraDeAvance valor={uso.usadas} maximo={uso.delMes}>
                      {usoDelPlan(uso)} <VerPlanes />
                    </BarraDeAvance>
                  ) : null}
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
        <>
          {/* Una entrevista ya acordada se dice siempre, también si su aviso ya no se cuenta. */}
          {revisa && revisa.entrevistas.cuantas > 0 ? (
            <BandaDeCifras
              nombre={texto("talento.inicio_del_negocio.cifras")}
              cifras={cifrasDe(inicio)}
            />
          ) : null}
          <SinNadaQueContar publica={publica} inicio={inicio} />
        </>
      )}
    </>
  );
}
