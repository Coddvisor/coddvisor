// Una persona del equipo de Coddvisor (RF-TAL-52, RF-TAL-25): quién es, corregir su nombre, cambiar su rol, y quitarle o
// devolverle el acceso. A quien no se le puede cambiar algo se le dice por qué. Quitar pregunta antes (EX-11).
import { LARGO_DEL_NOMBRE } from "@coddvisor/identidad/contratos/valores";
import { texto } from "@coddvisor/textos/equipo";
import {
  AvisoDeError,
  AvisoFijo,
  Boton,
  CampoDeTexto,
  CeldaConDetalle,
  Confirmacion,
  ConIniciales,
  Eleccion,
  Formulario,
  IconoCorregir,
  IconoQuitar,
  IconoUsuario,
  ListaDeDatos,
  Parrafo,
  Pila,
} from "@coddvisor/ui-web";
import { type FormEvent, useState } from "react";
import { operar } from "../cliente.ts";
import type { Fallo } from "../fallo.ts";
import { dia, momento } from "../formato.ts";
import {
  CAMBIO,
  type DelPaso,
  loMaloDelNombre,
  type Rechazo,
  siSePerdioElPaso,
  Volver,
} from "./comun.tsx";
import { ConCodigo } from "./con-codigo.tsx";
import { buscarPorCorreo, type Listas, type Persona, RUTA } from "./datos.ts";
import { Correo, SuAcceso } from "./estados.tsx";
import { textoDelFallo } from "./fallo.ts";
import type { Panel } from "./pasos.ts";
import { loQuePuede, nombreDelRol, opcionesDeRol } from "./roles.ts";

type DeUnaPersona = DelPaso & { panel: Extract<Panel, { persona: Persona }> };

/** Otra persona la cambió primero: vale lo suyo, y se ve cómo quedó. Falso si el fallo era otro. */
async function siCambioAntes(
  r: Rechazo,
  p: Persona,
  { ir, releer, noSeHizo }: DelPaso,
): Promise<boolean> {
  if (r.clave !== CAMBIO) return false;
  const persona = await buscarPorCorreo("personas", p.correo);
  if (!persona) {
    await noSeHizo(texto("talento.equipo_de_coddvisor.cambio_a_la_vez"));
    return true;
  }
  await releer();
  ir({
    ve: "persona",
    persona,
    nota: texto("talento.equipo_de_coddvisor.cambio_a_la_vez"),
  });
  return true;
}

/** Si pudo enviar invitaciones que siguen esperando: al salir, o al dejar de administrar, dejan de valer. */
const puedeTenerEnviadas = (p: Persona, { invitaciones }: Listas) =>
  invitaciones.cursor !== null || invitaciones.filas.some((i) => i.invita === p.nombre);

/** Por qué a esta persona no se le cambia el rol ni el acceso desde aquí, o nulo. */
function porQueNoSeCambia(p: Persona): string | null {
  if (p.esUnoMismo)
    return texto(
      p.esDelPiso
        ? "talento.equipo_de_coddvisor.es_usted_fijo"
        : "talento.equipo_de_coddvisor.es_usted",
    );
  if (p.esDelPiso) return texto("talento.equipo_de_coddvisor.es_fijo");
  if (p.tieneAcceso) return null;
  if (!p.cuentaActiva) return texto("identidad.errores.cuenta_ya_no_activa");
  return p.eraDelPiso ? texto("identidad.errores.era_del_piso") : null;
}

