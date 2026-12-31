// La pantalla de las cifras del equipo (RF-TAL-24, R13 T26), en su propio archivo: quien busca trabajo no la
// descarga (RF-TAL-27, EX-20). Sus datos y quién llega a ella: cifras.tsx.
import type { CifrasDeTalento } from "@coddvisor/empleo/contratos";
import { existe, texto } from "@coddvisor/textos/negocio";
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
import { getRouteApi } from "@tanstack/react-router";
import { barrasDe, sumaDe } from "../cifras.ts";
import { numero } from "../formato.ts";
import { PERIODOS } from "../periodos.ts";

const cifras = getRouteApi("/equipo/cifras");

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

export function Cifras() {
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
