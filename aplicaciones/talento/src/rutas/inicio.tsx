// Avisos, el inicio (RF-TAL-07, EX-08): se ve sin cuenta. La portada oscura la pinta el marco, con lo que
// declara la ruta. La tarjeta de cada aviso no dice qué negocio está detrás; el aviso sí.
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
// Lo que antes decía la portada al negocio sigue al pie de la lista hasta que tenga su página, «Para
// negocios» (R12, solicitud 4b).
import type { Catalogos, ListaPublica } from "@coddvisor/empleo/contratos";
import { existe, texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  IconoAlerta,
  IconoBuscar,
  ListaYDetalle,
  Parrafo,
  Tarjeta,
  useLadoALado,
  Vacio,
} from "@coddvisor/ui-web";
import { createRoute, Outlet, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { listaConLoCargado, recordarLista } from "../lo-cargado.ts";
import { AvisoAbierto, leerAviso } from "../piezas/aviso.tsx";
import { TarjetaDeAviso } from "../piezas/tarjeta-de-aviso.tsx";
import { raiz } from "./raiz.tsx";

const DATOS = {
  lado: "persona",
  pestana: "avisos",
  ancho: "ancha",
  portada: {
    antetitulo: "talento.inicio.antetitulo",
    titulo: "talento.inicio.titulo",
    bajada: "talento.inicio.bajada",
  },
} as const;

async function primeraPagina(): Promise<ListaPublica> {
  const r = await pedir<ListaPublica>("/api/talento/publico/avisos");
  if (r.ok) return r.datos;
  throw new Error(r.clave);
}

/** Lo que hoy se le dice al negocio, como algo secundario: la acción de la página es elegir un aviso. */
function ParaNegocios({ conCuenta }: { conCuenta: boolean }) {
  return (
    <Tarjeta titulo={texto("talento.inicio.negocios")}>
      <Parrafo>{texto("talento.inicio.texto")}</Parrafo>
      {conCuenta ? (
        <BotonALaPagina to="/cuenta" intent="secundario" ancho="completo">
          {texto("talento.inicio.ir_a_cuenta")}
        </BotonALaPagina>
      ) : (
        <BotonALaPagina to="/entrar" intent="secundario" ancho="completo">
          {texto("talento.inicio.entrar")}
        </BotonALaPagina>
      )}
    </Tarjeta>
  );
}

/** La lista pública, con «Ver más» por cursor, y el aviso elegido a su lado. */
function ListaDeAvisos({
  inicial,
  cat,
  elegido,
  conCuenta,
}: {
  inicial: ListaPublica;
  cat: Catalogos;
  elegido: string | undefined;
  conCuenta: boolean;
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
          <ParaNegocios conCuenta={conCuenta} />
        </>
      }
      nombreDelDetalle={texto("talento.publico.elegido")}
      detalle={elegido ? <Outlet /> : null}
      sinElegir={texto("talento.publico.sin_elegir")}
      iconoSinElegir={<IconoBuscar />}
    />
  );
}

function Avisos() {
  const { trabajos, cat } = avisosPublicos.useLoaderData();
  // Si entró ya lo leyó el marco (raiz.tsx): no se pregunta otra vez.
  const conCuenta = raiz.useLoaderData().quien.entro;
  const { aviso } = avisosPublicos.useSearch();
  if (!trabajos || !cat)
    return (
      <>
        <AvisoDeError>{texto("talento.publico.no_carga")}</AvisoDeError>
        <ParaNegocios conCuenta={conCuenta} />
      </>
    );
  return <ListaDeAvisos inicial={trabajos} cat={cat} elegido={aviso} conCuenta={conCuenta} />;
}

/** La lista: la ruta madre. Se pide al entrar, no al elegir un aviso. */
export const avisosPublicos = createRoute({
  getParentRoute: () => raiz,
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
});

function AvisoElegido() {
  const leido = inicio.useLoaderData();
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
