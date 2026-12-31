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
import { useEffect, useRef, useState } from "react";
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
import { ComoVaElCorreo, Correo, SuAcceso } from "../equipo-de-coddvisor/estados.tsx";
import { textoDelFallo } from "../equipo-de-coddvisor/fallo.ts";
import { quePaso, quienLoHizo } from "../equipo-de-coddvisor/historial.ts";
import { type Borrador, type Panel, venceEl } from "../equipo-de-coddvisor/pasos.ts";
import { nombreDelRol, rolDeSiempre } from "../equipo-de-coddvisor/roles.ts";
import { momento, numero } from "../formato.ts";
import { recuperarElFoco } from "../pagina-abierta.ts";
import { EntrarAlPanel } from "../piezas/entrar-al-panel.tsx";

// La ruta lo pide de aquí: así baja todo junto.
export { estadoDelEquipoDeCoddvisor } from "../equipo-de-coddvisor/datos.ts";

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
  // Aquí y no en la lista: si a la mitad hay que dar otra vez el código, lo escrito y el paso del panel esperan (EX-12).
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  /** Venció el código con algo a medio guardar: se dice, porque el panel desaparece. */
  const [vencio, setVencio] = useState(false);

  if (estado.paso === "equipo")
    return (
      <LasListas
        leidas={estado.listas}
        sumaGente={estado.sumaGente}
        borrador={borrador}
        alEscribir={setBorrador}
        panel={panel}
        ir={setPanel}
        alVencer={() => setVencio(true)}
      />
    );
  return (
    <>
      <Encabezado titulo={texto("talento.equipo_de_coddvisor.titulo")} />
      {vencio && estado.paso === "codigo" ? (
        <AvisoDeError aLaVista>{texto("talento.equipo_de_coddvisor.vencio")}</AvisoDeError>
      ) : null}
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
            setVencio(false);
            recuperarElFoco();
          }}
        />
      )}
    </>
  );
}

