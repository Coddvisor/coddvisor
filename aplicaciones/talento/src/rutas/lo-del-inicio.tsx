// Lo que se ve en el Inicio del negocio (RF-TAL-58, R51): el saludo, los dos accesos, las cifras y «Por resolver», con
// un renglón y un botón por cosa (EX-07, EX-15). Todo lo cuenta el servidor en un solo pedido; aquí solo se escribe.
// Lo que a la persona no le toca ver llega vacío y no se dibuja: nunca un cero (RF-TAL-18). Baja aparte: la ruta y lo
// que carga están en inicio-del-negocio.tsx (RF-TAL-27).
import type { InicioDelNegocio, PorResolver } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/negocio";
import {
  Accesos,
  BandaDeCifras,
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
import { fecha, momento, numero } from "../formato.ts";
import { zonaDelDia } from "../pais.ts";
import { claveSegunCantidad } from "../plural.ts";
import { horasDelSaludo, saludo } from "../saludo.ts";
import { loPorResolver, segun } from "./lo-por-resolver.ts";

export interface LoCargadoDelInicio {
  /** El nombre de la cuenta. */
  readonly nombre: string;
  readonly negocio: MiNegocio;
  /** Si publica avisos en algún local. */
  readonly publica: boolean;
  readonly inicio: InicioDelNegocio;
}

/**
 * Las postulaciones de un aviso o, si ninguno se publicó, Mis avisos. «Revisar postulantes» va directo al aviso que
 * eligió el servidor, con el mismo orden que usa «Postulantes» del menú: pasar por esa página costaría otro pedido.
 */
const aPostulantes = (id: string | null): string =>
  id === null ? "/avisos" : `/avisos/${id}/postulaciones`;

/** El ícono de cada cosa, si apura y qué ofrece su botón. */
const COMO_SE_VE = {
  pausado: { icono: <IconoAlerta />, apura: true, boton: "talento.inicio_del_negocio.abrir_aviso" },
  no_publicado: {
    icono: <IconoAlerta />,
    apura: true,
    boton: "talento.inicio_del_negocio.abrir_aviso",
  },
  esperan: { icono: <IconoBandeja />, apura: true, boton: "talento.inicio_del_negocio.responder" },
  // La lista no dice todavía quién escribió: el botón promete solo lo que abre.
  escribieron: {
    icono: <IconoMensaje />,
    apura: false,
    boton: "talento.inicio_del_negocio.responder",
  },
  por_vencer: {
    icono: <IconoReloj />,
    apura: true,
    boton: "talento.inicio_del_negocio.abrir_aviso",
  },
} as const satisfies Readonly<Record<PorResolver["tipo"], object>>;

function tareaDe(f: PorResolver, locales: MiNegocio["locales"]): TareaPorHacer {
  const { icono, apura, boton } = COMO_SE_VE[f.tipo];
  const { id, titulo, detalles, href } = loPorResolver(f, locales);
  return {
    id,
    icono,
    apura,
    titulo,
    detalles,
    accion: (
      <BotonALaPagina to={href} intent="secundario">
        {texto(boton)}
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
