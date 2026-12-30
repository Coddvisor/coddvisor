// «Equipo de Coddvisor» (RF-TAL-52, RF-TAL-25; R44): quién puede entrar al panel, las invitaciones sin aceptar y el
// historial de cambios. Tres listas que siguen con «Ver más», y un panel lateral donde se hace todo: tocar un nombre lo
// abre (equipo-de-coddvisor/el-panel.tsx). Solo la ve quien administra, y pide el código de su app: tiene nombres y correos.
import { texto } from "@coddvisor/textos/equipo";
import {
  AvisoDeError,
  AvisoFijo,
  Boton,
  CeldaConDetalle,
  ConIniciales,
  Encabezado,
  IconoCorrecto,
  IconoEscudo,
  IconoMas,
  ListaDeFilas,
  Parrafo,
  Tabla,
  Titulo,
  useMensajePasajero,
  Vacio,
} from "@coddvisor/ui-web";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useCuentaQueMira } from "../cuenta-que-mira.ts";
import {
  type CualLista,
  type EstadoDelEquipoDeCoddvisor,
  type Invitacion,
  type Listas,
  LO_MAS,
  leerPagina,
  type Persona,
} from "../equipo-de-coddvisor/datos.ts";
import { ElPanel } from "../equipo-de-coddvisor/el-panel.tsx";
import { ComoVaElCorreo, SuAcceso } from "../equipo-de-coddvisor/estados.tsx";
import { quePaso, quienLoHizo } from "../equipo-de-coddvisor/historial.ts";
import type { Borrador, Panel } from "../equipo-de-coddvisor/pasos.ts";
import { nombreDelRol, rolDeSiempre } from "../equipo-de-coddvisor/roles.ts";
import { textoDelFallo } from "../fallo.ts";
import { frase, momento, numero } from "../formato.ts";
import { recuperarElFoco } from "../pagina-abierta.ts";
import { EntrarAlPanel } from "../piezas/entrar-al-panel.tsx";

const ruta = getRouteApi("/equipo/personas");

const VER_MAS: Readonly<Record<CualLista, string>> = {
  personas: "talento.integrantes.mas",
  invitaciones: "talento.equipo_de_coddvisor.mas_invitaciones",
  historial: "talento.equipo_de_coddvisor.mas_cambios",
};

/** Con otra cuenta empieza de cero: ni un enlace, ni un correo a medio escribir pasan a la otra persona. */
export function EquipoDeCoddvisor() {
  return <DeQuienMira key={useCuentaQueMira()} />;
}

function DeQuienMira() {
  const router = useRouter();
  const leido = ruta.useLoaderData();
  const [estado, setEstado] = useState<EstadoDelEquipoDeCoddvisor>(leido);
  // Lo que se volvió a leer manda sobre lo que se veía.
  const [deAntes, setDeAntes] = useState(leido);
  if (deAntes !== leido) {
    setDeAntes(leido);
    setEstado(leido);
  }
  // Aquí y no en la lista: si a la mitad hay que dar otra vez el código, lo escrito espera (EX-12).
  const [borrador, setBorrador] = useState<Borrador | null>(null);

  return (
    <>
      {estado.paso === "equipo" ? (
        <LasListas
          leidas={estado.listas}
          sumaGente={estado.sumaGente}
          borrador={borrador}
          alEscribir={setBorrador}
        />
      ) : (
        <>
          <Encabezado titulo={texto("talento.equipo_de_coddvisor.titulo")} />
          {estado.paso === "sin_su_parte" ? (
            <Vacio
              icono={<IconoEscudo />}
              titulo={texto("talento.equipo_de_coddvisor.sin_su_parte")}
              detalle={texto("talento.equipo_de_coddvisor.sin_su_parte_texto")}
            />
          ) : (
            <EntrarAlPanel
              paso={estado}
              alCambiar={setEstado}
              boton={texto("talento.equipo.dar_codigo")}
              alTerminar={async () => {
                // Hasta que se ve lo que abrió: si no, un segundo toque repetiría un código que ya valió.
                await router.invalidate({ sync: true });
                recuperarElFoco();
              }}
            />
          )}
        </>
      )}
    </>
  );
}

