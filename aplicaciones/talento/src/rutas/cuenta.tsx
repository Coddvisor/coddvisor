// Mi cuenta: quién entró y su negocio, si ya lo registró. Sin sesión, a entrar.
// Va en la página angosta con su encabezado, como su par en la maqueta (R12,
// T58); su título es el nombre de su fila en el menú de la cuenta (EX-22).
// Una tarjeta, un tema (EX-21): sus datos en una, el negocio en otra, buscar
// trabajo en otra y «Olvidar mis datos» (RF-TAL-16) al final, que pregunta
// antes y dice qué se borra y qué no. Lo demás de la maqueta (cómo le avisamos,
// quién ve su perfil) necesita datos que el servidor no guarda: queda fuera.
import type { CorreccionDelIdentificador, Olvidada } from "@coddvisor/empleo/contratos";
import type { CuentaActual, MiNegocio } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  Boton,
  Confirmacion,
  Encabezado,
  ListaDeDatos,
  Parrafo,
  Tarjeta,
} from "@coddvisor/ui-web";
import { createRoute, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { olvidarOperaciones, operar, pedir } from "../cliente.ts";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { olvidarBorradoresDeAvisos } from "./editar-aviso.tsx";
import { olvidarBorrador } from "./perfil.tsx";
import { raiz } from "./raiz.tsx";

/** La cuenta que entró, o a entrar si no hay sesión. */
export async function cuentaOEntrar(): Promise<CuentaActual> {
  const r = await pedir<CuentaActual>("/api/cuenta");
  if (r.ok) return r.datos;
  if (r.estado === 401) throw redirect({ to: "/entrar" });
  throw new Error(r.clave);
}

/**
 * El negocio activo de la cuenta. 404 dice que ya no tiene uno vigente; otro
 * error (sin red, el servidor) se muestra como error, nunca como «sin negocio»:
 * eso la llevaría a registrar un segundo negocio.
 */
export async function negocioActivo(cuenta: CuentaActual): Promise<MiNegocio | null> {
  if (!cuenta.negocioActivo) return null;
  const r = await pedir<MiNegocio>("/api/negocio");
  if (r.ok) return r.datos;
  if (r.estado === 404) return null;
  if (r.estado === 401) throw redirect({ to: "/entrar" });
  throw new Error(r.clave);
}

function Cuenta() {
  const { cuenta, negocio, sePuedeCorregir } = cuenta_.useLoaderData();
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);
  const [preguntando, setPreguntando] = useState(false);
  const [olvidando, setOlvidando] = useState(false);
  const [errorAlOlvidar, setErrorAlOlvidar] = useState<string | null>(null);
  const [olvidada, setOlvidada] = useState(false);

  async function olvidarme() {
    setOlvidando(true);
    setErrorAlOlvidar(null);
    const r = await operar<Olvidada>("olvidarme", "/api/talento/olvidarme", {});
    setOlvidando(false);
    // CV072: es del equipo de Coddvisor; se dice dentro de la pregunta, que sigue abierta.
    if (!r.ok) return setErrorAlOlvidar(texto(r.clave));
    setPreguntando(false);
    // Nada de lo olvidado queda en la memoria de la página: ni el borrador del
    // perfil ni lo que el enrutador guardó (el perfil, las postulaciones).
    olvidarBorrador();
    olvidarBorradoresDeAvisos();
    olvidarOperaciones();
    await router.invalidate();
    if (r.datos.sesionCerrada) return void (await router.navigate({ to: "/" }));
    setOlvidada(true);
  }

  async function salir() {
    setSaliendo(true);
    await pedir("/api/auth/sign-out", { metodo: "POST", cuerpo: {} });
    olvidarBorrador();
    olvidarBorradoresDeAvisos();
    olvidarOperaciones();
    await router.invalidate();
    await router.navigate({ to: "/" });
  }

  return (
    <>
      <Encabezado titulo={texto("talento.menu.mi_cuenta")} />
      <Tarjeta titulo={texto("talento.cuenta.como_entra")}>
        <ListaDeDatos
          datos={[
            { etiqueta: texto("talento.cuenta.nombre"), valor: cuenta.nombre },
            { etiqueta: texto("talento.cuenta.correo"), valor: cuenta.correo },
          ]}
        />
      </Tarjeta>
      {negocio ? (
        <Tarjeta titulo={texto("talento.cuenta.su_negocio")}>
          <ListaDeDatos
            datos={[
              { etiqueta: texto("talento.cuenta.razon_social"), valor: negocio.nombre },
              {
                etiqueta: texto("talento.cuenta.ruc"),
                valor: negocio.empresa.identificadorTributario,
              },
              ...negocio.locales.flatMap((l) => [
                {
                  etiqueta: texto("talento.cuenta.local"),
                  valor: texto("talento.cuenta.local_valor", {
                    nombre: l.nombre,
                    direccion: l.direccion,
                  }),
                },
                ...(l.distrito
                  ? [{ etiqueta: texto("talento.cuenta.distrito"), valor: l.distrito }]
                  : []),
              ]),
            ]}
          />
          {sePuedeCorregir ? (
            <EnlaceALaPagina to="/corregir-ruc">
              {texto("talento.cuenta.corregir_ruc")}
            </EnlaceALaPagina>
          ) : null}
          <Parrafo tono="suave">{texto("talento.cuenta.negocio_listo")}</Parrafo>
          <BotonALaPagina to="/avisos" intent="principal" ancho="completo">
            {texto("talento.cuenta.ir_a_avisos")}
          </BotonALaPagina>
        </Tarjeta>
      ) : (
        <Tarjeta titulo={texto("talento.cuenta.sin_negocio_titulo")}>
          <Parrafo>{texto("talento.cuenta.sin_negocio_texto")}</Parrafo>
          <BotonALaPagina to="/abrir-negocio" intent="principal" ancho="completo">
            {texto("talento.cuenta.abrir_negocio")}
          </BotonALaPagina>
        </Tarjeta>
      )}
      <Tarjeta titulo={texto("talento.cuenta.busca_trabajo")}>
        <Parrafo>{texto("talento.cuenta.busca_trabajo_texto")}</Parrafo>
        <EnlaceALaPagina to="/perfil">{texto("talento.cuenta.mi_perfil")}</EnlaceALaPagina>
        <EnlaceALaPagina to="/mis-postulaciones">
          {texto("talento.cuenta.mis_postulaciones")}
        </EnlaceALaPagina>
      </Tarjeta>
      <Tarjeta titulo={texto("talento.olvidarme.titulo")}>
        <Parrafo>{texto("talento.olvidarme.texto")}</Parrafo>
        <Anuncio>{olvidada ? <Parrafo>{texto("talento.olvidarme.hecho")}</Parrafo> : null}</Anuncio>
        {olvidada ? null : (
          <Boton intent="secundario" ancho="completo" onClick={() => setPreguntando(true)}>
            {texto("talento.olvidarme.boton")}
          </Boton>
        )}
      </Tarjeta>
      <Confirmacion
        abierta={preguntando}
        titulo={texto("talento.olvidarme.confirmar_titulo")}
        confirmar={texto("talento.olvidarme.si")}
        volver={texto("talento.mis_postulaciones.volver_sin_cambios")}
        alConfirmar={olvidarme}
        alVolver={() => {
          setPreguntando(false);
          setErrorAlOlvidar(null);
        }}
        cargando={olvidando}
        error={errorAlOlvidar ?? undefined}
      >
        <Parrafo>{texto("talento.olvidarme.se_borra")}</Parrafo>
        <Parrafo>{texto("talento.olvidarme.no_se_borra")}</Parrafo>
        <Parrafo>{texto("talento.olvidarme.no_se_deshace")}</Parrafo>
      </Confirmacion>
      <Boton intent="enlace" cargando={saliendo} onClick={salir}>
        {texto("talento.cuenta.salir")}
      </Boton>
    </>
  );
}

const cuenta_ = createRoute({
  getParentRoute: () => raiz,
  path: "/cuenta",
  staticData: { lado: "ninguno", pestana: null, ancho: "angosta" },
  loader: async () => {
    const cuenta = await cuentaOEntrar();
    const negocio = await negocioActivo(cuenta);
    // R29: corregir el RUC se ofrece solo a quien todavía puede. Si la pregunta
    // falla, la cuenta se ve igual, sin la opción.
    const r = negocio
      ? await pedir<CorreccionDelIdentificador>("/api/negocio/identificador")
      : null;
    return { cuenta, negocio, sePuedeCorregir: r?.ok === true && r.datos.sePuedeCorregir };
  },
  component: Cuenta,
});

export { cuenta_ as cuenta };
