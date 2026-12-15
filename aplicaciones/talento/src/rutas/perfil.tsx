// Su perfil (RF-TAL-08): lo que ven los negocios cuando la persona postula.
// Se guarda a medias; postular lo pide completo (nombre, fecha de nacimiento,
// distrito y celular). Lleva la versión que se vio: si cambió en otra pestaña,
// no la pisa. Si llegó desde un aviso, al completarlo vuelve a él.
// Lo escrito no se pierde al salir y volver (EX-12): queda un borrador en la
// memoria de la página mientras dure, nunca en el navegador (son datos
// personales). Se borra al guardar, al salir de la cuenta y al olvidarla.
import type {
  Catalogos,
  MiPerfil,
  Perfil,
  PerfilGuardado,
  PerfilParaGuardar,
} from "@coddvisor/empleo/contratos";
import { CELULAR, LIMITES_DEL_PERFIL } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AreaDeTexto,
  AvisoDeError,
  Boton,
  CampoDeTexto,
  Formulario,
  GrupoDeCasillas,
  Parrafo,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { catalogos } from "../catalogos.ts";
import { operar, pedir } from "../cliente.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { raiz } from "./raiz.tsx";

/** Lo que postular pide del perfil, por el nombre de su campo. */
const PARA_POSTULAR = ["nombre", "fechaNacimiento", "distrito", "celular"] as const;

/** Si el perfil tiene lo que postular pide. */
export const perfilCompleto = (p: Perfil | null): p is Perfil =>
  p !== null && PARA_POSTULAR.every((c) => p[c] !== null && p[c] !== "");

/** El perfil de la persona (null si todavía no lo arma), o a entrar si no hay sesión. */
export async function miPerfil(): Promise<Perfil | null> {
  const r = await pedir<MiPerfil>("/api/talento/perfil");
  if (r.ok) return r.datos.perfil;
  if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
  throw new Error(r.clave);
}

/** El celular como lo escribe la persona («987 654 321», «+51-987…»), solo con números. */
const celular = (v: string) => v.replace(/[\s\-().]/g, "");
const vacioANull = (v: string) => (v.trim() === "" ? null : v.trim());

/** Lo que la persona escribió y todavía no guardó, con la versión del perfil que veía. */
interface Borrador {
  readonly version: number | null;
  readonly valores: Readonly<Record<(typeof CAMPOS)[number], string>>;
  readonly oficios: readonly string[];
}
const CAMPOS = [
  "nombre",
  "fechaNacimiento",
  "distrito",
  "celular",
  "presentacion",
  "experiencia",
] as const;

/** En la memoria de la página: un recargo o cerrar la pestaña lo borran, y nada queda en el navegador. */
let borrador: Borrador | null = null;

/** Al salir de la cuenta o al olvidarla: no queda nada escrito de ella. */
export function olvidarBorrador() {
  borrador = null;
}

function leerFormulario(form: HTMLFormElement, version: number | null): Borrador {
  const f = new FormData(form);
  const valores = Object.fromEntries(CAMPOS.map((c) => [c, String(f.get(c) ?? "")])) as Record<
    (typeof CAMPOS)[number],
    string
  >;
  return { version, valores, oficios: f.getAll("oficios").map(String) };
}

function desdeElPerfil(p: Perfil | null): Borrador {
  return {
    version: p?.version ?? null,
    valores: {
      nombre: p?.nombre ?? "",
      fechaNacimiento: p?.fechaNacimiento ?? "",
      distrito: p?.distrito ?? "",
      celular: p?.celular ?? "",
      presentacion: p?.presentacion ?? "",
      experiencia: p?.experiencia ?? "",
    },
    oficios: p?.oficios ?? [],
  };
}

