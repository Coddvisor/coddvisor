// Los planes del negocio (RF-TAL-62, R55): el suyo con lo que usó, todos con lo que traen, uno al lado del otro y en una
// tabla, y lo que ninguno cobra. Como la maqueta, con lo que hoy es verdad: ningún precio, y los otros dicen que todavía
// no se pueden contratar. Qué planes hay, cuál es el suyo y qué trae cada uno lo dice el servidor (RF-PLA-02); aquí cada
// derecho tiene su texto, y el que no lo tiene no se muestra. Baja aparte: la ruta y lo que carga están en planes.tsx.
import { texto } from "@coddvisor/textos/negocio";
import {
  Anuncio,
  AvisoFijo,
  BarraDeAvance,
  Boton,
  Cifra,
  type ColumnaDeTabla,
  DeDosEnDos,
  Encabezado,
  IconoCorrecto,
  IconoMas,
  ListaDePuntos,
  Parrafo,
  Pastilla,
  Pila,
  Rejilla,
  Tabla,
  Tarjeta,
} from "@coddvisor/ui-web";
import { useState } from "react";
import { BotonALaPagina } from "../enlaces.ts";
import { numero } from "../formato.ts";
import { losQueSeNombran, nombreDelPlan } from "../nombre-del-plan.ts";
import { PedirUnPlan } from "../piezas/pedir-un-plan.tsx";
import { elDia } from "../piezas/uso-del-plan.tsx";
import {
  cuantoTrae,
  type LoCargadoDeLosPlanes,
  OTRO_PLAN,
  type Plan,
  PUBLICACIONES_AL_MES,
  TEXTOS_DEL_DERECHO,
} from "../planes-del-negocio.ts";
import { claveSegunCantidad } from "../plural.ts";

/** Lo que trae, además de sus publicaciones, que van en grande. */
const loDemas = (plan: Plan): string[] =>
  plan.trae.flatMap(({ derecho, cuanto }) => {
    const claves = TEXTOS_DEL_DERECHO[derecho];
    return claves && derecho !== PUBLICACIONES_AL_MES
      ? [texto(claveSegunCantidad(cuanto, claves), { n: numero(cuanto) })]
      : [];
  });

/** Su plan, en oscuro: qué es, cuánto usó y la única acción principal de la página (EX-10). */
function SuPlanHoy({ plan, uso }: { readonly plan: Plan } & Pick<LoCargadoDeLosPlanes, "uso">) {
  const conPublicaciones = uso !== null && uso.delMes > 0;
  const seAcabaron = uso !== null && uso.usadas >= uso.delMes;
  return (
    <Tarjeta tono="oscura" enRotulo titulo={texto("talento.planes.su_plan_hoy")}>
      <DeDosEnDos>
        <Pila>
          <Cifra numero={nombreDelPlan(plan)} />
          {conPublicaciones ? (
            <Parrafo>{texto("talento.planes.vuelven", { fecha: elDia(uso.vuelven) })}</Parrafo>
          ) : null}
          {plan.valeHasta ? (
            <Parrafo>
              {texto("talento.planes.vale_hasta", { fecha: elDia(plan.valeHasta) })}
            </Parrafo>
          ) : null}
          <ListaDePuntos
            puntos={[
              texto("talento.planes.hablar_gratis"),
              ...(cuantoTrae(plan, PUBLICACIONES_AL_MES)
                ? [texto("talento.planes.vuelven_solas")]
                : []),
            ]}
            icono={<IconoCorrecto />}
          />
        </Pila>
        <Pila>
          {conPublicaciones ? (
            <>
              <Cifra
                tamano="mediana"
                numero={numero(uso.usadas)}
                unidad={texto(
                  claveSegunCantidad(uso.delMes, {
                    una: "talento.planes.usadas.una",
                    varias: "talento.planes.usadas.varias",
                  }),
                  { total: numero(uso.delMes) },
                )}
              />
              <BarraDeAvance valor={uso.usadas} maximo={uso.delMes} tono="marca" />
              {seAcabaron ? <Parrafo>{texto("talento.planes.sin_ninguna")}</Parrafo> : null}
            </>
          ) : uso ? null : (
            <Parrafo>{texto("talento.planes.sin_uso")}</Parrafo>
          )}
          {/* Sin ninguna por usar, publicar deja de ser lo primero que conviene. */}
          <BotonALaPagina
            to="/avisos/nuevo"
            intent={seAcabaron ? "secundario" : "principal"}
            ancho="completo"
          >
            <IconoMas />
            {texto("talento.avisos.nuevo")}
          </BotonALaPagina>
        </Pila>
      </DeDosEnDos>
    </Tarjeta>
  );
}

