// Avisos, el inicio (RF-TAL-07, EX-08): se ve sin cuenta. La tarjeta de cada aviso no dice qué negocio está
// detrás; el aviso sí.
//
// La portada oscura es una ruta aparte, la de más arriba, y no pide nada: se ve apenas arranca el programa
// (EX-20), sin esperar la cuenta (raiz.tsx), los avisos ni los catálogos, y sigue siendo la misma cuando
// llegan, o si no llegan. Lo que espera es lo de abajo, y dice que está cargando desde el primer momento.
// Le habla a quien tiene un negocio (R36): mientras no se sabe quién mira, se ve como a una visita. La bajada
// es una sola para todos: otra, más larga, agregaba una línea en el teléfono al llegar la cuenta (EX-20).
//
// Las tarjetas van en dos columnas en la computadora y cada una abre la página de su aviso. Una dirección
// con `?aviso=` (un enlace compartido de cuando el aviso se abría al lado) lleva a esa página sin pedir la
// lista.
import type { Catalogos, ListaPublica } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  BotonEnlace,
  ConIcono,
  Encabezado,
  FilaDeBotones,
  IconoBuscar,
  IconoDocumento,
  ListaDePasos,
  Pagina,
  Parrafo,
  Pila,
  Rejilla,
  Tarjeta,
  Titulo,
  Vacio,
} from "@coddvisor/ui-web";
import { createRoute, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { type ReactNode, useLayoutEffect, useState } from "react";
import { TRABAJOS } from "../ancla-de-los-trabajos.ts";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import { useDelMarco } from "../cuenta-que-mira.ts";
import { empezarEnLosTrabajos } from "../desplazamiento.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { pasoABuscarTrabajo } from "../lado-elegido.ts";
import { listaConLoCargado, recordarLista } from "../lo-cargado.ts";
import { laPuertaVaArriba } from "../lugar-de-la-puerta.ts";
import { ladoDelMenu } from "../menu.ts";
import { TarjetaDeAviso } from "../piezas/tarjeta-de-aviso.tsx";
import { raiz } from "./raiz.tsx";

const DATOS = {
  lado: "persona",
  pestana: "avisos",
  ancho: "ancha",
  portada: true,
  sinEsperarLaCuenta: true,
  valeParaLosDos: true,
} as const;

/** Los tres pasos de un negocio, junto al título en la computadora. */
const PASOS = [
  { nombre: "talento.inicio.paso_registre", texto: "talento.inicio.paso_registre_texto" },
  { nombre: "talento.inicio.paso_publique", texto: "talento.inicio.paso_publique_texto" },
  { nombre: "talento.inicio.paso_responda", texto: "talento.inicio.paso_responda_texto" },
] as const;

const pasos = () => PASOS.map((p) => ({ nombre: texto(p.nombre), texto: texto(p.texto) }));

function Inicio() {
  const quien = useDelMarco()?.quien;
  const porElEnlace = useLocation({ select: (l) => l.hash === TRABAJOS });
  useLayoutEffect(empezarEnLosTrabajos, []);
  return (
    <>
      <Encabezado
        portada="alta"
        titulo={texto("talento.inicio.titulo")}
        bajada={texto("talento.inicio.bajada")}
        acciones={
          quien?.entro ? (
            <BotonALaPagina to="/cuenta" intent="secundario">
              {texto("talento.para_negocios.ir_a_cuenta")}
            </BotonALaPagina>
          ) : (
            <BotonALaPagina to="/para-negocios" intent="principal">
              {texto("talento.inicio.entrar")}
            </BotonALaPagina>
          )
        }
        lado={<ListaDePasos pasos={pasos()} />}
      />
      <Pagina ancho={DATOS.ancho} ancla={TRABAJOS} llena={porElEnlace}>
        <Outlet />
      </Pagina>
    </>
  );
}

/** La portada, con lo demás debajo. Sin `loader`: no espera a nadie. */
export const portadaDelInicio = createRoute({
  getParentRoute: () => raiz,
  id: "portada-del-inicio",
  staticData: DATOS,
  component: Inicio,
});

async function primeraPagina(): Promise<ListaPublica> {
  const r = await pedir<ListaPublica>("/api/talento/publico/avisos");
  if (r.ok) return r.datos;
  throw new Error(r.clave);
}

/** La lista pública, con «Ver más» por cursor. */
function ListaDeAvisos({
  inicial,
  cat,
  puerta,
}: {
  inicial: ListaPublica;
  cat: Catalogos;
  puerta: ReactNode;
}) {
  // Quien abre un aviso y vuelve sigue donde estaba (lo-cargado.ts).
  const [{ avisos, siguiente }, setLista] = useState(() => listaConLoCargado(inicial));
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function mas() {
    if (!siguiente) return;
    setCargando(true);
    const r = await pedir<ListaPublica>(
      `/api/talento/publico/avisos?cursor=${encodeURIComponent(siguiente)}`,
    );
    setCargando(false);
    if (!r.ok) return setError(texto(r.clave));
    setLista(
      recordarLista({ avisos: [...avisos, ...r.datos.avisos], siguiente: r.datos.siguiente }),
    );
  }

  const titulo = texto("talento.publico.titulo");
  return (
    <Pila>
      <Titulo nivel={2}>{titulo}</Titulo>
      {puerta}
      {avisos.length === 0 ? (
        <Vacio titulo={texto("talento.publico.vacio")} icono={<IconoBuscar />} />
      ) : (
        <Rejilla
          nombre={titulo}
          elementos={avisos.map((a) => ({
            clave: a.id,
            nodo: (
              <TarjetaDeAviso
                aviso={a}
                cat={cat}
                href={`/aviso/${encodeURIComponent(a.direccion)}`}
              />
            ),
          }))}
        />
      )}
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {siguiente ? (
        <FilaDeBotones>
          <Boton intent="secundario" cargando={cargando} onClick={mas}>
            {texto("talento.publico.mas")}
          </Boton>
        </FilaDeBotones>
      ) : null}
    </Pila>
  );
}

/** Bajo la portada, que ya puso el título de la página: aquí no va otro. */
function ListaQueNoCarga() {
  return <AvisoDeError>{texto("talento.publico.no_carga")}</AvisoDeError>;
}

/**
 * La puerta del CV a toques (RF-TAL-29), para quien busca trabajo, con cuenta o sin ella; del lado de un negocio no va
 * (RF-TAL-59). Por eso espera a saber quién mira, y el pie con ella (raiz.tsx): no aparece para después irse. Es un enlace
 * común y no uno del enrutador: el CV es otra página, que no trae esta web (RF-TAL-27).
 */
function PuertaDelCv({ nivel = 2 }: { readonly nivel?: 2 | 3 }) {
  const marco = useDelMarco();
  if (marco === null) return null;
  if (ladoDelMenu(DATOS, marco.quien, pasoABuscarTrabajo(marco.huella)) === "negocio") return null;
  return (
    <Tarjeta>
      <ConIcono icono={<IconoDocumento />} titulo={texto("talento.inicio.cv")} nivel={nivel}>
        <Parrafo tono="suave">{texto("talento.inicio.cv_texto")}</Parrafo>
      </ConIcono>
      <FilaDeBotones>
        <BotonEnlace href="/cv">{texto("talento.inicio.cv_boton")}</BotonEnlace>
      </FilaDeBotones>
    </Tarjeta>
  );
}

/** Los avisos no se pudieron mostrar; la puerta no depende de ellos. */
function SinAvisos() {
  return (
    <Pila espacio="grande">
      <ListaQueNoCarga />
      <PuertaDelCv />
    </Pila>
  );
}

/**
 * La puerta va debajo de «Trabajos publicados», donde se ve sin bajar toda la lista. Si los avisos llegaron antes que la
 * cuenta, va al final y ahí se queda, también al volver: los avisos no la esperan, y ponerla arriba después los
 * empujaría (EX-20).
 */
function Avisos() {
  const { trabajos, cat } = inicio.useLoaderData();
  const seSabeQuienMira = useDelMarco() !== null;
  const [arriba] = useState(() => laPuertaVaArriba(seSabeQuienMira));
  if (!trabajos || !cat) return <SinAvisos />;
  return (
    <Pila espacio="grande">
      <ListaDeAvisos
        inicial={trabajos}
        cat={cat}
        puerta={arriba ? <PuertaDelCv nivel={3} /> : null}
      />
      {arriba ? null : <PuertaDelCv />}
    </Pila>
  );
}

/** La lista. Se pide al entrar. */
export const inicio = createRoute({
  getParentRoute: () => portadaDelInicio,
  path: "/",
  staticData: DATOS,
  validateSearch: (s: Record<string, unknown>): { aviso?: string } =>
    typeof s.aviso === "string" && s.aviso !== "" ? { aviso: s.aviso } : {},
  // `?aviso=` lleva el identificador, y la dirección de antes (/trabajos/$id) lleva a la que se lee
  // (RF-TAL-31).
  beforeLoad: ({ search }) => {
    if (search.aviso)
      throw redirect({ to: "/trabajos/$id", params: { id: search.aviso }, replace: true });
  },
  loader: async () => {
    // Si la lista no llega, el inicio igual se ve: entrar no depende de ella.
    const [trabajos, cat] = await Promise.all([
      primeraPagina().catch(() => null),
      catalogos().catch(() => null),
    ]);
    return { trabajos, cat };
  },
  shouldReload: ({ cause }) => cause === "enter",
  component: Avisos,
  errorComponent: SinAvisos,
  // Al arrancar, «Cargando» sale con la portada, no un segundo después, y se va apenas llega la lista.
  pendingMs: 0,
  pendingMinMs: 0,
});

/**
 * Lo que sigue al arranque: ya hay una página que mirar, y sigue a la vista hasta un segundo, como al ir a
 * cualquier otra. Si la portada la quitara al instante, «Atrás» con la lista en camino la traería con lo que se
 * leyó al abrirla, aunque su ruta no lo guarde (`gcTime: 0`): Mi perfil, vacío, recién guardado (EX-12).
 */
export function esperarAntesDeQuitarLaAnterior(): void {
  // Los tiempos de fábrica del enrutador, los de las demás páginas.
  inicio.update({ staticData: DATOS, pendingMs: 1_000, pendingMinMs: 500 });
}
