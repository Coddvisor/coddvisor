// La pantalla de Mi cuenta, en su propio archivo: baja junto con sus datos, y las demás páginas no la cargan
// (RF-TAL-27, EX-20). Lee sus datos la ruta: cuenta.tsx.
// Va en una columna del ancho de la de entrar, con su encabezado, como su par
// en la maqueta (R12, T58); su título es el nombre de su fila en el menú de la cuenta (EX-22).
// Una tarjeta, un tema (EX-21): sus datos en una, el negocio en otra, buscar
// trabajo en otra (a quien tiene un negocio, solo lo del lado donde está, y al final el paso al otro, RF-TAL-59), escribirle a Coddvisor en otra (RF-TAL-47), cómo se ve Talento en otra (RF-TAL-43) y «Olvidar mis datos» (RF-TAL-16) al final, que pregunta
// antes y dice qué se borra y qué no. Lo demás de la maqueta (cómo le avisamos,
// quién ve su perfil) necesita datos que el servidor no guarda: queda fuera.
import type { Olvidada } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/cuenta";
import {
  Anuncio,
  AvisoFijo,
  Boton,
  Confirmacion,
  ConIcono,
  Eleccion,
  Encabezado,
  esClicSimple,
  FilaDeBotones,
  IconoBuscar,
  IconoEntrar,
  IconoEnviar,
  IconoSalir,
  IconoTienda,
  IconoUsuario,
  ListaDeFilas,
  Parrafo,
  Tarjeta,
} from "@coddvisor/ui-web";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { APARIENCIAS, elegir, useApariencia } from "../apariencia.ts";
import { olvidarBorradoresDeAvisos } from "../borradores-de-avisos.ts";
import { olvidarOperacion, olvidarOperaciones, operar, pedir } from "../cliente.ts";
import { useDelMarco } from "../cuenta-que-mira.ts";
import { apartarElCvGuardado, useHayCvGuardado } from "../cv-guardado.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { elegirLado, olvidarLado, pasoABuscarTrabajo } from "../lado-elegido.ts";
import { olvidarMensajesAMedias } from "../mensajes-a-medias.ts";
import { ladoDelMenu, PASOS, VISITA } from "../menu.ts";
import { olvidarBorrador } from "../mi-perfil.ts";
import { DondeTrabaja } from "../piezas/donde-trabaja.tsx";
import { TarjetaEscribanos } from "../piezas/escribanos.tsx";

const ruta = getRouteApi("/cuenta");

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

