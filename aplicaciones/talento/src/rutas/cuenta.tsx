// Mi cuenta: quién entró y su negocio, si ya lo registró. Sin sesión, a entrar.
// Va en una columna del ancho de la de entrar, con su encabezado, como su par
// en la maqueta (R12, T58); su título es el nombre de su fila en el menú de la cuenta (EX-22).
// Una tarjeta, un tema (EX-21): sus datos en una, el negocio en otra, buscar
// trabajo en otra, escribirle a Coddvisor en otra (RF-TAL-47), cómo se ve Talento en otra (RF-TAL-43) y «Olvidar mis datos» (RF-TAL-16) al final, que pregunta
// antes y dice qué se borra y qué no. Lo demás de la maqueta (cómo le avisamos,
// quién ve su perfil) necesita datos que el servidor no guarda: queda fuera.
import type { CorreccionDelIdentificador, Olvidada } from "@coddvisor/empleo/contratos";
import type { CuentaActual, MiNegocio } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  AvisoFijo,
  Boton,
  Confirmacion,
  ConIcono,
  Eleccion,
  Encabezado,
  FilaDeBotones,
  IconoEntrar,
  IconoEnviar,
  IconoSalir,
  IconoUsuario,
  ListaDeDatos,
  Parrafo,
  Tarjeta,
} from "@coddvisor/ui-web";
import { createRoute, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { APARIENCIAS, elegir, useApariencia } from "../apariencia.ts";
import { olvidarBorradoresDeAvisos } from "../borradores-de-avisos.ts";
import { catalogos } from "../catalogos.ts";
import { olvidarOperacion, olvidarOperaciones, operar, pedir } from "../cliente.ts";
import { BotonALaPagina, EnlaceALaPagina } from "../enlaces.ts";
import { olvidarMensajesAMedias } from "../mensajes-a-medias.ts";
import { TarjetaEscribanos } from "../piezas/escribanos.tsx";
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

/** El nombre de cada opción y qué hace. */
const TEXTOS_DE_APARIENCIA = {
  claro: { nombre: "talento.apariencia.claro", ayuda: "talento.apariencia.claro_ayuda" },
  oscuro: { nombre: "talento.apariencia.oscuro", ayuda: "talento.apariencia.oscuro_ayuda" },
  dispositivo: {
    nombre: "talento.apariencia.dispositivo",
    ayuda: "talento.apariencia.dispositivo_ayuda",
  },
} as const;

/**
 * Cómo se ve Talento en este dispositivo (RF-TAL-43): cambia al tocarla, sin botón de guardar. Debajo dice qué hace
 * la elegida, o que el navegador no dejó guardarla.
 */
function TarjetaDeApariencia() {
  const { elegida, guardada } = useApariencia();
  return (
    <Tarjeta titulo={texto("talento.apariencia.titulo")}>
      <Eleccion
        forma="pildoras"
        name="apariencia"
        leyenda={texto("talento.apariencia.leyenda")}
        opciones={APARIENCIAS.map((a) => ({
          valor: a,
          texto: texto(TEXTOS_DE_APARIENCIA[a].nombre),
        }))}
        elegida={elegida}
        alElegir={(valor) => {
          const cual = APARIENCIAS.find((a) => a === valor);
          if (cual) elegir(cual);
        }}
        ayuda={guardada ? texto(TEXTOS_DE_APARIENCIA[elegida].ayuda) : undefined}
      />
      <Anuncio>
        {guardada ? null : (
          <AvisoFijo tono="aviso">{texto("talento.apariencia.sin_guardar")}</AvisoFijo>
        )}
      </Anuncio>
    </Tarjeta>
  );
}

function Cuenta() {
  const { cuenta, negocio, sePuedeCorregir, escribanos } = cuenta_.useLoaderData();
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);
  const [preguntando, setPreguntando] = useState(false);
  const [olvidando, setOlvidando] = useState(false);
  const [errorAlOlvidar, setErrorAlOlvidar] = useState<string | null>(null);
  const [olvidada, setOlvidada] = useState(false);

  async function olvidarme() {
    setOlvidando(true);
    setErrorAlOlvidar(null);
    // Dice de quién es, porque no se deshace: si en otra pestaña entró otra persona, no la olvida a ella.
    const pedirlo = () =>
      operar<Olvidada>("olvidarme", "/api/talento/olvidarme", { deLaCuenta: cuenta.id });
    let r = await pedirlo();
    // Un pedido de antes sí llegó, se perdió su respuesta y la persona guardó algo
    // después: con el mismo número la base no lo borra. Lo que acaba de confirmar
    // vale también para eso, con otro número: se suelta aquí, porque `operar` lo
    // conserva si la pestaña no sabe quién es.
    if (!r.ok && r.clave === "talento.errores.pedido_repetido") {
      olvidarOperacion("olvidarme");
      r = await pedirlo();
    }
    setOlvidando(false);
    // CV072: es del equipo de Coddvisor; se dice dentro de la pregunta, que sigue abierta.
    if (!r.ok) return setErrorAlOlvidar(texto(r.clave));
    setPreguntando(false);
    // Nada de lo olvidado queda en la memoria de la página: ni el borrador del
    // perfil ni lo que el enrutador guardó (el perfil, las postulaciones).
    olvidarBorrador();
    olvidarMensajesAMedias();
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
    olvidarMensajesAMedias();
    olvidarBorradoresDeAvisos();
    olvidarOperaciones();
    // Como el «Salir» del menú: con la web nueva no queda nada de la cuenta en la memoria (RF-TAL-10).
    window.location.assign("/");
  }

  return (
    <>
      <Encabezado
        titulo={texto("talento.menu.mi_cuenta")}
        bajada={texto("talento.cuenta.bajada")}
      />
      <Tarjeta titulo={texto("talento.cuenta.como_entra")}>
        <ConIcono icono={<IconoEntrar />} titulo={texto("talento.cuenta.con_google")}>
          <Parrafo>{cuenta.nombre}</Parrafo>
          <Parrafo tono="suave">{cuenta.correo}</Parrafo>
          <Parrafo tono="suave">{texto("talento.cuenta.sin_contrasena")}</Parrafo>
        </ConIcono>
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
          <FilaDeBotones>
            <BotonALaPagina to="/avisos" intent="principal">
              {texto("talento.cuenta.ir_a_avisos")}
            </BotonALaPagina>
          </FilaDeBotones>
        </Tarjeta>
      ) : (
        <Tarjeta titulo={texto("talento.cuenta.sin_negocio_titulo")}>
          <Parrafo>{texto("talento.cuenta.sin_negocio_texto")}</Parrafo>
          <FilaDeBotones>
            <BotonALaPagina to="/abrir-negocio" intent="principal">
              {texto("talento.cuenta.abrir_negocio")}
            </BotonALaPagina>
          </FilaDeBotones>
        </Tarjeta>
      )}
      <Tarjeta titulo={texto("talento.cuenta.busca_trabajo")}>
        <Parrafo>{texto("talento.cuenta.busca_trabajo_texto")}</Parrafo>
        <FilaDeBotones>
          <BotonALaPagina to="/perfil" intent="secundario" icono={<IconoUsuario />}>
            {texto("talento.cuenta.mi_perfil")}
          </BotonALaPagina>
          <BotonALaPagina to="/mis-postulaciones" intent="secundario" icono={<IconoEnviar />}>
            {texto("talento.cuenta.mis_postulaciones")}
          </BotonALaPagina>
        </FilaDeBotones>
      </Tarjeta>
      {escribanos ? (
        <TarjetaEscribanos key={cuenta.id} cuenta={cuenta} escribanos={escribanos} />
      ) : null}
      <TarjetaDeApariencia />
      <Tarjeta titulo={texto("talento.olvidarme.titulo")}>
        <Parrafo>{texto("talento.olvidarme.texto")}</Parrafo>
        <Anuncio>{olvidada ? <Parrafo>{texto("talento.olvidarme.hecho")}</Parrafo> : null}</Anuncio>
        {olvidada ? null : (
          <FilaDeBotones>
            <Boton intent="secundario" onClick={() => setPreguntando(true)}>
              {texto("talento.olvidarme.boton")}
            </Boton>
          </FilaDeBotones>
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
      <FilaDeBotones>
        <Boton intent="enlace" icono={<IconoSalir />} cargando={saliendo} onClick={salir}>
          {texto("talento.cuenta.salir")}
        </Boton>
      </FilaDeBotones>
    </>
  );
}

const cuenta_ = createRoute({
  getParentRoute: () => raiz,
  path: "/cuenta",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  loader: async () => {
    const cuenta = await cuentaOEntrar();
    const negocio = await negocioActivo(cuenta);
    // R29: corregir el RUC se ofrece solo a quien todavía puede. Si la pregunta
    // falla, la cuenta se ve igual, sin la opción.
    const r = negocio
      ? await pedir<CorreccionDelIdentificador>("/api/negocio/identificador")
      : null;
    // R39: si los catálogos fallan, o el servidor todavía no trae los asuntos, la cuenta se ve sin «Escríbanos».
    const cat = await catalogos().catch(() => null);
    return {
      cuenta,
      negocio,
      sePuedeCorregir: r?.ok === true && r.datos.sePuedeCorregir,
      escribanos: cat?.escribanos ?? null,
    };
  },
  component: Cuenta,
});

export { cuenta_ as cuenta };