export function UnaPersona(props: DeUnaPersona) {
  const { listas, sumaGente, ir, terminar, releer, panel } = props;
  const p = panel.persona;
  const [preguntando, setPreguntando] = useState(false);
  const [quitando, setQuitando] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const porQueNo = porQueNoSeCambia(p);
  const puede = loQuePuede(p.rol);

  async function quitar() {
    setFallo(null);
    setQuitando(true);
    const r = await operar(`equipo:quitar:${p.lugarId}`, `${RUTA}/${p.lugarId}/quitar`, {});
    setQuitando(false);
    if (r.ok)
      return terminar(texto("talento.equipo_de_coddvisor.quitado", { nombre: p.nombre }), p.correo);
    if (r.clave === CAMBIO) setPreguntando(false);
    if (await siCambioAntes(r, p, props)) return;
    setFallo(textoDelFallo(await siSePerdioElPaso(r, releer)));
  }

  return (
    <>
      {panel.nota ? <AvisoDeError>{panel.nota}</AvisoDeError> : null}
      <ConIniciales nombre={p.nombre}>
        <Parrafo>
          <Correo>{p.correo}</Correo>
        </Parrafo>
        <SuAcceso p={p} />
      </ConIniciales>
      <ListaDeDatos
        datos={[
          {
            etiqueta: texto("talento.equipo_de_coddvisor.rol"),
            valor: (
              <CeldaConDetalle detalles={puede ? [puede] : []}>
                {nombreDelRol(p.rol, listas.personas.rolesQueSeDan)}
              </CeldaConDetalle>
            ),
          },
          {
            etiqueta: texto("talento.equipo_de_coddvisor.ultima_vez_que_entro"),
            valor: p.ultimaVez
              ? momento(p.ultimaVez)
              : texto("talento.equipo_de_coddvisor.nunca_entro"),
          },
          {
            etiqueta: texto("talento.equipo_de_coddvisor.en_el_equipo_desde"),
            valor: p.invito
              ? texto("talento.equipo_de_coddvisor.desde_e_invito", {
                  fecha: dia(p.enElEquipoDesde),
                  quien: p.invito,
                })
              : dia(p.enElEquipoDesde),
          },
        ]}
      />
      {porQueNo ? <AvisoFijo>{porQueNo}</AvisoFijo> : null}
      <Pila>
        {!porQueNo && sumaGente ? (
          <Boton
            intent="secundario"
            ancho="completo"
            icono={<IconoUsuario />}
            onClick={() => ir({ ve: p.tieneAcceso ? "rol" : "devolver", persona: p })}
          >
            {texto(
              p.tieneAcceso ? "talento.integrantes.cambiar_rol" : "talento.integrantes.reactivar",
            )}
          </Boton>
        ) : null}
        <Boton
          intent="secundario"
          ancho="completo"
          icono={<IconoCorregir />}
          onClick={() => ir({ ve: "nombre", persona: p })}
        >
          {texto(
            p.esUnoMismo
              ? "talento.equipo_de_coddvisor.corregir_mi_nombre"
              : "talento.equipo_de_coddvisor.corregir_su_nombre",
          )}
        </Boton>
        {!porQueNo && p.tieneAcceso ? (
          <Boton
            intent="discreto"
            icono={<IconoQuitar />}
            onClick={() => {
              setFallo(null);
              setPreguntando(true);
            }}
          >
            {texto("talento.equipo_de_coddvisor.quitar")}
          </Boton>
        ) : null}
        {!porQueNo && !sumaGente ? (
          <Parrafo tono="suave">
            {texto(
              p.tieneAcceso
                ? "talento.equipo_de_coddvisor.rol_todavia_no"
                : "talento.equipo_de_coddvisor.devolver_todavia_no",
            )}
          </Parrafo>
        ) : null}
      </Pila>
      <Confirmacion
        abierta={preguntando}
        titulo={texto("talento.equipo_de_coddvisor.quitar_titulo", { nombre: p.nombre })}
        confirmar={texto("talento.equipo_de_coddvisor.quitar")}
        volver={texto("talento.equipo_de_coddvisor.volver")}
        alConfirmar={() => void quitar()}
        alVolver={() => setPreguntando(false)}
        cargando={quitando}
        error={fallo ?? undefined}
      >
        <Parrafo>{texto("talento.equipo_de_coddvisor.quitar_texto")}</Parrafo>
        {puedeTenerEnviadas(p, listas) ? (
          <Parrafo>{texto("talento.equipo_de_coddvisor.al_quitar")}</Parrafo>
        ) : null}
        {sumaGente ? null : (
          <Parrafo tono="suave">{texto("talento.equipo_de_coddvisor.quitar_sin_devolver")}</Parrafo>
        )}
      </Confirmacion>
    </>
  );
}

