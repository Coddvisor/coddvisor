// Su perfil (RF-TAL-08): lo que ven los negocios cuando la persona postula.
// Se guarda a medias; postular lo pide completo (nombre, fecha de nacimiento,
// distrito y celular). Lleva la versión que se vio: si cambió en otra pestaña,
// no la pisa. Si llegó desde un aviso, al completarlo vuelve a él.
import type {
  Catalogos,
  MiPerfil,
  Perfil,
  PerfilGuardado,
  PerfilParaGuardar,
} from "@coddvisor/empleo/contratos";
import { LIMITES_DEL_PERFIL } from "@coddvisor/empleo/contratos";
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
import { pedir } from "../api.ts";
import { catalogos } from "../catalogos.ts";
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

function PaginaDelPerfil() {
  const { perfil, cat } = perfil_.useLoaderData();
  const { aviso } = perfil_.useSearch();
  const router = useRouter();
  const [version, setVersion] = useState<number | null>(perfil?.version ?? null);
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
    const malo = datos.celular !== null && !/^\+?\d{6,15}$/.test(datos.celular);
    setCelularMalo(malo);
    if (malo) return enfocarError(form);

    setGuardando(true);
    const r = await pedir<PerfilGuardado>("/api/talento/perfil", {
      metodo: "PUT",
      cuerpo: { ...datos, opId: crypto.randomUUID(), version },
    });
    setGuardando(false);
    if (!r.ok) {
      if (r.estado === 401 || (r.estado === 403 && r.clave === "talento.errores.sin_sesion"))
        return router.navigate({ to: "/entrar" });
      setError(texto(r.clave));
      return enfocarError(form);
    }
    setVersion(r.datos.version);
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
        onSubmit={(e) => {
          e.preventDefault();
          void guardar(e.currentTarget);
        }}
      >
        <CampoDeTexto
          name="nombre"
          etiqueta={texto("talento.perfil.nombre")}
          autoComplete="name"
          defaultValue={perfil?.nombre ?? ""}
          maxLength={LIMITES_DEL_PERFIL.nombre}
          error={falta("nombre")}
        />
        <CampoDeTexto
          name="fechaNacimiento"
          type="date"
          etiqueta={texto("talento.perfil.fecha_nacimiento")}
          ayuda={texto("talento.perfil.fecha_nacimiento_ayuda")}
          autoComplete="bday"
          defaultValue={perfil?.fechaNacimiento ?? ""}
          error={falta("fechaNacimiento")}
        />
        <CampoDeTexto
          name="distrito"
          etiqueta={texto("talento.perfil.distrito")}
          ayuda={texto("talento.perfil.distrito_ayuda")}
          defaultValue={perfil?.distrito ?? ""}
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
          defaultValue={perfil?.celular ?? ""}
          maxLength={20}
          error={celularMalo ? texto("talento.perfil.celular_no_vale") : falta("celular")}
        />
        <GrupoDeCasillas
          leyenda={texto("talento.perfil.oficios")}
          name="oficios"
          opciones={cat.oficios.map((o) => ({ valor: o.codigo, texto: texto(o.clave) }))}
          elegidas={perfil?.oficios ?? []}
        />
        <AreaDeTexto
          name="presentacion"
          etiqueta={texto("talento.perfil.presentacion")}
          ayuda={texto("talento.perfil.presentacion_ayuda")}
          defaultValue={perfil?.presentacion ?? ""}
          maxLength={LIMITES_DEL_PERFIL.presentacion}
        />
        <AreaDeTexto
          name="experiencia"
          etiqueta={texto("talento.perfil.experiencia")}
          ayuda={texto("talento.perfil.experiencia_ayuda")}
          defaultValue={perfil?.experiencia ?? ""}
          maxLength={LIMITES_DEL_PERFIL.experiencia}
        />
        {error ? <AvisoDeError>{error}</AvisoDeError> : null}
        {faltan.size > 0 ? <AvisoDeError>{texto("talento.perfil.faltan")}</AvisoDeError> : null}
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
  validateSearch: (s: Record<string, unknown>): { aviso?: string } =>
    typeof s.aviso === "string" && /^[0-9a-f-]{36}$/i.test(s.aviso) ? { aviso: s.aviso } : {},
  loader: async (): Promise<{ perfil: Perfil | null; cat: Catalogos }> => {
    const [perfil, cat] = await Promise.all([miPerfil(), catalogos()]);
    return { perfil, cat };
  },
  component: PaginaDelPerfil,
});

export { perfil_ as perfil };
