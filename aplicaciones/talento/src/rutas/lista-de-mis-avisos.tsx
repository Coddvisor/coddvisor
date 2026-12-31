// Lo que se ve en Mis avisos: los avisos del negocio activo, con su estado y, si el equipo no lo publicó o el RUC lo
// pausó, qué hacer. Publicar se ofrece si su rol lo deja, y a quien publica se le dice cuántas publicaciones del mes
// usó (RF-TAL-05). Se filtra por abiertos, por vencer, cerrados o todos (RF-TAL-51), por páginas (RF-TAL-40), y cada
// aviso dice cuántas personas postularon, cuántas esperan y cuántas escribieron (RF-TAL-39). Baja aparte: la ruta y
// lo que carga están en avisos.tsx (RF-TAL-27).
import type {
  Aviso,
  AvisoEnMisAvisos,
  CuentasDeAvisos,
  GrupoDeAvisos,
  MisAvisos,
  PublicacionesDelMes,
} from "@coddvisor/empleo/contratos";
import type { MisPermisos } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/negocio";
import {
  Anuncio,
  AvisoDeError,
  BarraDeAvance,
  Boton,
  CeldaConDetalle,
  CopiarEnlace,
  copiarAlPortapapeles,
  Dialogo,
  Eleccion,
  Encabezado,
  IconoBandeja,
  IconoCopiar,
  IconoCorrecto,
  IconoMaletin,
  IconoMas,
  IconoOpciones,
  IconoReloj,
  IconoVer,
  Menu,
  Parrafo,
  Pastilla,
  Tabla,
  useMensajePasajero,
  Vacio,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { quienMira } from "../al-volver.ts";
import { dejarLeido, type LoCargado, rutaDeMisAvisos } from "../avisos-del-negocio.ts";
import { pedir } from "../cliente.ts";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { diaEnPalabras, fechaEnPalabras, numero } from "../formato.ts";
import {
  CON_POSTULACIONES,
  estadoDelAviso,
  localDelAviso,
  notaDelAviso,
} from "../lo-que-dice-un-aviso.ts";
import { PUBLICAR_AVISOS, puede, REVISAR_POSTULANTES } from "../negocio.ts";
import { detalleDeOpcion, sueldoDeOpcion } from "../opciones.ts";
import { claveSegunCantidad } from "../plural.ts";
import { vioElGrupo } from "../vuelta-a-mis-avisos.ts";

/** El tono de cada situación: con él, la pastilla pone su ícono (EX-18). */
const TONOS = {
  borrador: "espera",
  en_revision: "espera",
  publicado: "correcto",
  pausado: "aviso",
  rechazado: "aviso",
  cerrado: "cerrado",
} as const satisfies Record<Aviso["situacion"], string>;

/** El estado que se lee: el plazo, si vence pronto o ya venció; si no, su situación. Va en texto: la fila ya es una caja. */
function Estado({ aviso: a }: { aviso: AvisoEnMisAvisos }) {
  if (a.vencido && a.venceEn)
    return (
      <Pastilla forma="texto" tono="cerrado" icono={<IconoReloj />}>
        {estadoDelAviso(a, true, a.zonaHoraria)}
      </Pastilla>
    );
  if (a.porVencer && a.diasParaVencer !== null) {
    const n = a.diasParaVencer;
    return (
      <Pastilla forma="texto" tono="aviso" icono={<IconoReloj />}>
        {n === 0
          ? texto("talento.avisos.vence_hoy")
          : n === 1
            ? texto("talento.avisos.vence_manana")
            : texto("talento.avisos.vence_en", { n: numero(n) })}
      </Pastilla>
    );
  }
  return (
    <Pastilla forma="texto" tono={TONOS[a.situacion]}>
      {estadoDelAviso(a, false)}
    </Pastilla>
  );
}

const enPlural = (n: number, una: string, varias: string): string =>
  texto(claveSegunCantidad(n, { una, varias }), { n: numero(n) });

const cuantosPostularon = (n: number): string =>
  enPlural(n, "talento.avisos.postulo_una", "talento.avisos.postularon");

/** Lo que espera al negocio en un aviso, en frases (RF-TAL-39). Con postulantes y nadie que espere, también lo dice. */
const loQueEspera = (a: AvisoEnMisAvisos): string[] => [
  ...(a.esperanRespuesta
    ? [enPlural(a.esperanRespuesta, "talento.avisos.espera_una", "talento.avisos.esperan")]
    : []),
  ...(a.leEscribieron
    ? [enPlural(a.leEscribieron, "talento.avisos.escribio_una", "talento.avisos.escribieron")]
    : []),
  ...(a.postularon && a.esperanRespuesta === 0 && !a.leEscribieron
    ? [texto("talento.avisos.nadie_espera")]
    : []),
];

/**
 * Si el aviso tiene un total que decir: null es que no revisa postulantes en ese local (RF-TAL-18), y un borrador
 * que nunca salió no pudo tener a nadie.
 */
const diceCuantos = (a: AvisoEnMisAvisos): a is AvisoEnMisAvisos & { postularon: number } =>
  a.postularon !== null && (a.postularon > 0 || CON_POSTULACIONES.has(a.situacion));

/** Cuántas personas postularon, con el enlace a su lista, y debajo lo que espera al negocio. */
function Postulantes({ aviso: a }: { aviso: AvisoEnMisAvisos }) {
  if (!diceCuantos(a)) return <Parrafo tono="suave">{texto("talento.avisos.sin_fecha")}</Parrafo>;
  return (
    <CeldaConDetalle detalles={loQueEspera(a)}>
      {a.postularon > 0 ? (
        <EnlaceALaPagina
          to="/avisos/$id/postulaciones"
          params={{ id: a.id }}
          // «8» solo no dice a dónde lleva a quien recorre los enlaces sin ver la tabla.
          aria-label={cuantosPostularon(a.postularon)}
        >
          {numero(a.postularon)}
        </EnlaceALaPagina>
      ) : (
        numero(0)
      )}
    </CeldaConDetalle>
  );
}

/** Lo mismo en el teléfono, donde la columna no cabe: debajo del puesto y con su palabra. */
function PostulantesEnElTelefono({ aviso: a }: { aviso: AvisoEnMisAvisos }) {
  if (!diceCuantos(a)) return null;
  return (
    <CeldaConDetalle detalles={loQueEspera(a)}>
      {a.postularon === 0 ? (
        cuantosPostularon(0)
      ) : (
        <EnlaceALaPagina to="/avisos/$id/postulaciones" params={{ id: a.id }}>
          {cuantosPostularon(a.postularon)}
        </EnlaceALaPagina>
      )}
    </CeldaConDetalle>
  );
}

/**
 * La jornada y lo que paga su primera opción con algo escrito, y cuántas más hay. Vacío si el borrador todavía no lo dice. La jornada
 * va en horas y días, que es lo que Talento guarda: no se le pone un nombre («Tiempo completo») que nadie eligió.
 */
function loQuePaga(a: Aviso): string {
  const [opcion, ...otras] = a.opciones.flatMap((o) => {
    const jornada = detalleDeOpcion({ ...o, personas: null });
    const sueldo = sueldoDeOpcion(o);
    if (jornada && sueldo) return [texto("talento.avisos.jornada_y_sueldo", { jornada, sueldo })];
    return sueldo ?? jornada ?? [];
  });
  if (!opcion || otras.length === 0) return opcion ?? "";
  return texto(
    claveSegunCantidad(otras.length, {
      una: "talento.avisos.una_opcion_mas",
      varias: "talento.avisos.opciones_mas",
    }),
    { opcion, n: numero(otras.length) },
  );
}

/** El enlace público de un aviso a la vista, o null: los demás no tienen página. */
const enlacePublico = (a: AvisoEnMisAvisos): string | null =>
  a.situacion === "publicado" && !a.vencido && a.direccion ? `/aviso/${a.direccion}` : null;

function opciones(a: AvisoEnMisAvisos, permisos: MisPermisos, alCopiar: () => void) {
  const publico = enlacePublico(a);
  return [
    {
      texto: texto("talento.avisos.abrir"),
      href: `/avisos/${a.id}`,
      icono: <IconoMaletin />,
    },
    ...(CON_POSTULACIONES.has(a.situacion) &&
    puede(permisos, REVISAR_POSTULANTES, a.establecimientoId)
      ? [
          {
            texto: texto("talento.postulantes.ver"),
            href: `/avisos/${a.id}/postulaciones`,
            icono: <IconoBandeja />,
          },
        ]
      : []),
    ...(publico
      ? [
          { texto: texto("talento.avisos.como_lo_ven"), href: publico, icono: <IconoVer /> },
          { texto: texto("talento.avisos.copiar"), alElegir: alCopiar, icono: <IconoCopiar /> },
        ]
      : []),
  ];
}

/** Cuántas publicaciones usó y cuántas trae su plan; si no le queda ninguna, el día en que vuelven (RF-TAL-51). */
function usoDelPlan(uso: PublicacionesDelMes): string {
  const datos = {
    plan: texto(uso.plan),
    usadas: numero(uso.usadas),
    total: numero(uso.delMes),
  };
  return uso.usadas >= uso.delMes
    ? texto("talento.avisos.uso_del_plan_completo", {
        ...datos,
        // Es un día del calendario, sin hora: se lee en UTC para que ninguna zona lo corra.
        fecha: fechaEnPalabras(`${uso.vuelven}T12:00:00Z`, "UTC"),
      })
    : texto("talento.avisos.uso_del_plan", datos);
}

const GRUPOS = [
  { valor: "abiertos", cuenta: "abiertos", clave: "talento.avisos.abiertos" },
  { valor: "por_vencer", cuenta: "porVencer", clave: "talento.avisos.por_vencer" },
  { valor: "cerrados", cuenta: "cerrados", clave: "talento.avisos.cerrados" },
  { valor: "todos", cuenta: "todos", clave: "talento.avisos.todos" },
] as const satisfies readonly {
  valor: GrupoDeAvisos;
  cuenta: keyof CuentasDeAvisos;
  clave: string;
}[];

/** Lo que dice un filtro sin avisos. «Todos» no está: sin ninguno, la pantalla enseña a publicar. */
const SIN_AVISOS: Readonly<Record<Exclude<GrupoDeAvisos, "todos">, string>> = {
  abiertos: "talento.avisos.sin_abiertos",
  por_vencer: "talento.avisos.sin_por_vencer",
  cerrados: "talento.avisos.sin_cerrados",
};

/** Cuánto se espera, en milisegundos, para decir «Un momento»: lo que llega antes no lo necesita. */
const ANTES_DE_DECIR_QUE_ESPERE = 300;

export function ListaDeMisAvisos({
  lista,
  permisos,
  locales,
  uso,
  pedido,
}: LoCargado & {
  /** El filtro que trae la dirección. */
  readonly pedido?: GrupoDeAvisos | undefined;
}) {
  const router = useRouter();
  const avisar = useMensajePasajero();
  const [avisos, setAvisos] = useState(lista.avisos);
  const [siguiente, setSiguiente] = useState(lista.siguiente);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Lo que se tocó se marca en el momento, aunque la lista tarde en llegar (EX-20).
  const [tocado, setTocado] = useState<GrupoDeAvisos | null>(null);
  const [aMano, setAMano] = useState<string | null>(null);
  const [nuevo, setNuevo] = useState<string | null>(null);
  // Al cambiar de filtro o volver a la página llega otra primera página: la lista empieza otra vez.
  const [desde, setDesde] = useState(lista);
  if (desde !== lista) {
    setDesde(lista);
    setAvisos(lista.avisos);
    setSiguiente(lista.siguiente);
    setError(null);
    setTocado(null);
    setNuevo(null);
    setCargando(false);
  }
  useEffect(() => vioElGrupo(pedido), [pedido]);
  // Al traer más, el foco va al primero de los nuevos: el botón puede ya no estar, y Tab seguiría en el pie.
  useEffect(() => {
    if (nuevo) document.querySelector<HTMLElement>(`main a[href="/avisos/${nuevo}"]`)?.focus();
  }, [nuevo]);
  // Lo que se pidió antes de que llegara otra lista, o de salir de la pantalla, ya no vale.
  const turno = useRef(0);
  // Corre con cada lista que llega y al salir, aunque no la lea aquí.
  useEffect(
    () => () => {
      turno.current += 1;
    },
    [lista],
  );
  // Mientras llega el otro filtro, la lista de antes sigue a la vista: si tarda, se dice.
  const buscando = tocado !== null && tocado !== lista.grupo;
  const [demora, setDemora] = useState(false);
  useEffect(() => {
    setDemora(false);
    if (!buscando) return;
    const t = setTimeout(() => setDemora(true), ANTES_DE_DECIR_QUE_ESPERE);
    return () => clearTimeout(t);
  }, [buscando]);

  const cuentas = lista.cuentas;
  const sinNinguno = cuentas ? cuentas.todos === 0 : avisos.length === 0;
  const publica = puede(permisos, PUBLICAR_AVISOS);
  // Quien no revisa postulantes en ningún local de la lista no ve la columna: es un dato que no le toca (RF-TAL-18).
  const revisa = puede(permisos, REVISAR_POSTULANTES);

  // Sin avisos, la pantalla enseña a publicar y no habla del plan (EX-14).
  // Con un plan que no trae ninguna tampoco: «usó 1 de 0» no se entiende.
  const dicho = publica && uso && uso.delMes > 0 && !sinNinguno ? usoDelPlan(uso) : undefined;

  /**
   * Otro filtro: se lee sin salir de la pantalla, que sigue a la vista y dice que está trabajando. La dirección
   * cambia después, en el mismo lugar del historial: tocar filtros no suma páginas para volver ni visitas (RF-TAL-24).
   */
  async function elegir(grupo: GrupoDeAvisos) {
    const mio = ++turno.current;
    const lugar = router.state.location.href;
    const quien = quienMira(router);
    setTocado(grupo);
    setError(null);
    const r = await pedir<MisAvisos>(rutaDeMisAvisos(grupo));
    // Se tocó otro mientras tanto, o la persona ya va a otra página: no se le trae de vuelta.
    if (mio !== turno.current || router.state.location.href !== lugar) return;
    // Entró otra cuenta en esta pestaña: lo leído era de la de antes, y su marco se pone al día solo.
    if (quienMira(router) !== quien) return;
    if (!r.ok) {
      setTocado(null);
      return setError(texto(r.clave));
    }
    // Sin saber quién mira no se sabe si el plan y los permisos leídos son suyos: la ruta lee todo de nuevo.
    if (quien !== null) dejarLeido(grupo, { lista: r.datos, permisos, locales, uso });
    await router.navigate({ to: "/avisos", search: { grupo }, replace: true, resetScroll: false });
  }

  async function mas() {
    if (!siguiente) return;
    setCargando(true);
    setError(null);
    const mio = turno.current;
    const r = await pedir<MisAvisos>(rutaDeMisAvisos(lista.grupo, siguiente));
    setCargando(false);
    // Se tocó otro filtro mientras tanto: estos ya no van aquí.
    if (mio !== turno.current) return;
    if (!r.ok) return setError(texto(r.clave));
    // Un aviso que cambió de grupo entre dos páginas no sale dos veces.
    const nuevos = r.datos.avisos.filter((a) => !avisos.some((ya) => ya.id === a.id));
    setAvisos([...avisos, ...nuevos]);
    setNuevo(nuevos[0]?.id ?? null);
    setSiguiente(r.datos.siguiente);
  }

  async function copiar(camino: string) {
    const enlace = `${location.origin}${camino}`;
    if (await copiarAlPortapapeles(enlace))
      avisar({ texto: texto("talento.avisos.copiado"), icono: <IconoCorrecto /> });
    else setAMano(enlace);
  }

  return (
    <>
      <Encabezado
        titulo={texto("talento.avisos.titulo")}
        bajada={dicho}
        acciones={
          // Sin avisos, «Publicar» es el primer paso de la pantalla vacía: una sola acción principal (EX-10, EX-14).
          publica && !sinNinguno ? (
            <BotonALaPagina
              to="/avisos/nuevo"
              intent="principal"
              ancho="completo"
              icono={<IconoMas />}
            >
              {texto("talento.avisos.nuevo")}
            </BotonALaPagina>
          ) : null
        }
      />
      {sinNinguno ? (
        <Vacio
          icono={<IconoMaletin />}
          titulo={texto("talento.avisos.vacio_titulo")}
          detalle={texto(
            // Quien no publica no puede «contar qué puesto busca»: ve los de su local.
            publica ? "talento.avisos.vacio_texto" : "talento.avisos.vacio_sin_publicar",
          )}
        >
          {publica ? (
            <BotonALaPagina
              to="/avisos/nuevo"
              intent="principal"
              ancho="completo"
              icono={<IconoMas />}
            >
              {texto("talento.avisos.nuevo")}
            </BotonALaPagina>
          ) : null}
        </Vacio>
      ) : (
        <>
          {dicho && uso ? <BarraDeAvance valor={uso.usadas} maximo={uso.delMes} /> : null}
          <Eleccion
            forma="filtro"
            leyenda={texto("talento.avisos.mostrar")}
            name="grupo"
            elegida={tocado ?? lista.grupo}
            alElegir={(v) => void elegir(v as GrupoDeAvisos)}
            opciones={GRUPOS.map((g) => ({
              valor: g.valor,
              texto: texto(g.clave),
              cuenta: cuentas ? numero(cuentas[g.cuenta]) : undefined,
            }))}
          />
          <Anuncio>
            {demora ? <Parrafo tono="suave">{texto("talento.cargando")}</Parrafo> : null}
          </Anuncio>
          {avisos.length === 0 && lista.grupo !== "todos" ? (
            <Parrafo tono="suave">{texto(SIN_AVISOS[lista.grupo])}</Parrafo>
          ) : (
            <Tabla
              nombre={texto("talento.avisos.titulo")}
              columnas={[
                { clave: "aviso", titulo: texto("talento.avisos.aviso") },
                ...(revisa
                  ? [
                      {
                        clave: "postulantes",
                        titulo: texto("talento.avisos.postulantes"),
                        secundaria: true,
                      },
                    ]
                  : []),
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
                const paga = loQuePaga(a);
                const publico = enlacePublico(a);
                return {
                  id: a.id,
                  nota: nota ? <Parrafo tono="suave">{nota}</Parrafo> : null,
                  celdas: {
                    aviso: (
                      <CeldaConDetalle
                        detalles={[paga, local].filter((t) => t !== "")}
                        enElTelefono={revisa ? <PostulantesEnElTelefono aviso={a} /> : null}
                      >
                        <EnlaceALaPagina to="/avisos/$id" params={{ id: a.id }}>
                          {a.puesto}
                        </EnlaceALaPagina>
                      </CeldaConDetalle>
                    ),
                    postulantes: <Postulantes aviso={a} />,
                    vence:
                      a.venceEn && (a.situacion === "publicado" || a.situacion === "pausado") ? (
                        <CeldaConDetalle>{diaEnPalabras(a.venceEn, a.zonaHoraria)}</CeldaConDetalle>
                      ) : (
                        <Parrafo tono="suave">{texto("talento.avisos.sin_fecha")}</Parrafo>
                      ),
                    estado: (
                      <CeldaConDetalle>
                        <Estado aviso={a} />
                      </CeldaConDetalle>
                    ),
                    opciones: (
                      <Menu
                        etiqueta={texto("talento.avisos.opciones", { puesto: a.puesto })}
                        boton={<IconoOpciones />}
                        grupos={[
                          opciones(a, permisos, () => {
                            if (publico) void copiar(publico);
                          }),
                        ]}
                      />
                    ),
                  },
                };
              })}
            />
          )}
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
          {siguiente && !buscando ? (
            <Boton intent="secundario" ancho="completo" cargando={cargando} onClick={mas}>
              {texto("talento.avisos.mas")}
            </Boton>
          ) : null}
        </>
      )}
      <Dialogo
        abierto={aMano !== null}
        titulo={texto("talento.avisos.enlace")}
        volver={texto("talento.avisos.cerrar_enlace")}
        alVolver={() => setAMano(null)}
        pie={null}
      >
        <CopiarEnlace
          etiqueta={texto("talento.avisos.enlace_a_mano")}
          enlace={aMano ?? ""}
          copiar={texto("talento.avisos.copiar")}
          copiado={texto("talento.avisos.copiado")}
          noSePudo={texto("talento.avisos.no_se_pudo_copiar")}
        />
      </Dialogo>
    </>
  );
}
