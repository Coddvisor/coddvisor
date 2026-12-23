// Mi cuenta: quién entró y su negocio, si ya lo registró. Sin sesión, a entrar.
// Abre con su portada (R36): el nombre de la persona y el correo con que entra; su título es el nombre de su
// fila en el menú de la cuenta (EX-22). Una tarjeta, un tema (EX-21): el negocio en una, con el único botón
// ámbar (EX-10), y a su lado lo de quien busca trabajo, con qué entra y «Salir»; debajo, cómo se ve Talento
// (RF-TAL-43) y, al final, aparte y sin tarjeta, «Olvidar mis datos» (RF-TAL-16), que pregunta antes y dice qué se
// borra y qué no. Lo demás de la maqueta (cómo le avisamos, quién ve su perfil) necesita datos que el servidor no
// guarda: queda fuera.
import type { CorreccionDelIdentificador, Olvidada } from "@coddvisor/empleo/contratos";
import type { CuentaActual, MiNegocio } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  Apartado,
  AvisoFijo,
  Boton,
  Confirmacion,
  DosColumnas,
  Eleccion,
  Encabezado,
  FilaDeBotones,
  IconoDocumento,
  IconoEnviar,
  IconoMaletin,
  IconoPin,
  IconoSalir,
  IconoTienda,
  IconoUsuario,
  ListaDeDatos,
  ListaDeFilas,
  Pagina,
  Parrafo,
  Pila,
  Tarjeta,
} from "@coddvisor/ui-web";
import { createRoute, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { APARIENCIAS, elegir, useApariencia } from "../apariencia.ts";
import { olvidarOperaciones, operar, pedir } from "../cliente.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { olvidarBorradoresDeAvisos } from "./editar-aviso.tsx";
import { olvidarBorrador } from "./perfil.tsx";
import { raiz } from "./raiz.tsx";

const DATOS = { lado: "ninguno", pestana: null, ancho: "comun", portada: true } as const;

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
    // Como el «Salir» del menú: con la web nueva no queda nada de la cuenta en la memoria (RF-TAL-10).
    window.location.assign("/");
  }

  const suNegocio = negocio ? (
    <Tarjeta titulo={texto("talento.cuenta.su_negocio")}>
      <ListaDeDatos
        datos={[
          { etiqueta: texto("talento.cuenta.nombre"), valor: negocio.nombre },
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
        <BotonALaPagina to="/corregir-ruc" intent="discreto" icono={<IconoDocumento />}>
          {texto("talento.cuenta.corregir_ruc")}
        </BotonALaPagina>
      ) : null}
      <Parrafo tono="suave">{texto("talento.cuenta.negocio_listo")}</Parrafo>
      <FilaDeBotones>
        <BotonALaPagina to="/avisos" intent="principal" icono={<IconoMaletin />}>
          {texto("talento.cuenta.ir_a_avisos")}
        </BotonALaPagina>
      </FilaDeBotones>
    </Tarjeta>
  ) : (
    <Tarjeta titulo={texto("talento.cuenta.sin_negocio_titulo")}>
      <Parrafo>{texto("talento.cuenta.sin_negocio_texto")}</Parrafo>
      <Pila espacio="chico">
        <Parrafo tono="suave">{texto("talento.cuenta.a_la_mano")}</Parrafo>
        <Pila espacio="chico" enFila>
          <Parrafo icono={<IconoDocumento />}>{texto("talento.cuenta.a_la_mano_ruc")}</Parrafo>
          <Parrafo icono={<IconoPin />}>{texto("talento.cuenta.a_la_mano_direccion")}</Parrafo>
        </Pila>
      </Pila>
      <FilaDeBotones>
        <BotonALaPagina to="/abrir-negocio" intent="principal" icono={<IconoTienda />}>
          {texto("talento.cuenta.abrir_negocio")}
        </BotonALaPagina>
      </FilaDeBotones>
    </Tarjeta>
  );
  const buscaTrabajo = texto("talento.cuenta.busca_trabajo");
  const alLado = (
    <>
      <Tarjeta titulo={buscaTrabajo}>
        <Parrafo>{texto("talento.cuenta.busca_trabajo_texto")}</Parrafo>
        <ListaDeFilas
          forma="accesos"
          nombre={buscaTrabajo}
          filas={[
            {
              id: "perfil",
              titulo: texto("talento.cuenta.mi_perfil"),
              href: "/perfil",
              icono: <IconoUsuario />,
            },
            {
              id: "postulaciones",
              titulo: texto("talento.cuenta.mis_postulaciones"),
              href: "/mis-postulaciones",
              icono: <IconoEnviar />,
            },
          ]}
        />
      </Tarjeta>
      <Parrafo tono="suave">{texto("talento.cuenta.como_entra")}</Parrafo>
      <Boton intent="discreto" icono={<IconoSalir />} cargando={saliendo} onClick={salir}>
        {texto("talento.cuenta.salir")}
      </Boton>
    </>
  );

  return (
    <>
      <Encabezado
        portada="baja"
        titulo={texto("talento.menu.mi_cuenta")}
        persona={cuenta.nombre}
        bajada={cuenta.correo}
      />
      <Pagina ancho={DATOS.ancho}>
        <DosColumnas lado={alLado} nombreDelLado={texto("talento.menu.su_cuenta")}>
          {suNegocio}
        </DosColumnas>
        <TarjetaDeApariencia />
        <Apartado
          aparte
          titulo={texto("talento.olvidarme.titulo")}
          accion={
            olvidada ? null : (
              <Boton intent="secundario" onClick={() => setPreguntando(true)}>
                {texto("talento.olvidarme.boton")}
              </Boton>
            )
          }
        >
          <Parrafo>{texto("talento.olvidarme.texto")}</Parrafo>
          <Anuncio conFoco>
            {olvidada ? <Parrafo>{texto("talento.olvidarme.hecho")}</Parrafo> : null}
          </Anuncio>
        </Apartado>
      </Pagina>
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
    </>
  );
}

const cuenta_ = createRoute({
  getParentRoute: () => raiz,
  path: "/cuenta",
  staticData: DATOS,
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