function LasListas({
  leidas,
  sumaGente,
  borrador,
  alEscribir,
  panel,
  ir,
  alVencer,
}: {
  leidas: Listas;
  sumaGente: boolean;
  borrador: Borrador | null;
  alEscribir: (borrador: Borrador | null) => void;
  panel: Panel | null;
  ir: (panel: Panel | null) => void;
  alVencer: () => void;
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
  const [cargando, setCargando] = useState<ReadonlySet<CualLista>>(new Set());
  const [error, setError] = useState<{
    readonly en: CualLista | "todas";
    readonly texto: string;
    /** Lo que se ve puede no estar al día: se ofrece leerlo otra vez. */
    readonly vieja?: true;
  } | null>(null);
  /** A qué fila va el foco: la primera nueva, o la de quien se acaba de cambiar. */
  const [enfocada, setEnfocada] = useState<{ cual: CualLista; id: string } | null>(null);
  const roles = listas.personas.rolesQueSeDan;

  const abrir = (p: Panel) => {
    setError(null);
    ir(p);
  };

  // Si se lee dos veces seguidas, vale la última.
  const vuelta = useRef(0);
  /** Las tres otra vez. La que creció con «Ver más» vuelve igual de larga: nadie pierde dónde estaba. */
  async function releer(noSeGuardo = false) {
    vuelta.current += 1;
    const esta = vuelta.current;
    const largo = (cual: CualLista) =>
      crecidas.has(cual) ? { limite: Math.min(LO_MAS, listas[cual].filas.length) } : {};
    const [personas, invitaciones, historial] = await Promise.all([
      leerPagina("personas", largo("personas")),
      leerPagina("invitaciones", largo("invitaciones")),
      leerPagina("historial", largo("historial")),
    ]);
    if (esta !== vuelta.current) return;
    if (personas.ok && invitaciones.ok && historial.ok) {
      setError(null);
      return setListas({
        personas: personas.datos,
        invitaciones: invitaciones.datos,
        historial: historial.datos,
      });
    }
    // Venció su código, o ya no administra: la página se lee otra vez y dice qué falta.
    if ([personas, invitaciones, historial].some((r) => r.estado === 401 || r.estado === 404))
      return alDarOtraVezElCodigo(noSeGuardo);
    setError({
      en: "todas",
      texto: texto("talento.equipo_de_coddvisor.lista_vieja"),
      vieja: true,
    });
  }

  async function alDarOtraVezElCodigo(noSeGuardo: boolean) {
    if (noSeGuardo) alVencer();
    await router.invalidate({ sync: true });
    requestAnimationFrame(recuperarElFoco);
  }

  async function verMas(cual: CualLista) {
    const { cursor } = listas[cual];
    setCargando((c) => new Set(c).add(cual));
    setError(null);
    const r = await leerPagina(cual, { cursor });
    setCargando((c) => new Set([...c].filter((x) => x !== cual)));
    if (!r.ok) {
      if (r.estado === 401 || r.estado === 404) return alDarOtraVezElCodigo(false);
      return setError({ en: cual, texto: textoDelFallo(r) });
    }
    setCrecidas((c) => new Set(c).add(cual));
    setListas((l) =>
      // Mientras tanto se leyeron otra vez: esta página ya no sigue a lo que se ve.
      l[cual].cursor !== cursor
        ? l
        : { ...l, [cual]: { ...r.datos, filas: [...l[cual].filas, ...r.datos.filas] } },
    );
    // El botón que se tocó puede ya no estar, y Tab seguiría de largo: el foco va a la primera nueva.
    const [primera] = r.datos.filas;
    if (primera) setEnfocada({ cual, id: "lugarId" in primera ? primera.correo : primera.id });
  }

  async function terminar(mensaje: string, correo?: string) {
    ir(null);
    await releer();
    avisar({ texto: mensaje, icono: <IconoCorrecto /> });
    // Su fila pudo cambiar de lugar o irse: el foco vuelve a ella o, si ya no está, al título.
    if (correo) setEnfocada({ cual: "personas", id: correo });
    requestAnimationFrame(recuperarElFoco);
  }

  async function noSeHizo(mensaje: string) {
    ir(null);
    await releer();
    setError({ en: "todas", texto: mensaje });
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
          cargando={cargando.has(cual)}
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
              onClick={() => abrir({ ve: "datos" })}
            >
              {texto("talento.integrantes.invitar")}
            </Boton>
          ) : null
        }
      />
      {sumaGente ? null : (
        <AvisoFijo tono="aviso">{texto("talento.equipo_de_coddvisor.apagado")}</AvisoFijo>
      )}
      {error?.en === "todas" ? (
        <AvisoDeError aLaVista>
          <Parrafo>{error.texto}</Parrafo>
          {error.vieja ? (
            <Boton intent="enlace" onClick={() => void releer()}>
              {texto("talento.error.reintentar")}
            </Boton>
          ) : null}
        </AvisoDeError>
      ) : null}

      <Titulo nivel={2}>{texto("talento.equipo_de_coddvisor.personas")}</Titulo>
      <Personas
        filas={listas.personas.filas}
        rol={(p) => nombreDelRol(p.rol, roles)}
        enfocada={enfocada?.cual === "personas" ? enfocada : null}
        alAbrir={(persona) => abrir({ ve: "persona", persona })}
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
            enfocada={enfocada?.cual === "invitaciones" ? enfocada : null}
            alAbrir={(invitacion) => abrir({ ve: "invitacion", invitacion })}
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
            enfocada={enfocada?.cual === "historial" ? enfocada : null}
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
                  <CeldaConDetalle enElTelefono={<CeldaConDetalle detalles={[quienLoHizo(c)]} />}>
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
          alCerrar={() => ir(null)}
          listas={listas}
          sumaGente={sumaGente}
          borrador={suBorrador}
          alEscribir={alEscribir}
          alResolver={alResolver}
          ir={ir}
          releer={releer}
          terminar={terminar}
          noSeHizo={noSeHizo}
        />
      ) : null}
    </>
  );
}

function Personas({
  filas,
  rol,
  enfocada,
  alAbrir,
}: {
  filas: readonly Persona[];
  rol: (p: Persona) => string;
  enfocada: { id: string } | null;
  alAbrir: (p: Persona) => void;
}) {
  const ultimaVez = (p: Persona) =>
    p.ultimaVez ? momento(p.ultimaVez) : texto("talento.equipo_de_coddvisor.nunca_entro");
  return (
    <Tabla
      enfocada={enfocada}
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
                detalles={[<Correo key="correo">{p.correo}</Correo>]}
                enElTelefono={
                  <CeldaConDetalle
                    detalles={[
                      p.ultimaVez
                        ? texto("talento.equipo_de_coddvisor.entro", { cuando: ultimaVez(p) })
                        : ultimaVez(p),
                    ]}
                  >
                    <SuAcceso p={p} />
                  </CeldaConDetalle>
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
  enfocada,
  alAbrir,
}: {
  filas: readonly Invitacion[];
  encendido: boolean;
  rol: (i: Invitacion) => string;
  enfocada: { id: string } | null;
  alAbrir: (i: Invitacion) => void;
}) {
  const laEnfocada = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (enfocada) laEnfocada.current?.focus();
  }, [enfocada]);
  return (
    <ListaDeFilas
      nombre={texto("talento.integrantes.invitaciones")}
      filas={filas.map((i) => ({
        id: i.id,
        titulo: (
          <Boton
            ref={i.id === enfocada?.id ? laEnfocada : null}
            intent="enlace"
            onClick={() => alAbrir(i)}
          >
            {i.nombre}
          </Boton>
        ),
        detalles: [<Correo key="correo">{i.correo}</Correo>, rol(i), venceEl(i)],
        estado: <ComoVaElCorreo i={i} encendido={encendido} />,
      }))}
    />
  );
}
