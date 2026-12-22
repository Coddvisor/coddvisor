// Registrar mi negocio (RF-TAL-02): el RUC primero, porque lo tiene a la mano;
// la razón social, el local, su dirección y su distrito por nombre. La zona
// horaria no se pregunta: es la del país, y solo se elige si el país tiene
// varias. El op_id nace con el formulario: si la persona reintenta, el servidor
// devuelve el mismo negocio y no abre otro.
import type { AbrirNegocio } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  CampoDeTexto,
  Formulario,
  Parrafo,
  Selector,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, useRouter } from "@tanstack/react-router";
import { type FormEvent, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { pedir } from "../cliente.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { paisDelCatalogo, zonas } from "../pais.ts";
import { cuentaOEntrar } from "./cuenta.tsx";
import { raiz } from "./raiz.tsx";

const CAMPOS = [
  "ruc",
  "razonSocial",
  "localNombre",
  "direccion",
  "distrito",
  "zonaHoraria",
] as const;
type Campo = (typeof CAMPOS)[number];

function Abrir() {
  const router = useRouter();
  const [opId] = useState(() => crypto.randomUUID());
  const { elegida, opciones } = useMemo(zonas, []);
  const [faltan, setFaltan] = useState<ReadonlySet<Campo>>(new Set());
  const [error, setError] = useState<string | null>(null);
  // El texto que el servidor dio para el RUC: sale junto al campo, no abajo (R29).
  const [errorDelRuc, setErrorDelRuc] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const datos = new FormData(formulario);
    // Con una sola zona en el país, no hay qué elegir: va la del país.
    const valor = (c: Campo) =>
      c === "zonaHoraria" && opciones.length <= 1 ? elegida : String(datos.get(c) ?? "").trim();
    const vacios = new Set(CAMPOS.filter((c) => valor(c) === ""));
    flushSync(() => {
      setFaltan(vacios);
      setError(null);
      setErrorDelRuc(null);
    });
    if (vacios.size > 0) {
      // A 375 px el primer campo queda fuera de la vista: el foco la lleva ahí.
      formulario.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    const pedido: AbrirNegocio = {
      opId,
      nombre: valor("razonSocial"),
      empresa: { identificadorTributario: valor("ruc"), paisCodigo: paisDelCatalogo() },
      local: {
        nombre: valor("localNombre"),
        direccion: valor("direccion"),
        distrito: valor("distrito"),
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
    else if (r.estado === 422 && r.detalle?.includes("ruc")) {
      // El servidor revisó el RUC y no pasó: el error va junto al campo, y el foco
      // vuelve a él para que la persona lo corrija sin buscar.
      flushSync(() => setErrorDelRuc(r.clave));
      formulario.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    } else setError(r.estado === 0 ? "talento.abrir.errores.sin_red" : r.clave);
  }

  const falta = (c: Campo) =>
    faltan.has(c) ? texto("talento.abrir.errores.obligatorio") : undefined;

  return (
    <Tarjeta>
      <Titulo>{texto("talento.abrir.titulo")}</Titulo>
      <Parrafo>{texto("talento.abrir.texto")}</Parrafo>
      <Formulario onSubmit={enviar}>
        <CampoDeTexto
          name="ruc"
          etiqueta={texto("talento.abrir.ruc")}
          ayuda={texto("talento.abrir.ruc_ayuda")}
          error={falta("ruc") ?? (errorDelRuc ? texto(errorDelRuc) : undefined)}
          inputMode="numeric"
          autoComplete="off"
          maxLength={40}
          onChange={() => setErrorDelRuc(null)}
        />
        <CampoDeTexto
          name="razonSocial"
          etiqueta={texto("talento.abrir.razon_social")}
          ayuda={texto("talento.abrir.razon_social_ayuda")}
          error={falta("razonSocial")}
          autoComplete="organization"
          maxLength={200}
        />
        <CampoDeTexto
          name="localNombre"
          etiqueta={texto("talento.abrir.local_nombre")}
          ayuda={texto("talento.abrir.local_nombre_ayuda")}
          defaultValue={texto("talento.abrir.local_nombre_sugerido")}
          error={falta("localNombre")}
          maxLength={200}
        />
        <CampoDeTexto
          name="direccion"
          etiqueta={texto("talento.abrir.direccion")}
          ayuda={texto("talento.abrir.direccion_ayuda")}
          error={falta("direccion")}
          autoComplete="street-address"
          maxLength={200}
        />
        <CampoDeTexto
          name="distrito"
          etiqueta={texto("talento.abrir.distrito")}
          ayuda={texto("talento.abrir.distrito_ayuda")}
          error={falta("distrito")}
          autoComplete="address-level3"
          maxLength={200}
        />
        {opciones.length > 1 ? (
          <Selector
            name="zonaHoraria"
            etiqueta={texto("talento.abrir.zona_horaria")}
            ayuda={texto("talento.abrir.zona_horaria_ayuda")}
            error={falta("zonaHoraria")}
            opciones={opciones}
            defaultValue={elegida}
          />
        ) : null}
        {faltan.size > 0 ? (
          <AvisoDeError>{texto("talento.abrir.errores.faltan")}</AvisoDeError>
        ) : null}
        {error ? <AvisoDeError>{texto(error)}</AvisoDeError> : null}
        <Boton type="submit" intent="principal" ancho="completo" cargando={enviando}>
          {texto(enviando ? "talento.abrir.enviando" : "talento.abrir.enviar")}
        </Boton>
      </Formulario>
      <EnlaceALaPagina to="/cuenta">{texto("talento.abrir.volver")}</EnlaceALaPagina>
    </Tarjeta>
  );
}

export const abrirNegocio = createRoute({
  getParentRoute: () => raiz,
  path: "/abrir-negocio",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  loader: () => cuentaOEntrar(),
  component: Abrir,
});
