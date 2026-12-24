// Las cifras de Talento para el equipo de Coddvisor (RF-TAL-24, R13 T26): las visitas, las postulaciones y
// lo que hay hoy, por día, semana o mes. Solo sumas: ningún nombre de una persona ni de un negocio. Lo que
// se puede ver lo decide el servidor: quien no tiene su rol, o ya no tiene la entrada abierta, va a la
// página del equipo, que dice qué le falta.
import type { CifrasDeTalento, Periodo } from "@coddvisor/empleo/contratos";
import { existe, texto } from "@coddvisor/textos";
import {
  Cifra,
  DosColumnas,
  Encabezado,
  GraficoDeBarras,
  IconoLista,
  ListaConBarras,
  Parrafo,
  Pila,
  PildorasDeEnlaces,
  Tarjeta,
  Vacio,
} from "@coddvisor/ui-web";
import { createRoute, redirect } from "@tanstack/react-router";
import { barrasDe, sumaDe } from "../cifras.ts";
import { pedir } from "../cliente.ts";
import { numero } from "../formato.ts";
import { raiz } from "./raiz.tsx";

/** Los períodos, en el orden en que se ofrecen, con la clave de su nombre y de lo que abarca. */
const PERIODOS = {
  dia: { nombre: "talento.cifras.dia", bajada: "talento.cifras.bajada_dia" },
  semana: { nombre: "talento.cifras.semana", bajada: "talento.cifras.bajada_semana" },
  mes: { nombre: "talento.cifras.mes", bajada: "talento.cifras.bajada_mes" },
} as const satisfies Readonly<Record<Periodo, { nombre: string; bajada: string }>>;

/** El que se ve si la dirección no dice ninguno, o dice uno que no existe. */
const DE_ENTRADA: Periodo = "semana";
const periodoDe = (v: unknown): Periodo =>
  typeof v === "string" && Object.hasOwn(PERIODOS, v) ? (v as Periodo) : DE_ENTRADA;

/** Lo que entrega el servidor por código, con el nombre del catálogo; uno que la web no conoce, «Otro». */
function PorCodigo({
  titulo,
  grupo,
  filas,
}: {
  /** La clave de su nombre en el catálogo: titula la tarjeta y nombra la lista. */
  readonly titulo: string;
  readonly grupo: "paginas" | "origenes" | "equipos";
  readonly filas: CifrasDeTalento["paginas"];
}) {
  return (
    <Tarjeta titulo={texto(titulo)}>
      <ListaConBarras
        nombre={texto(titulo)}
        filas={filas.map((f) => {
          const clave = `talento.equipo.${grupo}.${f.codigo}`;
          return {
            id: f.codigo,
            texto: texto(existe(clave) ? clave : "talento.cifras.otro"),
            valor: f.visitas,
            valorTexto: numero(f.visitas),
          };
        })}
      />
    </Tarjeta>
  );
}

/** Una cifra en su tarjeta, con lo que dice de ella una nota (EX-21). Todo por su clave en el catálogo. */
function UnaCifra({
  titulo,
  cuanto,
  nota,
}: {
  readonly titulo: string;
  readonly cuanto: number;
  readonly nota: string;
}) {
  return (
    <Tarjeta titulo={texto(titulo)}>
      <Cifra numero={numero(cuanto)} />
      <Parrafo tono="suave">{texto(nota)}</Parrafo>
    </Tarjeta>
  );
}

function Cifras() {
  const c = cifras.useLoaderData();
  const visitas = sumaDe(c.serie, "visitas");
  const grafico = texto(
    c.periodo === "dia" ? "talento.cifras.visitas_por_hora" : "talento.cifras.visitas_por_dia",
  );
  const barras = barrasDe(c.serie, c.periodo);
  return (
    <Pila espacio="grande">
      <Encabezado
        titulo={texto("talento.cifras.titulo")}
        // Cuántos días son lo dice la serie que mandó el servidor, no el texto.
        bajada={texto(PERIODOS[c.periodo].bajada, { dias: numero(c.serie.length) })}
      />
      <PildorasDeEnlaces
        nombre={texto("talento.cifras.periodo")}
        enlaces={Object.entries(PERIODOS).map(([p, claves]) => ({
          texto: texto(claves.nombre),
          href: `/equipo/cifras?periodo=${p}`,
          actual: p === c.periodo,
        }))}
      />
      <DosColumnas
        nombreDelLado={texto("talento.cifras.en_numeros")}
        arriba={
          // La cifra y el gráfico que la explica van cada uno en su tarjeta (EX-21).
          <Pila espacio="grande">
            <UnaCifra
              titulo="talento.cifras.visitas"
              cuanto={visitas}
              nota="talento.cifras.como_se_cuentan"
            />
            <Tarjeta titulo={grafico}>
              <GraficoDeBarras
                // Con otro período empieza de cero: la barra elegida era de otra serie.
                key={c.periodo}
                nombre={grafico}
                barras={barras.barras}
                {...(barras.actual ? { destacada: barras.actual } : {})}
              />
            </Tarjeta>
          </Pila>
        }
        lado={
          <Pila espacio="grande">
            <UnaCifra
              titulo="talento.cifras.postulaciones"
              cuanto={sumaDe(c.serie, "postulaciones")}
              nota="talento.cifras.enviadas"
            />
            <UnaCifra
              titulo="talento.cifras.respondidas"
              cuanto={sumaDe(c.serie, "respondidasATiempo")}
              nota="talento.cifras.respondidas_a_tiempo"
            />
            <UnaCifra
              titulo="talento.cifras.negocios_verificados"
              cuanto={c.negociosVerificados}
              nota="talento.cifras.ahora"
            />
            <UnaCifra
              titulo="talento.cifras.avisos_abiertos"
              cuanto={c.avisosAbiertos}
              nota="talento.cifras.ahora"
            />
            <UnaCifra
              titulo="talento.cifras.avisos_pausados"
              cuanto={c.avisosPausados}
              nota="talento.cifras.ahora"
            />
          </Pila>
        }
      >
        {visitas === 0 ? (
          <Vacio nivel={2} icono={<IconoLista />} titulo={texto("talento.cifras.sin_visitas")} />
        ) : (
          <Pila espacio="grande">
            <PorCodigo titulo="talento.cifras.lo_mas_visto" grupo="paginas" filas={c.paginas} />
            <PorCodigo
              titulo="talento.cifras.de_donde_llegan"
              grupo="origenes"
              filas={c.origenes}
            />
            <PorCodigo titulo="talento.cifras.desde_que_equipo" grupo="equipos" filas={c.equipos} />
          </Pila>
        )}
      </DosColumnas>
    </Pila>
  );
}

export const cifras = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/cifras",
  staticData: { lado: "equipo", pestana: "cifras", ancho: "ancha" },
  validateSearch: (s: Record<string, unknown>): { periodo?: Periodo | undefined } => ({
    periodo: s.periodo === undefined ? undefined : periodoDe(s.periodo),
  }),
  loaderDeps: ({ search }) => ({ periodo: search.periodo ?? DE_ENTRADA }),
  loader: async ({ deps: { periodo } }): Promise<CifrasDeTalento> => {
    const r = await pedir<CifrasDeTalento>(`/api/equipo/talento/cifras?periodo=${periodo}`);
    if (r.ok) return r.datos;
    if (r.estado === 401) throw redirect({ to: "/entrar" });
    // Sin su rol o sin la entrada abierta, el servidor responde que no existe (R13, decisión 6): la página
    // del equipo dice cuál es.
    if (r.estado === 404) throw redirect({ to: "/equipo" });
    throw new Error(r.clave);
  },
  component: Cifras,
});
