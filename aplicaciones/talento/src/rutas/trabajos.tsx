// Lo público de Talento (RF-TAL-07): la lista de trabajos y la ficha de cada
// uno, sin cuenta. La lista no dice qué negocio está detrás ni la dirección;
// la ficha dice su nombre (nunca el de una persona con RUC 10) y la insignia.
// Desde la ficha se postula (RF-TAL-08): sin cuenta, a entrar; con el perfil
// incompleto, al perfil; si no, se elige la opción, se acepta el
// consentimiento vigente y se envía. Y se reporta (RF-TAL-17), sin cuenta.
import type { Catalogos, FichaPublica, ListaPublica, Postulado } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  Casilla,
  Eleccion,
  Formulario,
  ListaDeDatos,
  Parrafo,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, notFound, redirect, useRouter } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { catalogos, nombre } from "../catalogos.ts";
import { operar, pedir } from "../cliente.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { AvisoNoEsta } from "../estados.tsx";
import { textoDelFallo } from "../fallo.ts";
import { frase } from "../formato.ts";
import { listaConLoCargado, olvidarAviso, recordarLista } from "../lo-cargado.ts";
import { detalleDeOpcion, resumenDeOpcion, sueldoDeOpcion } from "../opciones.ts";
import { ReportarAviso } from "../reportar.tsx";
import { miPerfil, perfilCompleto } from "./perfil.tsx";
import { raiz } from "./raiz.tsx";

type Opciones = ListaPublica["avisos"][number]["opciones"];

function datosDeLasOpciones(opciones: Opciones) {
  return opciones.map((o) => ({
    etiqueta: sueldoDeOpcion(o) ?? "",
    valor: detalleDeOpcion(o) ?? "",
  }));
}

/** Un dato vacío no se muestra: un rótulo sin valor no le dice nada a nadie. */
const conValor = <T extends { valor: string }>(datos: T[]) => datos.filter((d) => d.valor !== "");

/** Cuándo se publicó un aviso, junto a él: «Publicado hoy», «Publicado ayer» o con su fecha (EX-19). */
const PUBLICADO = {
  hoy: "talento.publico.publicado_hoy",
  ayer: "talento.publico.publicado_ayer",
  otro: "talento.publico.publicado",
} as const;

export async function primeraPagina(): Promise<ListaPublica> {
  const r = await pedir<ListaPublica>("/api/talento/publico/avisos");
  if (r.ok) return r.datos;
  throw new Error(r.clave);
}

/** La lista pública, con «Ver más» por cursor. Se usa en el inicio. */
export function ListaDeTrabajos({ inicial, cat }: { inicial: ListaPublica; cat: Catalogos }) {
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

  return (
    <>
      <Titulo nivel={2}>{texto("talento.publico.titulo")}</Titulo>
      {avisos.length === 0 ? (
        <Parrafo tono="suave">{texto("talento.publico.vacio")}</Parrafo>
      ) : null}
      {avisos.map((a) => (
        <Tarjeta key={a.id} titulo={a.puesto}>
          <Parrafo tono="suave">{frase(PUBLICADO, a.publicadoEn)}</Parrafo>
          <ListaDeDatos
            datos={conValor([
              { etiqueta: texto("talento.publico.distrito"), valor: a.distrito },
              { etiqueta: texto("talento.publico.oficio"), valor: nombre(cat.oficios, a.oficio) },
              ...datosDeLasOpciones(a.opciones),
            ])}
          />
          <EnlaceALaPagina to="/aviso/$direccion" params={{ direccion: a.direccion }}>
            {texto("talento.publico.ver")}
          </EnlaceALaPagina>
        </Tarjeta>
      ))}
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {siguiente ? (
        <Boton intent="secundario" ancho="completo" cargando={cargando} onClick={mas}>
          {texto("talento.publico.mas")}
        </Boton>
      ) : null}
    </>
  );
}

function Ficha() {
  const { ficha: a, cat } = ficha.useLoaderData();
  return (
    <>
      <Titulo>{a.puesto}</Titulo>
      <Parrafo tono="suave">{frase(PUBLICADO, a.publicadoEn)}</Parrafo>
      {a.rucActivoYHabido ? <Parrafo>{texto("talento.publico.insignia")}</Parrafo> : null}
      <Tarjeta>
        <ListaDeDatos
          datos={conValor([
            {
              etiqueta: texto("talento.publico.negocio"),
              valor: a.nombrePublico ?? texto("talento.publico.negocio_persona"),
            },
            { etiqueta: texto("talento.publico.distrito"), valor: a.distrito },
            { etiqueta: texto("talento.publico.oficio"), valor: nombre(cat.oficios, a.oficio) },
            { etiqueta: texto("talento.publico.tareas"), valor: a.tareas },
            {
              etiqueta: texto("talento.publico.experiencia"),
              valor: texto(
                a.pideExperiencia
                  ? "talento.editor.experiencia_si"
                  : "talento.editor.experiencia_no",
              ),
            },
            ...datosDeLasOpciones(a.opciones),
          ])}
        />
      </Tarjeta>
      <Postular ficha={a} cat={cat} />
      <ReportarAviso
        clave={`reportar:${a.id}`}
        ruta={`/api/talento/publico/avisos/${a.id}/reportes`}
        cat={cat}
      />
      <EnlaceALaPagina to="/">{texto("talento.publico.volver")}</EnlaceALaPagina>
    </>
  );
}