export function Cuenta() {
  const { cuenta, negocio, lugares, escribanos } = ruta.useLoaderData();
  const { quien, huella } = useDelMarco() ?? { quien: VISITA, huella: null };
  // Quien tiene un negocio ve lo de un solo lado, y al final el paso al otro (RF-TAL-59).
  const lado = ladoDelMenu({ lado: "ninguno" }, quien, pasoABuscarTrabajo(huella));
  const delOtroLado = quien.tieneNegocio && lado === "persona";
  const paso = quien.tieneNegocio ? PASOS[delOtroLado ? "negocio" : "persona"] : null;
  const esAjeno = lugares.some((l) => l.id === negocio?.id && !l.principal);
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);
  const [preguntando, setPreguntando] = useState(false);
  const [olvidando, setOlvidando] = useState(false);
  const [errorAlOlvidar, setErrorAlOlvidar] = useState<string | null>(null);
  const [olvidada, setOlvidada] = useState(false);
  const hayUnCv = useHayCvGuardado();

  async function olvidarme() {
    setOlvidando(true);
    setErrorAlOlvidar(null);
    // El CV que guardó en este teléfono, sin cuenta, también es suyo (RF-TAL-29): se borra al confirmar y no al llegar
    // la respuesta, que se puede perder con la cuenta ya olvidada. Salir de la cuenta no lo borra.
    const devolverElCv = apartarElCvGuardado();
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
    if (!r.ok) {
      // El servidor dijo que no la olvida: su CV sigue. Sin respuesta o sin su sesión no se sabe, y queda borrado.
      if (r.estado >= 400 && r.estado < 500 && r.estado !== 401 && r.estado !== 403) devolverElCv();
      return setErrorAlOlvidar(texto(r.clave));
    }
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
    olvidarLado();
    // Como el «Salir» del menú: con la web nueva no queda nada de la cuenta en la memoria (RF-TAL-10).
    window.location.assign("/");
  }

  // Con qué entró esta vez: la misma cuenta se abre de las dos formas (RF-TAL-55).
  const conCodigo = cuenta.entroCon === "codigo";
  return (
    <>
      <Encabezado
        titulo={texto("talento.menu.mi_cuenta")}
        bajada={texto(delOtroLado ? "talento.cuenta.bajada_sin_negocio" : "talento.cuenta.bajada")}
      />
      <Tarjeta titulo={texto("talento.cuenta.como_entra")}>
        <ConIcono
          icono={<IconoEntrar />}
          titulo={texto(conCodigo ? "talento.cuenta.con_correo" : "talento.cuenta.con_google")}
        >
          <Parrafo>{cuenta.nombre}</Parrafo>
          <Parrafo tono="suave">{cuenta.correo}</Parrafo>
          <Parrafo tono="suave">
            {texto(conCodigo ? "talento.cuenta.con_correo_texto" : "talento.cuenta.sin_contrasena")}
          </Parrafo>
        </ConIcono>
      </Tarjeta>
      {/* A quien trabaja en un negocio ajeno, «Su negocio» no le dice la verdad: lee dónde trabaja (RF-TAL-60). */}
      {delOtroLado || esAjeno ? null : negocio ? (
        <Tarjeta titulo={texto("talento.cuenta.su_negocio")}>
          {/* Lo del negocio se ve y se cambia en un solo sitio (R46). */}
          <ListaDeFilas
            nombre={texto("talento.cuenta.su_negocio")}
            forma="accesos"
            filas={[
              {
                id: negocio.id,
                titulo: texto("talento.negocio.titulo"),
                detalles: [negocio.nombre],
                href: "/negocio",
                icono: <IconoTienda />,
              },
            ]}
          />
          <Parrafo tono="suave">{texto("talento.cuenta.negocio_listo")}</Parrafo>
          <FilaDeBotones>
            <BotonALaPagina to="/negocio/inicio" intent="principal">
              {texto("talento.cuenta.ir_a_inicio")}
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
      {quien.tieneNegocio ? null : (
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
      )}
      {delOtroLado ? null : (
        <DondeTrabaja
          key={`trabaja:${cuenta.id}`}
          cuenta={cuenta.id}
          lugares={lugares}
          unaCuentaPorLado={cuenta.unaCuentaPorLado ?? false}
        />
      )}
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
        {hayUnCv ? <Parrafo>{texto("talento.olvidarme.y_el_cv")}</Parrafo> : null}
        <Parrafo>{texto("talento.olvidarme.no_se_borra")}</Parrafo>
        <Parrafo>{texto("talento.olvidarme.no_se_deshace")}</Parrafo>
      </Confirmacion>
      {paso ? (
        <Tarjeta>
          <ListaDeFilas
            nombre={texto(paso.texto)}
            forma="accesos"
            filas={[
              {
                id: paso.href,
                titulo: texto(paso.texto),
                href: paso.href,
                icono: delOtroLado ? <IconoTienda /> : <IconoBuscar />,
                alTocar: (e) => {
                  // Con Ctrl abre otra pestaña, y esta se queda donde está.
                  if (huella !== null && esClicSimple(e))
                    elegirLado(huella, delOtroLado ? "negocio" : "persona");
                },
              },
            ]}
          />
        </Tarjeta>
      ) : null}
      <FilaDeBotones>
        <Boton intent="enlace" icono={<IconoSalir />} cargando={saliendo} onClick={salir}>
          {texto("talento.cuenta.salir")}
        </Boton>
      </FilaDeBotones>
    </>
  );
}
