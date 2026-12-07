// Lo público de Talento (RF-TAL-07): la lista de trabajos y la ficha de cada
// uno, sin cuenta. La lista no dice qué negocio está detrás ni la dirección;
// la ficha dice su nombre (nunca el de una persona con RUC 10) y la insignia.
// Desde la ficha se postula (RF-TAL-08): sin cuenta, a entrar; con el perfil
// incompleto, al perfil; si no, se elige la opción, se acepta el
// consentimiento vigente y se envía.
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
import { createRoute, notFound, useRouter } from "@tanstack/react-router";
import { type FormEvent, useRef, useState } from "react";
import { pedir } from "../api.ts";
import { catalogos, nombre } from "../catalogos.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { fecha } from "../formato.ts";
import { detalleDeOpcion, resumenDeOpcion, sueldoDeOpcion } from "../opciones.ts";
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

export async function primeraPagina(): Promise<ListaPublica> {
  const r = await pedir<ListaPublica>("/api/talento/publico/avisos");
  if (r.ok) return r.datos;
  throw new Error(r.clave);
}

/** La lista pública, con «Ver más» por cursor. Se usa en el inicio. */
export function ListaDeTrabajos({ inicial, cat }: { inicial: ListaPublica; cat: Catalogos }) {
  const [avisos, setAvisos] = useState(inicial.avisos);
  const [siguiente, setSiguiente] = useState(inicial.siguiente);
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
    setAvisos((a) => [...a, ...r.datos.avisos]);
    setSiguiente(r.datos.siguiente);
  }

  return (
    <>
      <Titulo nivel={2}>{texto("talento.publico.titulo")}</Titulo>
      {avisos.length === 0 ? (
        <Parrafo tono="suave">{texto("talento.publico.vacio")}</Parrafo>
      ) : null}
      {avisos.map((a) => (
        <Tarjeta key={a.id} titulo={a.puesto}>
          <Parrafo tono="suave">
            {texto("talento.publico.publicado", { fecha: fecha(a.publicadoEn) })}
          </Parrafo>
          <ListaDeDatos
            datos={conValor([
              { etiqueta: texto("talento.publico.distrito"), valor: a.distrito },
              { etiqueta: texto("talento.publico.oficio"), valor: nombre(cat.oficios, a.oficio) },
              ...datosDeLasOpciones(a.opciones),
            ])}
          />
          <EnlaceALaPagina to="/trabajos/$id" params={{ id: a.id }}>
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
      <Parrafo tono="suave">
        {texto("talento.publico.publicado", { fecha: fecha(a.publicadoEn) })}
      </Parrafo>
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
      <EnlaceALaPagina to="/">{texto("talento.publico.volver")}</EnlaceALaPagina>
    </>
  );
}

/** Lo que se ofrece después de un error al postular, según cuál fue. */
const SALIDA: Readonly<Record<string, "perfil" | "postulaciones">> = {
  "talento.errores.perfil_incompleto": "perfil",
  "talento.errores.ya_postulo": "postulaciones",
  "talento.errores.cupo_lleno": "postulaciones",
};

/** Postular: la hoja que se abre en la misma ficha, sin perder el aviso de vista. */
function Postular({ ficha: a, cat }: { ficha: FichaPublica; cat: Catalogos }) {
  const router = useRouter();
  const [abierta, setAbierta] = useState(false);
  const [revisando, setRevisando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<{ texto: string; salida?: string } | null>(null);
  const [faltan, setFaltan] = useState<ReadonlySet<"opcion" | "acepto">>(new Set());
  const titulo = useRef<HTMLDivElement>(null);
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
    requestAnimationFrame(() => titulo.current?.focus());
  }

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
    setEnviando(true);
    const r = await pedir<Postulado>("/api/talento/postulaciones", {
      metodo: "POST",
      cuerpo: {
        opId: crypto.randomUUID(),
        opcionId,
        numeroDeVersion: a.numeroDeVersion,
        consentimiento: cat.consentimiento.numero,
      },
    });
    setEnviando(false);
    if (r.ok)
      return void (await router.navigate({
        to: "/mis-postulaciones/$id",
        params: { id: r.datos.id },
      }));
    if (r.clave === "talento.errores.sin_sesion")
      return void (await router.navigate({ to: "/entrar" }));
    const salida = SALIDA[r.clave];
    setError({
      texto:
        r.clave === "talento.errores.cupo_lleno" && r.detalle?.[0]
          ? texto(r.clave, { fecha: fecha(r.detalle[0]) })
          : texto(r.clave),
      ...(salida ? { salida } : {}),
    });
    // El aviso o el consentimiento cambiaron: se vuelve a leer la ficha.
    if (r.clave === "talento.errores.postular_cambio") await router.invalidate();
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
    <Tarjeta>
      <div ref={titulo} tabIndex={-1}>
        <Titulo nivel={2}>{texto("talento.postular.titulo")}</Titulo>
      </div>
      {cat.consentimiento ? (
        <Formulario onSubmit={enviar}>
          <Eleccion
            leyenda={texto("talento.postular.opcion")}
            name="opcion"
            elegida={unaSola}
            opciones={a.opciones.map((o) => ({ valor: o.id, texto: resumenDeOpcion(o) }))}
            error={faltan.has("opcion") ? texto("talento.postular.elija_opcion") : undefined}
          />
          <Casilla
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

export const ficha = createRoute({
  getParentRoute: () => raiz,
  path: "/trabajos/$id",
  loader: async ({ params }) => {
    const [r, cat] = await Promise.all([
      pedir<FichaPublica>(`/api/talento/publico/avisos/${params.id}`),
      catalogos(),
    ]);
    if (!r.ok) {
      if (r.estado === 404) throw notFound();
      throw new Error(r.clave);
    }
    return { ficha: r.datos, cat };
  },
  component: Ficha,
});
