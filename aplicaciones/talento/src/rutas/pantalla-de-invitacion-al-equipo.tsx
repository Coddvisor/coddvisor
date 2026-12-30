// Lo que ve quien recibió una invitación al equipo de Coddvisor (RF-TAL-52, EX-04; R44), en una tarjeta centrada (EX-08):
// entrar con el Google de ese correo, preparar su app de códigos en su propio celular y aceptar con el código. Con otra
// cuenta lee con cuál entró, y no a qué correo se invitó. La que ya no vale dice qué pasó y qué hacer.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos/equipo";
import {
  AvisoDeError,
  Boton,
  BotonDeGoogle,
  CeldaConDetalle,
  ListaDeDatos,
  Parrafo,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { entrarConGoogle, pedir } from "../cliente.ts";
import { useCuentaQueMira } from "../cuenta-que-mira.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { textoDelFallo } from "../equipo-de-coddvisor/fallo.ts";
import type { ComoSeCerro, EstadoDeLaInvitacion } from "../equipo-de-coddvisor/invitacion.ts";
import { loQuePuede, nombreDelRol } from "../equipo-de-coddvisor/roles.ts";
import { momento } from "../formato.ts";
import { recuperarElFoco } from "../pagina-abierta.ts";
import { DarElCodigo, useAppDeCodigos } from "../piezas/app-de-codigos.tsx";
import { EntradaDesdeOtraApp } from "../piezas/entrada-desde-otra-app.tsx";
import { A_LA_INVITACION_AL_EQUIPO } from "../regreso.ts";

// La ruta lo pide de aquí: así baja todo junto.
export { estadoDeLaInvitacion } from "../equipo-de-coddvisor/invitacion.ts";

const ruta = getRouteApi("/equipo/invitacion");
/** Google volvió sin entrar: ese correo no tiene cuenta, y esta invitación, que es de otro, no se la da. */
const SIN_CUENTA = "identidad.entrar.errores.sin_alta";

const CERRADA: Readonly<Record<ComoSeCerro, readonly [titulo: string, texto: string]>> = {
  usada: ["talento.invitacion_al_equipo.usada.titulo", "talento.invitacion_al_equipo.usada.texto"],
  vencida: [
    "talento.invitacion_al_equipo.vencida.titulo",
    "talento.invitacion_al_equipo.vencida.texto",
  ],
  cancelada: [
    "talento.invitacion_al_equipo.cancelada.titulo",
    "talento.invitacion_al_equipo.cancelada.texto",
  ],
  sin_efecto: [
    "talento.invitacion_al_equipo.sin_efecto.titulo",
    "talento.invitacion_al_equipo.sin_efecto.texto",
  ],
  anterior: [
    "talento.invitacion_al_equipo.anterior.titulo",
    "talento.invitacion_al_equipo.anterior.texto",
  ],
};

/** Con otra cuenta empieza de cero: una clave a la vista no pasa a la otra persona. */
export function InvitacionAlEquipo() {
  return <DeQuienMira key={useCuentaQueMira()} />;
}

function DeQuienMira() {
  const router = useRouter();
  const estado = ruta.useLoaderData();
  const { error } = ruta.useSearch();
  const deVuelta = error === undefined ? null : claveDelErrorAlEntrar(error);
  // Quien la acepta la ve pasar a «ya es del equipo» en la misma página, con su nombre: después ya no llega.
  const [nombre, setNombre] = useState<string | null>(null);

  switch (estado.paso) {
    case "sin_codigo":
      return (
        <Hoja titulo={texto("talento.invitacion_al_equipo.titulo")}>
          <AvisoDeError>{texto("identidad.invitacion.sin_codigo")}</AvisoDeError>
        </Hoja>
      );
    case "fallo":
      return (
        <Hoja titulo={texto("talento.invitacion_al_equipo.titulo")}>
          <AvisoDeError>{texto(estado.clave)}</AvisoDeError>
          <Boton
            intent="secundario"
            ancho="completo"
            onClick={() => void router.invalidate({ sync: true }).then(recuperarElFoco)}
          >
            {texto("talento.error.reintentar")}
          </Boton>
        </Hoja>
      );
    case "entrar":
      return deVuelta === SIN_CUENTA ? (
        <ParaOtroCorreo codigo={estado.codigo} correo={null} error={null} />
      ) : (
        <Hoja titulo={texto("talento.invitacion_al_equipo.titulo")}>
          <Parrafo>{texto("talento.invitacion_al_equipo.entrar_texto")}</Parrafo>
          <ConGoogle codigo={estado.codigo} error={deVuelta} />
        </Hoja>
      );
    case "con_google":
      return (
        <Hoja titulo={texto("talento.invitacion_al_equipo.titulo")}>
          <Parrafo>{texto("talento.invitacion_al_equipo.entrar_texto")}</Parrafo>
          <ConGoogle
            codigo={estado.codigo}
            error={deVuelta ?? "identidad.errores.equipo_solo_con_google"}
          />
        </Hoja>
      );
    case "otra":
      // Con otra cuenta abierta probó un Google que no tiene cuenta: tampoco es el del correo invitado.
      return deVuelta === SIN_CUENTA ? (
        <ParaOtroCorreo codigo={estado.codigo} correo={null} error={null} />
      ) : (
        <ParaOtroCorreo codigo={estado.codigo} correo={estado.correo} error={deVuelta} />
      );
    case "aceptar":
      return <Aceptar {...estado} alAceptar={setNombre} />;
    case "lista":
      return <YaEsDelEquipo partes={estado.partes} nombre={nombre} />;
    case "cerrada": {
      const [titulo, dice] = CERRADA[estado.como];
      return (
        <Hoja titulo={texto(titulo)}>
          <Parrafo>{texto(dice)}</Parrafo>
          {/* Si la aceptó quien mira, entrando vuelve aquí y lee lo que sigue. */}
          {estado.como === "usada" ? <ConGoogle codigo={null} error={deVuelta} /> : null}
        </Hoja>
      );
    }
  }
}

function Hoja({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Tarjeta>
      <Titulo>{titulo}</Titulo>
      {children}
    </Tarjeta>
  );
}

/** Entrar con Google y volver aquí. Dentro de otra aplicación, Google no deja: se dice, con el enlace para llevárselo. */
function ConGoogle({ codigo, error }: { codigo: string | null; error: string | null }) {
  const [clave, setClave] = useState(error);
  return (
    <>
      {codigo ? <EntradaDesdeOtraApp camino={`/equipo/invitacion#${codigo}`} /> : null}
      {clave ? <AvisoDeError>{texto(clave)}</AvisoDeError> : null}
      <BotonDeGoogle
        alTocar={async () => {
          setClave(null);
          setClave(await entrarConGoogle(A_LA_INVITACION_AL_EQUIPO));
        }}
      >
        {texto("talento.entrar.boton")}
      </BotonDeGoogle>
    </>
  );
}

function ParaOtroCorreo({
  codigo,
  correo,
  error,
}: {
  codigo: string;
  correo: string | null;
  /** Por qué no pudo entrar con Google, si volvió con un error. */
  error: string | null;
}) {
  return (
    <Hoja titulo={texto("talento.invitacion_al_equipo.otra.titulo")}>
      <Parrafo>
        {correo
          ? texto("talento.invitacion_al_equipo.otra.entro_con", { correo })
          : texto("talento.invitacion_al_equipo.otra.texto")}
      </Parrafo>
      <ConGoogle codigo={codigo} error={error} />
    </Hoja>
  );
}

function Aceptar({
  codigo,
  vista,
  app: situacion,
  alAceptar,
}: Extract<EstadoDeLaInvitacion, { paso: "aceptar" }> & {
  alAceptar: (nombre: string | null) => void;
}) {
  const router = useRouter();
  const app = useAppDeCodigos("/api/cuenta/segundo-paso");
  const [direccion, setDireccion] = useState<string | null>(null);
  const [preparada, setPreparada] = useState(situacion !== "sin_anotar");
  /** El código ya valió en esta sesión y falta aceptar: no se pide otro. */
  const [dado, setDado] = useState(false);
  const [aceptando, setAceptando] = useState(false);
  const [noVale, setNoVale] = useState<string | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const puede = vista.rol ? loQuePuede(vista.rol) : null;

  async function preparar() {
    setNoVale(null);
    setFallo(null);
    const r = await app.preparar();
    // Con 409 la confirmó en otra pestaña: falta solo el código.
    if (!r.ok && r.estado !== 409) return setFallo(textoDelFallo(r));
    setDireccion(r.ok ? r.datos.direccion : null);
    setPreparada(true);
    requestAnimationFrame(recuperarElFoco);
  }

  async function aceptar() {
    setFallo(null);
    setDado(true);
    setAceptando(true);
    const r = await pedir("/api/equipo/invitacion/aceptar", {
      metodo: "POST",
      cuerpo: { codigo },
    });
    // Se aceptó, o ya no es suya o ya no vale: la página se lee otra vez y dice cómo quedó. Con los demás, se reintenta.
    if (r.ok || [401, 404, 410].includes(r.estado)) {
      if (r.ok) alAceptar(vista.nombre);
      await router.invalidate({ sync: true });
    } else setFallo(textoDelFallo(r));
    setAceptando(false);
    // El campo del código ya no está: sin esto, el foco quedaría en ningún lado.
    requestAnimationFrame(recuperarElFoco);
  }

  return (
    <Hoja titulo={texto("talento.invitacion_al_equipo.titulo")}>
      <ListaDeDatos
        datos={[
          { etiqueta: texto("talento.invitacion_al_equipo.le_invita"), valor: vista.invita },
          {
            etiqueta: texto("identidad.invitacion.rol"),
            valor: vista.rol ? (
              <CeldaConDetalle detalles={puede ? [puede] : []}>
                {nombreDelRol(vista.rol)}
              </CeldaConDetalle>
            ) : null,
          },
          {
            etiqueta: texto("identidad.invitacion.vence"),
            valor: vista.venceEn ? momento(vista.venceEn) : null,
          },
        ]}
      />
      {fallo ? <AvisoDeError>{fallo}</AvisoDeError> : null}
      {dado ? (
        <>
          <Parrafo>{texto("talento.invitacion_al_equipo.ya_dio_su_codigo")}</Parrafo>
          <Boton intent="principal" ancho="completo" cargando={aceptando} onClick={aceptar}>
            {texto("identidad.invitacion.aceptar")}
          </Boton>
        </>
      ) : preparada ? (
        <DarElCodigo
          // Con otra clave empieza de cero: el código escrito era de la anterior.
          key={direccion ?? ""}
          direccion={direccion}
          alPrepararDeNuevo={
            (situacion !== "activo" && !direccion) || (direccion && noVale) ? preparar : null
          }
          ocupado={app.ocupado}
          error={noVale}
          boton={texto("identidad.invitacion.aceptar")}
          intent="principal"
          alDar={async (escrito) => {
            setNoVale(null);
            setNoVale(await app.dar(escrito, aceptar));
          }}
        />
      ) : (
        <>
          <Titulo nivel={2}>{texto("talento.invitacion_al_equipo.primero_su_app")}</Titulo>
          <Parrafo>{texto("talento.invitacion_al_equipo.por_que_su_app")}</Parrafo>
          <Parrafo tono="suave">{texto("talento.invitacion_al_equipo.en_su_celular")}</Parrafo>
          <Boton intent="principal" ancho="completo" cargando={app.ocupado} onClick={preparar}>
            {texto("talento.equipo.anotar")}
          </Boton>
        </>
      )}
    </Hoja>
  );
}

function YaEsDelEquipo({ partes, nombre }: { partes: readonly string[]; nombre: string | null }) {
  const [primero] = (nombre ?? "").trim().split(/\s+/);
  const titulo = primero
    ? texto("talento.invitacion_al_equipo.lista", { nombre: primero })
    : texto("talento.invitacion_al_equipo.lista_sin_nombre");
  if (partes.includes("cola"))
    return (
      <Hoja titulo={titulo}>
        <Parrafo>{texto("talento.invitacion_al_equipo.puede_revisar")}</Parrafo>
        <BotonALaPagina to="/equipo" intent="principal" ancho="completo">
          {texto("talento.invitacion_al_equipo.ir_a_revisar")}
        </BotonALaPagina>
      </Hoja>
    );
  if (partes.includes("cifras"))
    return (
      <Hoja titulo={titulo}>
        <Parrafo>{texto("talento.invitacion_al_equipo.puede_ver_cifras")}</Parrafo>
        <BotonALaPagina to="/equipo/cifras" intent="principal" ancho="completo">
          {texto("talento.invitacion_al_equipo.ir_a_las_cifras")}
        </BotonALaPagina>
      </Hoja>
    );
  // La aceptó, y después le quitaron el acceso.
  return (
    <Hoja titulo={texto("talento.invitacion_al_equipo.usada.titulo")}>
      <Parrafo>{texto("talento.invitacion_al_equipo.usada.sin_acceso")}</Parrafo>
    </Hoja>
  );
}