/** Lo que se ofrece después de un error al postular, según cuál fue. */
const SALIDA: Readonly<Record<string, "perfil" | "postulaciones">> = {
  "talento.errores.perfil_incompleto": "perfil",
  "talento.errores.menor_de_edad": "perfil",
  "talento.errores.ya_postulo": "postulaciones",
  "talento.errores.cupo_lleno": "postulaciones",
};

/**
 * Lo vigente, según el servidor, cuando el aviso o el consentimiento cambiaron
 * (CV062: [versión del aviso, versión del consentimiento]). La ficha y los
 * catálogos se guardan un rato en el navegador: al volver a pedirlos, se pide
 * sin caché, y el siguiente intento lleva estas versiones aunque lo guardado
 * todavía no las tenga.
 */
interface Vigente {
  readonly numeroDeVersion: number;
  readonly consentimiento: number;
}
let pedirSinCache = false;

function vigenteDelDetalle(detalle: readonly string[] | undefined): Vigente | null {
  const [aviso, consentimiento] = (detalle ?? []).map(Number);
  return Number.isInteger(aviso) && Number.isInteger(consentimiento)
    ? { numeroDeVersion: aviso as number, consentimiento: consentimiento as number }
    : null;
}

/** Postular: la hoja que se abre en la misma ficha, sin perder el aviso de vista. */
function Postular({ ficha: a, cat }: { ficha: FichaPublica; cat: Catalogos }) {
  const router = useRouter();
  const [abierta, setAbierta] = useState(false);
  const [vigente, setVigente] = useState<Vigente | null>(null);
  const [revisando, setRevisando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<{ texto: string; salida?: string } | null>(null);
  const [faltan, setFaltan] = useState<ReadonlySet<"opcion" | "acepto">>(new Set());
  const titulo = useRef<HTMLHeadingElement>(null);
  const unaSola = a.opciones.length === 1 ? (a.opciones[0]?.id ?? null) : null;

  async function abrir() {
    setError(null);
    setRevisando(true);
    // Sin cuenta, a entrar (lo hace miPerfil); con el perfil incompleto, al perfil.
    try {
      const perfil = await miPerfil();
      if (!perfilCompleto(perfil))
        return void (await router.navigate({ to: "/perfil", search: { aviso: a.id } }));
    } catch (e) {
      setRevisando(false);
      if (e instanceof Error) return setError({ texto: texto(e.message) });
      return void (await router.navigate({ to: "/entrar" }));
    }
    setRevisando(false);
    setAbierta(true);
  }

  // Abierta, la hoja se lleva a la vista y el foco cae en su título, con su anillo.
  useEffect(() => {
    if (!abierta) return;
    const t = titulo.current;
    t?.scrollIntoView({ block: "start" });
    t?.focus({ preventScroll: true });
  }, [abierta]);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const opcionId = String(f.get("opcion") ?? "");
    const acepto = f.get("acepto") !== null;
    const falta = new Set<"opcion" | "acepto">();
    if (opcionId === "") falta.add("opcion");
    if (!acepto) falta.add("acepto");
    setFaltan(falta);
    setError(null);
    if (falta.size > 0 || !cat.consentimiento) {
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    // Sigue enviando hasta que la página termina de cambiar o de volver a leerse:
    // mientras tanto, el botón no manda una segunda postulación.
    setEnviando(true);
    try {
      const r = await operar<Postulado>(`postular:${a.id}`, "/api/talento/postulaciones", {
        cuerpo: {
          opcionId,
          numeroDeVersion: Math.max(a.numeroDeVersion, vigente?.numeroDeVersion ?? 0),
          consentimiento: Math.max(cat.consentimiento.numero, vigente?.consentimiento ?? 0),
        },
      });
      if (r.ok)
        return void (await router.navigate({
          to: "/mis-postulaciones/$id",
          params: { id: r.datos.id },
        }));
      if (r.clave === "talento.errores.sin_sesion")
        return void (await router.navigate({ to: "/entrar" }));
      const salida = SALIDA[r.clave];
      setError({
        texto: textoDelFallo(r),
        ...(salida ? { salida } : {}),
      });
      // El aviso o el consentimiento cambiaron: se vuelve a leer la ficha, sin caché.
      // Sin `sync`, el enrutador la vuelve a leer por detrás y la espera termina antes.
      if (r.clave === "talento.errores.postular_cambio") {
        setVigente(vigenteDelDetalle(r.detalle));
        pedirSinCache = true;
        await router.invalidate({ sync: true });
      }
    } finally {
      setEnviando(false);
    }
  }

  const aviso = error ? (
    <AvisoDeError>
      {error.texto}
      {error.salida === "perfil" ? (
        <EnlaceALaPagina to="/perfil" search={{ aviso: a.id }}>
          {texto("talento.postular.ir_al_perfil")}
        </EnlaceALaPagina>
      ) : null}
      {error.salida === "postulaciones" ? (
        <EnlaceALaPagina to="/mis-postulaciones">
          {texto("talento.postular.ver_mis_postulaciones")}
        </EnlaceALaPagina>
      ) : null}
    </AvisoDeError>
  ) : null;

  if (!abierta)
    return (
      <>
        {aviso}
        <Boton intent="principal" ancho="completo" cargando={revisando} onClick={abrir}>
          {texto("talento.postular.boton")}
        </Boton>
      </>
    );

  return (
    <Tarjeta titulo={texto("talento.postular.titulo")} refDelTitulo={titulo}>
      {cat.consentimiento ? (
        <Formulario onSubmit={enviar}>
          <Eleccion
            key={a.numeroDeVersion}
            leyenda={texto("talento.postular.opcion")}
            name="opcion"
            elegida={unaSola}
            opciones={a.opciones.map((o) => ({ valor: o.id, texto: resumenDeOpcion(o) }))}
            error={faltan.has("opcion") ? texto("talento.postular.elija_opcion") : undefined}
          />
          <Casilla
            key={cat.consentimiento.numero}
            name="acepto"
            etiqueta={texto(cat.consentimiento.clave)}
            error={faltan.has("acepto") ? texto("talento.postular.acepte") : undefined}
          />
          {aviso}
          <Boton type="submit" intent="principal" ancho="completo" cargando={enviando}>
            {texto(enviando ? "talento.postular.enviando" : "talento.postular.enviar")}
          </Boton>
          <Boton intent="enlace" onClick={() => setAbierta(false)}>
            {texto("talento.postular.cancelar")}
          </Boton>
        </Formulario>
      ) : (
        <AvisoDeError>{texto("talento.errores.postular_no_disponible")}</AvisoDeError>
      )}
    </Tarjeta>
  );
}

/** La ficha pública de un aviso, por su dirección o por su identificador; si no está, lo dice su ruta. */
async function pedirFicha(
  referencia: string,
  opciones: { readonly sinCache?: boolean } = {},
): Promise<FichaPublica> {
  const r = await pedir<FichaPublica>(
    `/api/talento/publico/avisos/${encodeURIComponent(referencia)}`,
    opciones,
  );
  if (r.ok) return r.datos;
  // Lo que el servidor no acepta como referencia tampoco es un aviso.
  if ([400, 404, 422].includes(r.estado)) {
    olvidarAviso(referencia);
    throw notFound();
  }
  throw new Error(r.clave);
}

const lugar = { lado: "persona", pestana: "avisos", ancho: "columna" } as const;

/** La que acaba de leer la dirección de antes: la de ahora no la pide otra vez. Se usa una vez. */
let recienLeida: FichaPublica | null = null;

/** La ficha, por la dirección que se lee y se comparte (RF-TAL-31). */
export const ficha = createRoute({
  getParentRoute: () => raiz,
  path: "/aviso/$direccion",
  staticData: lugar,
  loader: async ({ params }) => {
    const sinCache = pedirSinCache;
    pedirSinCache = false;
    const leida = !sinCache && recienLeida?.direccion === params.direccion ? recienLeida : null;
    recienLeida = null;
    const [f, cat] = await Promise.all([
      leida ?? pedirFicha(params.direccion, { sinCache }),
      catalogos({ sinCache }),
    ]);
    return { ficha: f, cat };
  },
  component: Ficha,
  notFoundComponent: AvisoNoEsta,
});

/** La dirección de antes: lleva a la que se lee, sin perder de dónde venía (?de=). */
export const fichaDeAntes = createRoute({
  getParentRoute: () => raiz,
  path: "/trabajos/$id",
  staticData: lugar,
  loader: async ({ params }) => {
    recienLeida = await pedirFicha(params.id);
    const { direccion } = recienLeida;
    throw redirect({ to: "/aviso/$direccion", params: { direccion }, search: true, replace: true });
  },
  notFoundComponent: AvisoNoEsta,
});
