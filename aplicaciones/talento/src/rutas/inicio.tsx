// Avisos, el inicio (RF-TAL-07, EX-08): se ve sin cuenta. La tarjeta de cada aviso no dice qué negocio está
// detrás; el aviso sí.
//
// La portada oscura es una ruta aparte, la de más arriba, y no pide nada: se ve apenas arranca el programa
// (EX-20), sin esperar la cuenta (raiz.tsx), los avisos ni los catálogos, y sigue siendo la misma cuando
// llegan, o si no llegan. Lo que espera es lo de abajo, y dice que está cargando desde el primer momento.
//
// La lista es la ruta madre y el aviso elegido su hija (R12, decisión 8): la lista se pide al entrar, y elegir
// un aviso no la pide otra vez ni pierde lo cargado con «Ver más». Desde 980 px el aviso elegido va al lado,
// y queda en la dirección (`?aviso=`) para volver a él; nunca se pide antes de tocarlo. En el teléfono no hay
// lado: tocar una tarjeta abre la página del aviso, que no pide la lista, y una dirección con `?aviso=` (un
// enlace compartido, una tableta que gira) lleva a esa página.
//
// Cada aviso elegido se pinta de nuevo, con su propia llave: lo que la persona marcó, mandó o leyó en el
// aviso de un negocio (el sí a que vea su nombre, un reporte, «Ya postuló») no pasa al de otro.
//
// Lo que la portada le decía al negocio está en su propia página, «Para negocios» (R12, T44).
import type { Catalogos, ListaPublica } from "@coddvisor/empleo/contratos";
import { existe, texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  Encabezado,
  IconoAlerta,
  IconoBuscar,
  ListaYDetalle,
  Pagina,
  useLadoALado,
  Vacio,
} from "@coddvisor/ui-web";
import { createRoute, Outlet, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import { useDelMarco } from "../cuenta-que-mira.ts";
import { Cargando } from "../estados.tsx";
import { listaConLoCargado, recordarLista } from "../lo-cargado.ts";
import { AvisoAbierto, leerAviso } from "../piezas/aviso.tsx";
import { TarjetaDeAviso } from "../piezas/tarjeta-de-aviso.tsx";
import { raiz } from "./raiz.tsx";

const DATOS = {
  lado: "persona",
  pestana: "avisos",
  ancho: "ancha",
  portada: true,
  sinEsperarLaCuenta: true,
} as const;

function Inicio() {
  return (
    <>
      <Encabezado
        portada="alta"
        antetitulo={texto("talento.inicio.antetitulo")}
        titulo={texto("talento.inicio.titulo")}
        bajada={texto("talento.inicio.bajada")}
      />
      <Pagina ancho={DATOS.ancho}>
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

/** La lista pública, con «Ver más» por cursor, y el aviso elegido a su lado. */
function ListaDeAvisos({
  inicial,
  cat,
  elegido,
}: {
  inicial: ListaPublica;
  cat: Catalogos;
  elegido: string | undefined;
}) {
  // Quien abre un aviso y vuelve sigue donde estaba (lo-cargado.ts).
  const [{ avisos, siguiente }, setLista] = useState(() => listaConLoCargado(inicial));
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ladoALado = useLadoALado();
  const navigate = useNavigate();

  // Sin lado no hay dónde mostrar el aviso elegido junto a la lista: va a su página. `?aviso=` lleva el
  // identificador, y la dirección de antes (/trabajos/$id) lleva a la que se lee (RF-TAL-31).
  useEffect(() => {
    if (elegido && !ladoALado)
      void navigate({ to: "/trabajos/$id", params: { id: elegido }, replace: true });
  }, [elegido, ladoALado, navigate]);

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

  return (
    <ListaYDetalle
      nombreDeLaLista={texto("talento.publico.titulo")}
      elementos={avisos.map((a) => ({
        clave: a.id,
        nodo: (
          <TarjetaDeAviso
            aviso={a}
            cat={cat}
            href={`/aviso/${encodeURIComponent(a.direccion)}`}
            elegida={a.id === elegido}
            alTocar={(e) => {
              // Con lado, el aviso se abre al lado y la lista se queda; sin él, el enlace lleva a su página.
              if (!ladoALado) return;
              e.preventDefault();
              // La lista se queda donde estaba: elegir no la sube al principio.
              void navigate({ to: "/", search: { aviso: a.id }, resetScroll: false });
            }}
          />
        ),
      }))}
      vacio={<Vacio titulo={texto("talento.publico.vacio")} icono={<IconoBuscar />} />}
      pie={
        <>
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
          {siguiente ? (
            <Boton intent="secundario" ancho="completo" cargando={cargando} onClick={mas}>
              {texto("talento.publico.mas")}
            </Boton>
          ) : null}
        </>
      }
      nombreDelDetalle={texto("talento.publico.elegido")}
      detalle={elegido ? <Outlet /> : null}
      sinElegir={texto("talento.publico.sin_elegir")}
      iconoSinElegir={<IconoBuscar />}
    />
  );
}

/** Bajo la portada, que ya puso el título de la página: aquí no va otro. */
function ListaQueNoCarga() {
  return <AvisoDeError>{texto("talento.publico.no_carga")}</AvisoDeError>;
}

function Avisos() {
  const { trabajos, cat } = avisosPublicos.useLoaderData();
  const { aviso } = avisosPublicos.useSearch();
  if (!trabajos || !cat) return <ListaQueNoCarga />;
  return <ListaDeAvisos inicial={trabajos} cat={cat} elegido={aviso} />;
}

/** La lista: la ruta madre del aviso elegido. Se pide al entrar, no al elegir un aviso. */
export const avisosPublicos = createRoute({
  getParentRoute: () => portadaDelInicio,
  id: "avisos-publicos",
  staticData: DATOS,
  validateSearch: (s: Record<string, unknown>): { aviso?: string } =>
    typeof s.aviso === "string" && s.aviso !== "" ? { aviso: s.aviso } : {},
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
  errorComponent: ListaQueNoCarga,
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
  avisosPublicos.update({ staticData: DATOS, pendingMs: 1_000, pendingMinMs: 500 });
}

function AvisoElegido() {
  const leido = inicio.useLoaderData();
  // Postular y Reportar son de quien mira: hasta saber quién es, no se ofrecen a nadie (RF-TAL-10).
  if (useDelMarco() === null) return <Cargando />;
  if (!leido) return <Vacio titulo={texto("talento.errores.no_encontrado")} />;
  return <AvisoAbierto key={leido.ficha.id} ficha={leido.ficha} cat={leido.cat} compacto />;
}

/** Si el aviso elegido no llega, lo dice al lado: la lista sigue entera y es la única página. */
function ErrorDelAvisoElegido({ error }: { error: unknown }) {
  const router = useRouter();
  const clave =
    error instanceof Error && existe(error.message)
      ? error.message
      : "identidad.errores.algo_fallo";
  return (
    <Vacio icono={<IconoAlerta />} titulo={texto("talento.publico.no_carga_aviso")}>
      <AvisoDeError>{texto(clave)}</AvisoDeError>
      <Boton intent="secundario" ancho="completo" onClick={() => router.invalidate()}>
        {texto("talento.error.reintentar")}
      </Boton>
    </Vacio>
  );
}

/** El aviso elegido: la ruta hija. Sin aviso en la dirección, no pide nada. */
export const inicio = createRoute({
  getParentRoute: () => avisosPublicos,
  path: "/",
  staticData: DATOS,
  loaderDeps: ({ search }) => ({ aviso: search.aviso }),
  loader: ({ deps }) => (deps.aviso ? leerAviso(deps.aviso) : null),
  component: AvisoElegido,
  errorComponent: ErrorDelAvisoElegido,
});
