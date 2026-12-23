// Corregir mi RUC (RF-TAL-02, R29): un campo. Solo para la dueña principal
// mientras el negocio no envió ningún aviso; a quien no le toca se le lleva a
// su cuenta. El error del RUC sale junto al campo, como al registrar.
import type { CorreccionDelIdentificador } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  CampoDeTexto,
  Formulario,
  IconoVolver,
  Parrafo,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, redirect, useRouter } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { operar, pedir } from "../cliente.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { cuentaOEntrar, negocioActivo } from "./cuenta.tsx";
import { raiz } from "./raiz.tsx";

/** Lo que hay que cambiar es el número escrito: va junto al campo, como el mal escrito. */
const RUC_CON_OTRO_NEGOCIO = "identidad.errores.identificador_con_otro_negocio";

function Corregir() {
  const actual = corregirRuc.useLoaderData();
  const router = useRouter();
  const [falta, setFalta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorDelRuc, setErrorDelRuc] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ruc = String(new FormData(e.currentTarget).get("ruc") ?? "").trim();
    // Al campo marcado lo enfoca Formulario.
    setFalta(ruc === "");
    setError(null);
    setErrorDelRuc(null);
    if (ruc === "") return;
    setEnviando(true);
    const r = await operar("corregir-ruc", "/api/negocio/identificador", {
      cuerpo: { visto: actual, identificadorTributario: ruc },
    });
    if (r.ok) {
      await router.invalidate();
      await router.navigate({ to: "/cuenta" });
      return;
    }
    setEnviando(false);
    if (r.estado === 401) await router.navigate({ to: "/entrar" });
    else if (r.detalle?.includes("ruc") || r.clave === RUC_CON_OTRO_NEGOCIO)
      setErrorDelRuc(r.clave);
    else setError(r.estado === 0 ? "talento.corregir_ruc.sin_red" : r.clave);
  }

  return (
    <Tarjeta>
      <Titulo>{texto("talento.corregir_ruc.titulo")}</Titulo>
      <Parrafo>{texto("talento.corregir_ruc.texto", { ruc: actual })}</Parrafo>
      <Formulario onSubmit={enviar}>
        <CampoDeTexto
          name="ruc"
          etiqueta={texto("talento.corregir_ruc.campo")}
          ayuda={texto("talento.abrir.ruc_ayuda")}
          error={
            falta
              ? texto("talento.abrir.errores.obligatorio")
              : errorDelRuc
                ? texto(errorDelRuc)
                : undefined
          }
          inputMode="numeric"
          autoComplete="off"
          maxLength={40}
          onChange={() => {
            setFalta(false);
            setErrorDelRuc(null);
          }}
        />
        {error ? <AvisoDeError>{texto(error)}</AvisoDeError> : null}
        <Boton type="submit" intent="principal" ancho="completo" cargando={enviando}>
          {texto(enviando ? "talento.corregir_ruc.guardando" : "talento.corregir_ruc.guardar")}
        </Boton>
      </Formulario>
      <BotonALaPagina to="/cuenta" intent="discreto" icono={<IconoVolver />}>
        {texto("talento.abrir.volver")}
      </BotonALaPagina>
    </Tarjeta>
  );
}

export const corregirRuc = createRoute({
  getParentRoute: () => raiz,
  path: "/corregir-ruc",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  loader: async () => {
    const negocio = await negocioActivo(await cuentaOEntrar());
    const r = negocio
      ? await pedir<CorreccionDelIdentificador>("/api/negocio/identificador")
      : null;
    if (r && !r.ok) throw new Error(r.clave);
    if (!negocio || !r?.datos.sePuedeCorregir) throw redirect({ to: "/cuenta" });
    return negocio.empresa.identificadorTributario;
  },
  component: Corregir,
});