function LasListas({
  leidas,
  sumaGente,
  borrador,
  alEscribir,
}: {
  leidas: Listas;
  sumaGente: boolean;
  borrador: Borrador | null;
  alEscribir: (borrador: Borrador | null) => void;
}) {
  const router = useRouter();
  const avisar = useMensajePasajero();
  const [listas, setListas] = useState(leidas);
  const [deAntes, setDeAntes] = useState(leidas);
  if (deAntes !== leidas) {
    setDeAntes(leidas);
    setListas(leidas);
  }
  const [crecidas, setCrecidas] = useState<ReadonlySet<CualLista>>(new Set());
  const [cargando, setCargando] = useState<CualLista | null>(null);
  const [error, setError] = useState<{ en: CualLista | "todas"; texto: string } | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const roles = listas.personas.rolesQueSeDan;

  /** Las tres otra vez. La que creció con «Ver más» vuelve igual de larga: nadie pierde dónde estaba. */
  async function releer() {
    const largo = (cual: CualLista) =>
      crecidas.has(cual) ? { limite: Math.min(LO_MAS, listas[cual].filas.length) } : {};
    const [personas, invitaciones, historial] = await Promise.all([
      leerPagina("personas", largo("personas")),
      leerPagina("invitaciones", largo("invitaciones")),
      leerPagina("historial", largo("historial")),
    ]);
    if (personas.ok && invitaciones.ok && historial.ok) {
      setError(null);
      return setListas({
        personas: personas.datos,
        invitaciones: invitaciones.datos,
        historial: historial.datos,
      });
    }
    const fallo = [personas, invitaciones, historial].find((r) => !r.ok);
    if (!fallo || fallo.ok) return;
    // Venció su código, o ya no administra: la página se lee otra vez y dice qué falta.
    if (fallo.estado === 401 || fallo.estado === 404) return router.invalidate({ sync: true });
    setError({ en: "todas", texto: textoDelFallo(fallo) });
  }

  async function verMas(cual: CualLista) {
    setCargando(cual);
    setError(null);
    const r = await leerPagina(cual, { cursor: listas[cual].cursor });
    setCargando(null);
    if (!r.ok) {
      if (r.estado === 401 || r.estado === 404) return router.invalidate({ sync: true });
      return setError({ en: cual, texto: textoDelFallo(r) });
    }
    setCrecidas((c) => new Set(c).add(cual));
    setListas((l) => ({
      ...l,
      [cual]: { ...r.datos, filas: [...l[cual].filas, ...r.datos.filas] },
    }));
    // Con la última página, el botón que se tocó ya no está.
    requestAnimationFrame(recuperarElFoco);
  }

  async function terminar(mensaje: string) {
    setPanel(null);
    await releer();
    avisar({ texto: mensaje, icono: <IconoCorrecto /> });
    // La fila que abrió el panel pudo irse (una invitación cancelada).
    requestAnimationFrame(recuperarElFoco);
  }

  const suBorrador = borrador ?? { nombre: "", correo: "", rol: rolDeSiempre(roles) };
  const alResolver = (correo: string) => {
    if (suBorrador.correo === correo) alEscribir(null);
  };

  const masDe = (cual: CualLista) => (
    <>
      {error?.en === cual ? <AvisoDeError>{error.texto}</AvisoDeError> : null}
      {listas[cual].cursor ? (
        <Boton
          intent="secundario"
          ancho="completo"
          cargando={cargando === cual}
          onClick={() => void verMas(cual)}
        >
          {texto(VER_MAS[cual])}
        </Boton>
      ) : null}
    </>
  );

  return (
    <>
      <Encabezado
        titulo={texto("talento.equipo_de_coddvisor.titulo")}
        bajada={texto("talento.equipo_de_coddvisor.bajada")}
        acciones={
          // Secundario, como en la maqueta: la página es para mirar quién está (EX-10).
          sumaGente ? (
            <Boton
              intent="secundario"
              ancho="completo"
              icono={<IconoMas />}
              onClick={() => setPanel({ ve: "datos" })}
            >
              {texto("talento.integrantes.invitar")}
            </Boton>
          ) : null
        }
      />
      {sumaGente ? null : (
        <AvisoFijo tono="aviso">{texto("talento.equipo_de_coddvisor.apagado")}</AvisoFijo>
      )}
      {error?.en === "todas" ? <AvisoDeError>{error.texto}</AvisoDeError> : null}

      <Titulo nivel={2}>{texto("talento.equipo_de_coddvisor.personas")}</Titulo>
      <Personas
        filas={listas.personas.filas}
        rol={(p) => nombreDelRol(p.rol, roles)}
        alAbrir={(persona) => setPanel({ ve: "persona", persona })}
      />
      {listas.personas.filas.length === 1 && listas.personas.filas[0]?.esUnoMismo ? (
        <Parrafo tono="suave">
          {texto(
            sumaGente
              ? "talento.equipo_de_coddvisor.solo_usted"
              : "talento.equipo_de_coddvisor.solo_usted_apagado",
          )}
        </Parrafo>
      ) : null}
      {masDe("personas")}

      {listas.invitaciones.filas.length > 0 ? (
        <>
          <Titulo nivel={2}>{texto("talento.integrantes.invitaciones")}</Titulo>
          <Invitaciones
            filas={listas.invitaciones.filas}
            encendido={listas.invitaciones.correoEncendido}
            rol={(i) => nombreDelRol(i.rol, roles)}
            alAbrir={(invitacion) => setPanel({ ve: "invitacion", invitacion })}
          />
          {masDe("invitaciones")}
        </>
      ) : null}

      <Titulo nivel={2}>{texto("talento.equipo_de_coddvisor.historial")}</Titulo>
      {listas.historial.filas.length === 0 ? (
        <Parrafo tono="suave">{texto("talento.equipo_de_coddvisor.historial_vacio")}</Parrafo>
      ) : (
        <>
          <Parrafo tono="suave">
            {texto("talento.equipo_de_coddvisor.historial_nota", {
              anos: numero(listas.personas.numeros.anosConNombre),
            })}
          </Parrafo>
          <Tabla
            nombre={texto("talento.equipo_de_coddvisor.historial")}
            columnas={[
              { clave: "que", titulo: texto("talento.equipo_de_coddvisor.que_paso") },
              {
                clave: "quien",
                titulo: texto("talento.equipo_de_coddvisor.quien"),
                secundaria: true,
              },
              { clave: "cuando", titulo: texto("talento.equipo_de_coddvisor.cuando") },
            ]}
            filas={listas.historial.filas.map((c) => ({
              id: c.id,
              celdas: {
                que: (
                  <CeldaConDetalle enElTelefono={quienLoHizo(c)}>
                    {quePaso(c, roles)}
                  </CeldaConDetalle>
                ),
                quien: quienLoHizo(c),
                cuando: momento(c.cuando),
              },
            }))}
          />
          {masDe("historial")}
        </>
      )}

      {panel ? (
        <ElPanel
          panel={panel}
          alCerrar={() => setPanel(null)}
          listas={listas}
          sumaGente={sumaGente}
          borrador={suBorrador}
          alEscribir={alEscribir}
          alResolver={alResolver}
          ir={setPanel}
          releer={releer}
          terminar={terminar}
        />
      ) : null}
    </>
  );
}