function UnPlan({
  plan,
  sePide,
  recibido,
  alPedir,
}: {
  readonly plan: Plan;
  /** Si es de los que se contratan: ni el suyo ni el que se tiene sin pedirlo. */
  readonly sePide: boolean;
  /** A qué correo se le va a responder, si lo acaba de pedir. */
  readonly recibido: string | null;
  /** Falta si el servidor todavía no recibe este pedido. */
  readonly alPedir: (() => void) | null;
}) {
  const alMes = cuantoTrae(plan, PUBLICACIONES_AL_MES);
  return (
    <Tarjeta
      titulo={nombreDelPlan(plan)}
      tono={plan.esElSuyo ? "elegida" : "suave"}
      pie={
        plan.esElSuyo ? (
          <Pastilla tono="correcto">{texto("talento.planes.es_el_suyo")}</Pastilla>
        ) : sePide ? (
          <>
            <Pastilla tono="espera" forma="texto">
              {texto("talento.planes.no_se_contrata")}
            </Pastilla>
            {alPedir ? (
              <Boton
                intent="secundario"
                ancho="completo"
                aria-label={texto("talento.planes.me_interesa_cual", { plan: nombreDelPlan(plan) })}
                onClick={alPedir}
              >
                {texto("talento.planes.me_interesa")}
              </Boton>
            ) : null}
            <Anuncio>
              {recibido ? (
                <AvisoFijo tono="correcto">
                  {texto("talento.escribanos.recibido", { correo: recibido })}
                </AvisoFijo>
              ) : null}
            </Anuncio>
          </>
        ) : null
      }
    >
      {alMes === null ? null : (
        <Cifra
          tamano="mediana"
          numero={numero(alMes)}
          unidad={texto(
            claveSegunCantidad(alMes, {
              una: "talento.planes.trae.publicaciones.una",
              varias: "talento.planes.trae.publicaciones.varias",
            }),
          )}
        />
      )}
      <ListaDePuntos puntos={loDemas(plan)} icono={<IconoCorrecto />} />
    </Tarjeta>
  );
}

/** Los mismos derechos, uno por fila: para comparar de un vistazo. */
function QueTraeCadaPlan({ planes }: Pick<LoCargadoDeLosPlanes, "planes">) {
  const columnas: ColumnaDeTabla[] = [
    { clave: "derecho", titulo: texto("talento.planes.columna") },
    ...planes.map((p) => ({
      clave: p.codigo,
      titulo: p.esElSuyo
        ? texto("talento.planes.columna_suya", { plan: nombreDelPlan(p) })
        : nombreDelPlan(p),
      destacada: p.esElSuyo,
    })),
  ];
  const derechos = [...new Set(planes.flatMap((p) => p.trae.map((x) => x.derecho)))];
  const filas = derechos.flatMap((derecho) => {
    const nombre = TEXTOS_DEL_DERECHO[derecho]?.fila;
    if (nombre === undefined) return [];
    const celdas = planes.map((p) => {
      const n = cuantoTrae(p, derecho);
      return [p.codigo, n === null ? texto("formato.dato.falta") : numero(n)] as const;
    });
    return [{ id: derecho, celdas: { derecho: texto(nombre), ...Object.fromEntries(celdas) } }];
  });
  return (
    <Tarjeta titulo={texto("talento.planes.que_trae")}>
      <Tabla
        enTarjeta
        nombre={texto("talento.planes.comparacion")}
        columnas={columnas}
        filas={filas}
      />
    </Tarjeta>
  );
}

export function LosPlanes({ cuenta, negocio, uso, escribanos, ...leido }: LoCargadoDeLosPlanes) {
  const planes = losQueSeNombran(leido.planes);
  const [pidiendo, setPidiendo] = useState<Plan | null>(null);
  // Los que ya pidió: abrir otro no borra que este se recibió.
  const [recibidos, setRecibidos] = useState<readonly string[]>([]);
  const suyo = planes.find((p) => p.esElSuyo);
  // El asunto llega con los catálogos: sin él, un servidor de antes rechazaría el pedido.
  const seRecibe = escribanos?.asuntosAparte?.some((a) => a.codigo === OTRO_PLAN) === true;
  return (
    <>
      <Encabezado
        conLuz
        titulo={texto("talento.planes.titulo")}
        bajada={texto("talento.planes.bajada")}
      />
      {suyo ? <SuPlanHoy plan={suyo} uso={uso} /> : null}
      <Rejilla
        nombre={texto("talento.planes.los_planes")}
        columnas={3}
        elementos={planes.map((p) => ({
          clave: p.codigo,
          nodo: (
            <UnPlan
              plan={p}
              sePide={!p.esElSuyo && !p.esDeFabrica}
              recibido={recibidos.includes(p.codigo) ? cuenta.correo : null}
              alPedir={seRecibe ? () => setPidiendo(p) : null}
            />
          ),
        }))}
      />
      <QueTraeCadaPlan planes={planes} />
      <Tarjeta titulo={texto("talento.planes.gratis_en_todos")}>
        <ListaDePuntos
          puntos={[
            texto("talento.planes.gratis.postular"),
            texto("talento.planes.gratis.hablar"),
            texto("talento.planes.gratis.orden"),
          ]}
          icono={<IconoCorrecto />}
        />
      </Tarjeta>
      {pidiendo && escribanos ? (
        <PedirUnPlan
          key={pidiendo.codigo}
          plan={pidiendo}
          cuenta={cuenta}
          negocio={negocio}
          escribanos={escribanos}
          alVolver={() => setPidiendo(null)}
          alRecibir={() => {
            setPidiendo(null);
            setRecibidos((ya) => [...ya, pidiendo.codigo]);
          }}
        />
      ) : null}
    </>
  );
}