function PaginaDelPerfil() {
  const { perfil, cat } = perfil_.useLoaderData();
  const { aviso } = perfil_.useSearch();
  const router = useRouter();
  // Lo que se muestra: el borrador si quedó uno, o el perfil guardado. El
  // borrador lleva la versión que se veía al escribirlo: si el perfil cambió
  // en otra pestaña, guardar lo dice en vez de pisarlo.
  const [inicial] = useState(() => borrador ?? desdeElPerfil(perfil));
  const [version, setVersion] = useState<number | null>(inicial.version);
  const [faltan, setFaltan] = useState<ReadonlySet<string>>(new Set());
  const [celularMalo, setCelularMalo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const enfocarError = (form: HTMLFormElement) =>
    requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  async function guardar(form: HTMLFormElement) {
    const f = new FormData(form);
    const valor = (n: string) => String(f.get(n) ?? "");
    const datos: Omit<PerfilParaGuardar, "opId" | "version"> = {
      nombre: vacioANull(valor("nombre")),
      fechaNacimiento: vacioANull(valor("fechaNacimiento")),
      distrito: vacioANull(valor("distrito")),
      celular: vacioANull(celular(valor("celular"))),
      presentacion: vacioANull(valor("presentacion")),
      oficios: f.getAll("oficios").map(String),
      experiencia: vacioANull(valor("experiencia")),
    };
    setError(null);
    setGuardado(false);
    setFaltan(new Set());
    const malo = datos.celular !== null && !CELULAR.forma.test(datos.celular);
    setCelularMalo(malo);
    if (malo) return enfocarError(form);

    setGuardando(true);
    const r = await operar<PerfilGuardado>("perfil", "/api/talento/perfil", {
      metodo: "PUT",
      cuerpo: { ...datos, version },
    });
    setGuardando(false);
    if (!r.ok) {
      if (r.estado === 401 || (r.estado === 403 && r.clave === "talento.errores.sin_sesion"))
        return router.navigate({ to: "/entrar" });
      setError(texto(r.clave));
      return enfocarError(form);
    }
    setVersion(r.datos.version);
    borrador = null;
    // Si vino a postular y ya está completo, vuelve al aviso; si no, marca lo que falta.
    const falta = new Set(PARA_POSTULAR.filter((c) => datos[c] === null));
    if (aviso && falta.size === 0)
      return router.navigate({ to: "/trabajos/$id", params: { id: aviso } });
    setGuardado(true);
    if (aviso) {
      setFaltan(falta);
      enfocarError(form);
    }
  }

  const falta = (campo: string) =>
    faltan.has(campo) ? texto("talento.perfil.falta_para_postular") : undefined;

  return (
    <>
      <Titulo>{texto("talento.perfil.titulo")}</Titulo>
      <Parrafo>{texto("talento.perfil.texto")}</Parrafo>
      <Formulario
        onChange={(e) => {
          borrador = leerFormulario(e.currentTarget, version);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          void guardar(e.currentTarget);
        }}
      >
        <CampoDeTexto
          name="nombre"
          etiqueta={texto("talento.perfil.nombre")}
          autoComplete="name"
          defaultValue={inicial.valores.nombre}
          maxLength={LIMITES_DEL_PERFIL.nombre}
          error={falta("nombre")}
        />
        <CampoDeTexto
          name="fechaNacimiento"
          type="date"
          etiqueta={texto("talento.perfil.fecha_nacimiento")}
          ayuda={texto("talento.perfil.fecha_nacimiento_ayuda")}
          autoComplete="bday"
          defaultValue={inicial.valores.fechaNacimiento}
          error={falta("fechaNacimiento")}
        />
        <CampoDeTexto
          name="distrito"
          etiqueta={texto("talento.perfil.distrito")}
          ayuda={texto("talento.perfil.distrito_ayuda")}
          defaultValue={inicial.valores.distrito}
          maxLength={LIMITES_DEL_PERFIL.distrito}
          error={falta("distrito")}
        />
        <CampoDeTexto
          name="celular"
          type="tel"
          inputMode="tel"
          etiqueta={texto("talento.perfil.celular")}
          ayuda={texto("talento.perfil.celular_ayuda")}
          autoComplete="tel"
          defaultValue={inicial.valores.celular}
          maxLength={CELULAR.largoAlEscribir}
          error={celularMalo ? texto("talento.perfil.celular_no_vale") : falta("celular")}
        />
        <GrupoDeCasillas
          leyenda={texto("talento.perfil.oficios")}
          name="oficios"
          opciones={cat.oficios.map((o) => ({ valor: o.codigo, texto: texto(o.clave) }))}
          elegidas={inicial.oficios}
        />
        <AreaDeTexto
          name="presentacion"
          etiqueta={texto("talento.perfil.presentacion")}
          ayuda={texto("talento.perfil.presentacion_ayuda")}
          defaultValue={inicial.valores.presentacion}
          maxLength={LIMITES_DEL_PERFIL.presentacion}
        />
        <AreaDeTexto
          name="experiencia"
          etiqueta={texto("talento.perfil.experiencia")}
          ayuda={texto("talento.perfil.experiencia_ayuda")}
          defaultValue={inicial.valores.experiencia}
          maxLength={LIMITES_DEL_PERFIL.experiencia}
        />
        {error ? <AvisoDeError>{error}</AvisoDeError> : null}
        {/* Guardó bien: no es un error. Lo que falta lo marca cada campo, y el foco va al primero. */}
        {faltan.size > 0 ? <Parrafo>{texto("talento.perfil.faltan")}</Parrafo> : null}
        {guardado && faltan.size === 0 ? (
          <Parrafo>{texto("talento.perfil.guardado")}</Parrafo>
        ) : null}
        <Boton type="submit" intent="principal" ancho="completo" cargando={guardando}>
          {texto(guardando ? "talento.perfil.guardando" : "talento.perfil.guardar")}
        </Boton>
      </Formulario>
      {aviso ? (
        <EnlaceALaPagina to="/trabajos/$id" params={{ id: aviso }}>
          {texto("talento.perfil.volver_al_aviso")}
        </EnlaceALaPagina>
      ) : null}
    </>
  );
}

const perfil_ = createRoute({
  getParentRoute: () => raiz,
  path: "/perfil",
  staticData: { lado: "persona", pestana: null, ancho: "columna" },
  validateSearch: (s: Record<string, unknown>): { aviso?: string } =>
    typeof s.aviso === "string" && /^[0-9a-f-]{36}$/i.test(s.aviso) ? { aviso: s.aviso } : {},
  loader: async (): Promise<{ perfil: Perfil | null; cat: Catalogos }> => {
    const [perfil, cat] = await Promise.all([miPerfil(), catalogos()]);
    return { perfil, cat };
  },
  component: PaginaDelPerfil,
});

export { perfil_ as perfil };