function Personas({
  filas,
  rol,
  alAbrir,
}: {
  filas: readonly Persona[];
  rol: (p: Persona) => string;
  alAbrir: (p: Persona) => void;
}) {
  const ultimaVez = (p: Persona) =>
    p.ultimaVez ? momento(p.ultimaVez) : texto("talento.equipo_de_coddvisor.nunca_entro");
  return (
    <Tabla
      nombre={texto("talento.equipo_de_coddvisor.personas")}
      columnas={[
        { clave: "persona", titulo: texto("talento.integrantes.persona") },
        { clave: "rol", titulo: texto("talento.equipo_de_coddvisor.rol") },
        {
          clave: "acceso",
          titulo: texto("talento.equipo_de_coddvisor.acceso"),
          secundaria: true,
        },
        {
          clave: "ultima",
          titulo: texto("talento.equipo_de_coddvisor.ultima_vez"),
          secundaria: true,
        },
      ]}
      filas={filas.map((p) => ({
        // Su correo y no su lugar: el lugar cambia con el rol, y el foco vuelve a esta misma fila.
        id: p.correo,
        celdas: {
          persona: (
            <ConIniciales nombre={p.nombre}>
              <CeldaConDetalle
                detalles={[p.correo]}
                enElTelefono={
                  <>
                    <SuAcceso p={p} />
                    {p.ultimaVez
                      ? texto("talento.equipo_de_coddvisor.entro", { cuando: ultimaVez(p) })
                      : ultimaVez(p)}
                  </>
                }
              >
                <Boton intent="enlace" onClick={() => alAbrir(p)}>
                  {p.esUnoMismo
                    ? texto("talento.integrantes.usted", { nombre: p.nombre })
                    : p.nombre}
                </Boton>
              </CeldaConDetalle>
            </ConIniciales>
          ),
          rol: rol(p),
          acceso: <SuAcceso p={p} />,
          ultima: ultimaVez(p),
        },
      }))}
    />
  );
}

function Invitaciones({
  filas,
  encendido,
  rol,
  alAbrir,
}: {
  filas: readonly Invitacion[];
  encendido: boolean;
  rol: (i: Invitacion) => string;
  alAbrir: (i: Invitacion) => void;
}) {
  return (
    <ListaDeFilas
      nombre={texto("talento.integrantes.invitaciones")}
      filas={filas.map((i) => ({
        id: i.id,
        titulo: (
          <Boton intent="enlace" onClick={() => alAbrir(i)}>
            {i.nombre}
          </Boton>
        ),
        detalles: [
          i.correo,
          rol(i),
          frase(
            {
              hoy: "talento.integrantes.invitacion_vence_hoy",
              otro: "talento.integrantes.invitacion_vence",
            },
            i.venceEn,
          ),
        ],
        estado: <ComoVaElCorreo i={i} encendido={encendido} />,
      }))}
    />
  );
}
