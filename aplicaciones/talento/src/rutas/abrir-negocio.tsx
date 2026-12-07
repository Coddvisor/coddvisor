// Abrir mi negocio (RF-TAL-02): la razón social, el RUC y el local con su
// distrito y su zona horaria. El op_id nace con el formulario: si la persona
// reintenta, el servidor devuelve el mismo negocio y no abre otro.
import type { AbrirNegocio } from "@coddvisor/identidad/contratos";
import { IDIOMA, texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  CampoDeTexto,
  Formulario,
  Parrafo,
  Selector,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, useRouter } from "@tanstack/react-router";
import { type FormEvent, useMemo, useState } from "react";
import { pedir } from "../api.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { cuentaOEntrar } from "./cuenta.tsx";
import { raiz } from "./raiz.tsx";

const CAMPOS = [
  "razonSocial",
  "ruc",
  "localNombre",
  "direccion",
  "distrito",
  "zonaHoraria",
] as const;
type Campo = (typeof CAMPOS)[number];

/** Las zonas horarias que conoce este navegador, con la suya primero elegida. */
function zonas() {
  const propia = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const todas = Intl.supportedValuesOf("timeZone");
  return {
    propia,
    opciones: (todas.includes(propia) ? todas : [propia, ...todas]).map((z) => ({
      valor: z,
      texto: z,
    })),
  };
}

function Abrir() {
  const router = useRouter();
  const [opId] = useState(() => crypto.randomUUID());
  const { propia, opciones } = useMemo(zonas, []);
  const [faltan, setFaltan] = useState<ReadonlySet<Campo>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const valor = (c: Campo) => String(datos.get(c) ?? "").trim();
    const vacios = new Set(CAMPOS.filter((c) => valor(c) === ""));
    setFaltan(vacios);
    setError(null);
    if (vacios.size > 0) return;
    const pedido: AbrirNegocio = {
      opId,
      nombre: valor("razonSocial"),
      empresa: {
        identificadorTributario: valor("ruc"),
        // El país del negocio es el del catálogo que se sirve.
        paisCodigo: new Intl.Locale(IDIOMA).maximize().region ?? "",
      },
      local: {
        nombre: valor("localNombre"),
        direccion: valor("direccion"),
        divisionTerritorial: valor("distrito"),
        zonaHoraria: valor("zonaHoraria"),
      },
    };
    setEnviando(true);
    const r = await pedir("/api/negocios", { metodo: "POST", cuerpo: pedido });
    if (r.ok) {
      await router.invalidate();
      await router.navigate({ to: "/cuenta" });
      return;
    }
    setEnviando(false);
    if (r.estado === 401) await router.navigate({ to: "/entrar" });
    else setError(r.clave);
  }

  const falta = (c: Campo) =>
    faltan.has(c) ? texto("talento.abrir.errores.obligatorio") : undefined;

  return (
    <>
      <Titulo>{texto("talento.abrir.titulo")}</Titulo>
      <Parrafo>{texto("talento.abrir.texto")}</Parrafo>
      <Formulario onSubmit={enviar}>
        <CampoDeTexto
          name="razonSocial"
          etiqueta={texto("talento.abrir.razon_social")}
          ayuda={texto("talento.abrir.razon_social_ayuda")}
          error={falta("razonSocial")}
          autoComplete="organization"
          maxLength={200}
        />
        <CampoDeTexto
          name="ruc"
          etiqueta={texto("talento.abrir.ruc")}
          ayuda={texto("talento.abrir.ruc_ayuda")}
          error={falta("ruc")}
          inputMode="numeric"
          autoComplete="off"
          maxLength={40}
        />
        <CampoDeTexto
          name="localNombre"
          etiqueta={texto("talento.abrir.local_nombre")}
          defaultValue={texto("talento.abrir.local_nombre_sugerido")}
          error={falta("localNombre")}
          maxLength={200}
        />
        <CampoDeTexto
          name="direccion"
          etiqueta={texto("talento.abrir.direccion")}
          error={falta("direccion")}
          autoComplete="street-address"
          maxLength={200}
        />
        <CampoDeTexto
          name="distrito"
          etiqueta={texto("talento.abrir.distrito")}
          ayuda={texto("talento.abrir.distrito_ayuda")}
          error={falta("distrito")}
          inputMode="numeric"
          maxLength={40}
        />
        <Selector
          name="zonaHoraria"
          etiqueta={texto("talento.abrir.zona_horaria")}
          ayuda={texto("talento.abrir.zona_horaria_ayuda")}
          error={falta("zonaHoraria")}
          opciones={opciones}
          defaultValue={propia}
        />
        {error ? <AvisoDeError>{texto(error)}</AvisoDeError> : null}
        <Boton type="submit" intent="principal" ancho="completo" cargando={enviando}>
          {texto("talento.abrir.enviar")}
        </Boton>
      </Formulario>
      <EnlaceALaPagina to="/cuenta">{texto("talento.abrir.volver")}</EnlaceALaPagina>
    </>
  );
}

export const abrirNegocio = createRoute({
  getParentRoute: () => raiz,
  path: "/abrir-negocio",
  loader: () => cuentaOEntrar(),
  component: Abrir,
});