export function SuNombre(props: DeUnaPersona) {
  const { formulario, alOcupar, ir, terminar, releer } = props;
  const p = props.panel.persona;
  const [malo, setMalo] = useState<string | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nombre = String(new FormData(e.currentTarget).get("nombre") ?? "").trim();
    const mal = loMaloDelNombre(nombre);
    setMalo(mal);
    setFallo(null);
    if (mal) return;
    alOcupar(true);
    const r = await operar(`equipo:nombre:${p.lugarId}`, `${RUTA}/${p.lugarId}/nombre`, {
      cuerpo: { nombreId: p.nombreId, nombre },
    });
    alOcupar(false);
    if (r.ok) return terminar(texto("talento.equipo_de_coddvisor.nombre_guardado"), p.correo);
    if (await siCambioAntes(r, p, props)) return;
    // Si hay que dar otra vez el código, lo escrito espera.
    ir({ ve: "nombre", persona: p, escrito: nombre });
    setFallo(textoDelFallo(await siSePerdioElPaso(r, releer)));
  }

  return (
    <>
      <Volver alTocar={() => ir({ ve: "persona", persona: p })}>
        {texto("talento.equipo_de_coddvisor.volver")}
      </Volver>
      <Formulario id={formulario} onSubmit={guardar}>
        <CampoDeTexto
          name="nombre"
          etiqueta={texto("talento.equipo_de_coddvisor.nombre")}
          ayuda={texto("talento.equipo_de_coddvisor.nombre_nuevo_ayuda")}
          error={malo ?? undefined}
          autoComplete="off"
          maxLength={LARGO_DEL_NOMBRE}
          defaultValue={props.panel.escrito ?? p.nombre}
        />
        {fallo ? <AvisoDeError>{fallo}</AvisoDeError> : null}
      </Formulario>
    </>
  );
}

export function SuRol(props: DeUnaPersona) {
  const { formulario, alOcupar, listas, alResolver, ir, terminar, releer } = props;
  const p = props.panel.persona;
  const roles = listas.personas.rolesQueSeDan;
  const [rol, setRol] = useState(p.rol);

  async function guardar(codigo: string): Promise<Fallo | null> {
    const r = await operar(`equipo:rol:${p.lugarId}`, `${RUTA}/${p.lugarId}/rol`, {
      cuerpo: { rol },
      aparte: { codigo },
    });
    if (r.ok) {
      alResolver(p.correo);
      await terminar(
        texto("talento.equipo_de_coddvisor.rol_guardado", {
          nombre: p.nombre,
          rol: nombreDelRol(rol, roles),
        }),
        p.correo,
      );
      return null;
    }
    return (await siCambioAntes(r, p, props)) ? null : siSePerdioElPaso(r, releer);
  }

  return (
    <>
      <Volver alTocar={() => ir({ ve: "persona", persona: p })}>
        {texto("talento.equipo_de_coddvisor.volver")}
      </Volver>
      <ConCodigo
        id={formulario}
        alOcupar={alOcupar}
        loImpide={() => (rol === p.rol ? texto("talento.equipo_de_coddvisor.mismo_rol") : null)}
        alDar={guardar}
      >
        <Parrafo>
          {texto("talento.equipo_de_coddvisor.rol_de_hoy", { rol: nombreDelRol(p.rol, roles) })}
        </Parrafo>
        <Eleccion
          name="rol"
          leyenda={texto("talento.integrantes.rol")}
          opciones={opcionesDeRol(roles, p.rol)}
          elegida={rol}
          alElegir={setRol}
        />
        {puedeTenerEnviadas(p, listas) ? (
          <Parrafo tono="suave">{texto("talento.equipo_de_coddvisor.al_cambiar_de_rol")}</Parrafo>
        ) : null}
      </ConCodigo>
    </>
  );
}

export function DevolverElAcceso(props: DeUnaPersona) {
  const { formulario, alOcupar, listas, alResolver, ir, terminar, releer } = props;
  const p = props.panel.persona;

  async function devolver(codigo: string): Promise<Fallo | null> {
    const r = await operar(`equipo:devolver:${p.lugarId}`, `${RUTA}/${p.lugarId}/devolver`, {
      aparte: { codigo },
    });
    if (r.ok) {
      alResolver(p.correo);
      await terminar(texto("talento.integrantes.reactivado", { nombre: p.nombre }), p.correo);
      return null;
    }
    return (await siCambioAntes(r, p, props)) ? null : siSePerdioElPaso(r, releer);
  }

  return (
    <>
      <Volver alTocar={() => ir({ ve: "persona", persona: p })}>
        {texto("talento.equipo_de_coddvisor.volver")}
      </Volver>
      <ConCodigo id={formulario} alOcupar={alOcupar} alDar={devolver}>
        <Parrafo>
          {texto("talento.equipo_de_coddvisor.devolver_texto", {
            rol: nombreDelRol(p.rol, listas.personas.rolesQueSeDan),
          })}
        </Parrafo>
      </ConCodigo>
    </>
  );
}
