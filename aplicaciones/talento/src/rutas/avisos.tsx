// Mis avisos (RF-TAL-03 a 06): los avisos del negocio activo, con su estado y,
// si el equipo no lo publicó o el RUC lo pausó, qué hacer. Sin sesión, a entrar.
// Solo los de los locales donde la cuenta publica o revisa (RF-TAL-18): publicar
// se ofrece si su rol lo deja, y su equipo está en el menú del negocio (menu.ts); si ya no es parte del negocio, se dice.
// Se filtra por abiertos, por vencer, cerrados o todos (RF-TAL-51), por páginas (RF-TAL-40), y cada aviso dice cuántas
// personas postularon, cuántas esperan y cuántas escribieron (RF-TAL-39).
import type {
  Aviso,
  AvisoEnMisAvisos,
  CuentasDeAvisos,
  GrupoDeAvisos,
  MisAvisos,
} from "@coddvisor/empleo/contratos";
import type { MiNegocio, MisPermisos } from "@coddvisor/identidad/contratos";
import { type ClavesDeFecha, texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  CeldaConDetalle,
  CopiarEnlace,
  copiarAlPortapapeles,
  Dialogo,
  Eleccion,
  Encabezado,
  IconoCorrecto,
  IconoMaletin,
  IconoOpciones,
  Menu,
  Parrafo,
  Pastilla,
  Tabla,
  useMensajePasajero,
  Vacio,
} from "@coddvisor/ui-web";
import { createRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { pedir } from "../cliente.ts";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { dia, frase, numero } from "../formato.ts";
import {
  misPermisos,
  PUBLICAR_AVISOS,
  puede,
  REVISAR_POSTULANTES,
  sinNegocio,
} from "../negocio.ts";
import { resumenDeOpcion } from "../opciones.ts";
import { claveSegunCantidad } from "../plural.ts";
import { grupoPedido, vioElGrupo } from "../vuelta-a-mis-avisos.ts";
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

const ruta = (grupo?: GrupoDeAvisos, cursor?: string): string => {
  const q = new URLSearchParams({ ...(grupo ? { grupo } : {}), ...(cursor ? { cursor } : {}) });
  return `/api/talento/avisos${q.size > 0 ? `?${q}` : ""}`;
};

/** La primera página del filtro; sin uno, la que elige el servidor: los abiertos o, si no hay, todos. */
async function misAvisos(grupo?: GrupoDeAvisos): Promise<MisAvisos> {
  const r = await pedir<MisAvisos>(ruta(grupo));
  if (r.ok) return r.datos;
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

const VENCIO: ClavesDeFecha = {
  hoy: "talento.avisos.vencio_hoy",
  ayer: "talento.avisos.vencio_ayer",
  otro: "talento.avisos.vencio_el",
};

/** El estado que se lee: el plazo, si vence pronto o ya venció; si no, su situación. */
function Estado({ aviso: a }: { aviso: AvisoEnMisAvisos }) {
  if (a.vencido && a.venceEn)
    return <Pastilla tono="cerrado">{frase(VENCIO, a.venceEn, {}, a.zonaHoraria)}</Pastilla>;
  if (a.porVencer && a.diasParaVencer !== null) {
    const n = a.diasParaVencer;
    return (
      <Pastilla tono="aviso">
        {n === 0
          ? texto("talento.avisos.vence_hoy")
          : n === 1
            ? texto("talento.avisos.vence_manana")
            : texto("talento.avisos.vence_en", { n: numero(n) })}
      </Pastilla>
    );
  }
  return <Pastilla tono={TONOS[a.situacion]}>{texto(SITUACIONES[a.situacion])}</Pastilla>;
}

const enPlural = (n: number, una: string, varias: string): string =>
  texto(claveSegunCantidad(n, { una, varias }), { n: numero(n) });

/** Lo que espera al negocio en un aviso, en frases (RF-TAL-39). Vacío si nadie espera. */
const loQueEspera = (a: AvisoEnMisAvisos): string[] => [
  ...(a.esperanRespuesta
    ? [enPlural(a.esperanRespuesta, "talento.avisos.espera_una", "talento.avisos.esperan")]
    : []),
  ...(a.leEscribieron
    ? [enPlural(a.leEscribieron, "talento.avisos.escribio_una", "talento.avisos.escribieron")]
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
        <EnlaceALaPagina to="/avisos/$id/postulaciones" params={{ id: a.id }}>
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
  if (!diceCuantos(a) || a.postularon === 0) return null;
  return (
    <>
      <EnlaceALaPagina to="/avisos/$id/postulaciones" params={{ id: a.id }}>
        {enPlural(a.postularon, "talento.avisos.postulo_una", "talento.avisos.postularon")}
      </EnlaceALaPagina>
      {loQueEspera(a).map((t) => (
        <span key={t}>{t}</span>
      ))}
    </>
  );
}

/** La jornada y lo que paga su primera opción, y si hay más. Vacío si el borrador todavía no lo dice. */
function loQuePaga(a: Aviso): string {
  const [primera] = a.opciones;
  const suyo = primera ? resumenDeOpcion({ ...primera, personas: null }) : "";
  return a.opciones.length > 1 && suyo ? texto("talento.enlace.hay_mas", { opciones: suyo }) : suyo;
}

/** El enlace público de un aviso a la vista, o null: los demás no tienen página. */
const enlacePublico = (a: AvisoEnMisAvisos): string | null =>
  a.situacion === "publicado" && !a.vencido && a.direccion ? `/aviso/${a.direccion}` : null;

function opciones(a: AvisoEnMisAvisos, permisos: MisPermisos, alCopiar: () => void) {
  const publico = enlacePublico(a);
  return [
    { texto: texto("talento.avisos.abrir"), href: `/avisos/${a.id}` },
    ...(CON_POSTULACIONES.has(a.situacion) &&
    puede(permisos, REVISAR_POSTULANTES, a.establecimientoId)
      ? [{ texto: texto("talento.postulantes.ver"), href: `/avisos/${a.id}/postulaciones` }]
      : []),
    ...(publico
      ? [
          { texto: texto("talento.avisos.como_lo_ven"), href: publico },
          { texto: texto("talento.avisos.copiar"), alElegir: alCopiar },
        ]
      : []),
  ];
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

function Avisos() {
  const { lista, permisos, locales } = avisos_.useLoaderData();
  const pedido = avisos_.useSearch().grupo;
  const router = useRouter();
  const avisar = useMensajePasajero();
  const [avisos, setAvisos] = useState(lista.avisos);
  const [siguiente, setSiguiente] = useState(lista.siguiente);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Lo que se tocó se marca en el momento, aunque la lista tarde en llegar (EX-20).
  const [tocado, setTocado] = useState<GrupoDeAvisos | null>(null);
  const [aMano, setAMano] = useState<string | null>(null);
  // Al cambiar de filtro o volver a la página llega otra primera página: la lista empieza otra vez.
  const [desde, setDesde] = useState(lista);
  if (desde !== lista) {
    setDesde(lista);
    setAvisos(lista.avisos);
    setSiguiente(lista.siguiente);
    setError(null);
    setTocado(null);
  }
  useEffect(() => vioElGrupo(pedido), [pedido]);

  const cuentas = lista.cuentas;
  const sinNinguno = cuentas ? cuentas.todos === 0 : avisos.length === 0;
  const publica = puede(permisos, PUBLICAR_AVISOS);
  // Quien no revisa postulantes en ningún local de la lista no ve la columna: es un dato que no le toca (RF-TAL-18).
  const revisa = puede(permisos, REVISAR_POSTULANTES);

  function elegir(grupo: GrupoDeAvisos) {
    setTocado(grupo);
    // En el mismo lugar del historial: tocar filtros no suma páginas para volver ni visitas (RF-TAL-24).
    void router.navigate({ to: "/avisos", search: { grupo }, replace: true, resetScroll: false });
  }

  async function mas() {
    if (!siguiente) return;
    setCargando(true);
    setError(null);
    const r = await pedir<MisAvisos>(ruta(lista.grupo, siguiente));
    setCargando(false);
    if (!r.ok) return setError(texto(r.clave));
    // Un aviso que cambió de grupo entre dos páginas no sale dos veces.
    setAvisos((ya) => [
      ...ya,
      ...r.datos.avisos.filter((a) => !ya.some((otro) => otro.id === a.id)),
    ]);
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
        acciones={
          // Sin avisos, «Publicar» es el primer paso de la pantalla vacía: una sola acción principal (EX-10, EX-14).
          publica && !sinNinguno ? (
            <BotonALaPagina to="/avisos/nuevo" intent="principal" ancho="completo">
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
            <BotonALaPagina to="/avisos/nuevo" intent="principal" ancho="completo">
              {texto("talento.avisos.nuevo")}
            </BotonALaPagina>
          ) : null}
        </Vacio>
      ) : (
        <>
          <Eleccion
            forma="pildoras"
            leyenda={texto("talento.avisos.mostrar")}
            name="grupo"
            elegida={tocado ?? lista.grupo}
            alElegir={(v) => elegir(v as GrupoDeAvisos)}
            opciones={GRUPOS.map((g) => ({
              valor: g.valor,
              texto: texto(g.clave),
              cuenta: cuentas ? numero(cuentas[g.cuenta]) : undefined,
            }))}
          />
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
                        dia(a.venceEn, a.zonaHoraria)
                      ) : (
                        <Parrafo tono="suave">{texto("talento.avisos.sin_fecha")}</Parrafo>
                      ),
                    estado: <Estado aviso={a} />,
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
          {siguiente ? (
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

const avisos_ = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "ancha" },
  // Siempre escrito, aunque vacío: si falta, el enrutador deja pasar lo que llegó en la dirección.
  validateSearch: (s: Record<string, unknown>): { grupo?: GrupoDeAvisos | undefined } => ({
    grupo: grupoPedido(s.grupo),
  }),
  loaderDeps: ({ search }) => ({ grupo: search.grupo }),
  loader: async ({ deps: { grupo } }) => {
    const lista = await misAvisos(grupo);
    // Sin los nombres de los locales, la lista se ve igual, solo que sin decirlos.
    const [permisos, negocio] = await Promise.all([
      misPermisos(),
      pedir<MiNegocio>("/api/negocio"),
    ]);
    return { lista, permisos, locales: negocio.ok ? negocio.datos.locales : [] };
  },
  component: Avisos,
});

export { avisos_ as avisos };
