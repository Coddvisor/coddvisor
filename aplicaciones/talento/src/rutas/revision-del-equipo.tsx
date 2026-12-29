// Las pantallas del equipo de Coddvisor. Bajan aparte de la web (RF-TAL-27): las rutas, en equipo.tsx.
//
// La revisión (RF-TAL-06, decisión D4): primero el
// código de su app (el segundo paso, obligatorio), después la cola de los
// primeros avisos, en una tabla (EX-08), y cada caso, para aprobarlo o no
// publicarlo con un motivo de la lista. Un caso de cancelaciones (RF-TAL-14)
// dice cuántas y cuándo, y solo se marca como revisado. Un caso de reportes
// (RF-TAL-17) muestra primero lo que se reportó, aunque el negocio lo haya
// cambiado después, y dice cuántos por motivo y cuándo, nunca quién: se
// desestima, y el aviso queda como está, o se retira con un motivo de la lista,
// también si ya se cerró (R34). Quien no es del equipo no ve nada.
// La misma cola trae los mensajes a Coddvisor (RF-TAL-47): se abre uno, se responde
// por correo y se marca como respondido.
// Y los negocios que cambiaron su nombre o su frase (RF-TAL-54): se lee lo de antes y lo nuevo, y se aprueba lo que se leyó.
// En el primer aviso de una persona jurídica, el equipo ve la dirección del
// local y la marca como revisada o le quita la marca: sin ella, la primera
// entrevista del negocio es por llamada (decisión del 12-dic-2026).
// Baja en su propio archivo: quien busca trabajo no la descarga (RF-TAL-27, EX-20). Sus rutas: equipo.tsx.
import type {
  CambioDeFichaResuelto,
  Caso,
  Catalogos,
  Cola,
  DireccionMarcada,
  MensajeACoddvisor,
  MensajeRespondido,
  MotivoDeEntrada,
  Resuelto,
  TextoReportado,
} from "@coddvisor/empleo/contratos";
import { CLAVE_DEL_MOTIVO_DE_ENTRADA } from "@coddvisor/empleo/contratos/valores";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/negocio";
import {
  Anuncio,
  AvisoDeError,
  AvisoFijo,
  Boton,
  BotonEnlace,
  CampoDeTexto,
  Confirmacion,
  ConIcono,
  Encabezado,
  Formulario,
  IconoEnviar,
  IconoEscudo,
  IconoMaletin,
  LineaDeTiempo,
  ListaDeDatos,
  Parrafo,
  Pastilla,
  Pila,
  Selector,
  Tabla,
  Tarjeta,
  Vacio,
} from "@coddvisor/ui-web";
import { getRouteApi, redirect, useRouter } from "@tanstack/react-router";
import { type FormEvent, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { catalogos, nombre } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import { enOrden } from "../cola-en-orden.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import {
  type Estado,
  estadoDelEquipo,
  type PasoDeLaApp,
  pasoDeLaApp,
  type SituacionDeLaApp,
} from "../estado-del-equipo.ts";
import { dia, momento, numero } from "../formato.ts";
import { resumenDeOpcion } from "../opciones.ts";
import { recuperarElFoco } from "../pagina-abierta.ts";
import { ClaveParaLaApp } from "../piezas/clave-para-la-app.tsx";
import { PrepararDeNuevo } from "../piezas/preparar-de-nuevo.tsx";

const equipo = getRouteApi("/equipo");
const casoDelEquipo = getRouteApi("/equipo/$id");
const fichaDelEquipo = getRouteApi("/equipo/ficha/$id");
const mensajeDelEquipo = getRouteApi("/equipo/mensaje/$id");

/**
 * Lo que falta para abrir un mensaje que está en la cola: el código de la app. La cola se abre con una entrada
 * reciente con Google, y un mensaje no, porque dice quién lo escribió (RF-TAL-06, R50). Si esa entrada también
 * venció, el código abre las dos. Nulo si no es eso: ya no está en la cola, no es del equipo, o el rol no ve los
 * mensajes y el código no se los abriría. Si algo no respondió, lo dice: no se sabe qué falta.
 */
async function loQueFaltaParaElMensaje(id: string): Promise<PasoDeLaApp | null> {
  const [cola, app, cuenta] = await Promise.all([
    pedir<Cola>("/api/equipo/talento/revisiones"),
    pedir<{ situacion: SituacionDeLaApp }>("/api/equipo/segundo-paso"),
    pedir<CuentaActual>("/api/cuenta", { sinCache: true }),
  ]);
  for (const r of [cola, app, cuenta])
    if (!r.ok && ![401, 403, 404].includes(r.estado)) throw new Error(r.clave);
  const puedeEstar = cola.ok
    ? cola.datos.mensajes?.some((m) => m.id === id) === true
    : cola.estado === 404;
  if (!puedeEstar || !app.ok) return null;
  if (cuenta.ok && cuenta.datos.partesDelEquipo?.includes("mensajes") === false) return null;
  // Entró con un código: su app no se lo abre. La página del equipo le dice que entre con Google.
  if (cuenta.ok && cuenta.datos.entroCon === "codigo") return null;
  return pasoDeLaApp(app.datos.situacion, false);
}

/** Lo que pinta la página de un mensaje: el mensaje, o lo que falta para abrirlo. */
export async function leerElMensaje(
  id: string,
): Promise<{ mensaje: MensajeACoddvisor; cat: Catalogos } | { falta: PasoDeLaApp }> {
  const [r, cat] = await Promise.all([
    pedir<MensajeACoddvisor>(`/api/equipo/talento/mensajes/${id}`),
    catalogos(),
  ]);
  if (!r.ok) {
    if (r.estado !== 404) throw new Error(r.clave);
    // Sin el segundo paso vigente se pide aquí mismo; uno que ya no está, o nadie del equipo, va a la cola.
    const falta = await loQueFaltaParaElMensaje(id);
    if (!falta) throw redirect({ to: "/equipo" });
    return { falta };
  }
  return { mensaje: r.datos, cat };
}

/** El motivo de entrada, si la pantalla lo conoce; uno nuevo no se confunde con otro. */
const conocido = (m: string): MotivoDeEntrada | null =>
  Object.hasOwn(CLAVE_DEL_MOTIVO_DE_ENTRADA, m) ? (m as MotivoDeEntrada) : null;

/** Por qué entró el caso: el texto de su motivo, desde el contrato; uno que no conoce, «Otro motivo». */
const motivoDeEntrada = (m: string) => {
  const c = conocido(m);
  return texto(c ? CLAVE_DEL_MOTIVO_DE_ENTRADA[c] : "talento.equipo.motivo_de_entrada.otro");
};

/** Por qué entró, como estado con su ícono (EX-18): un reporte y las cancelaciones piden más cuidado. */
function PorQueEntro({ motivo }: { readonly motivo: string }) {
  const c = conocido(motivo);
  return (
    <Pastilla tono={c === "reporte" || c === "cancelaciones" ? "aviso" : "espera"} forma="texto">
      {motivoDeEntrada(motivo)}
    </Pastilla>
  );
}

// Lo que dice un caso ya resuelto, según la palabra con que terminó, que ya
// dice de qué tipo de caso es (R10, decisión 12).
const RESUELTO: Readonly<Record<Exclude<Caso["situacion"], "pendiente">, string>> = {
  aprobada: "talento.equipo.resuelto_aprobada",
  rechazada: "talento.equipo.resuelto_rechazada",
  cerrada_por_el_negocio: "talento.equipo.resuelto_retirada",
  desestimada: "talento.equipo.reporte_desestimado",
  retirada_por_el_equipo: "talento.equipo.reporte_retirado",
  revisada: "talento.equipo.resuelto_revisada",
};

// El tono con que se dice: lo que quedó a la vista o revisado, o lo que no.
const A_LA_VISTA: ReadonlySet<Caso["situacion"]> = new Set(["aprobada", "desestimada", "revisada"]);
const tonoDe = (s: Caso["situacion"]) => (A_LA_VISTA.has(s) ? "correcto" : "aviso");

// Lo que se dice al resolver, según cómo terminó el caso. Desestimar un aviso
// que ya no está a la vista lo dice de otra manera.
const RESULTADO: Readonly<Record<Resuelto["situacion"], string>> = {
  aprobada: "talento.equipo.resuelto_aprobado",
  rechazada: "talento.equipo.resuelto_rechazado",
  desestimada: "talento.equipo.resuelto_desestimado",
  retirada_por_el_equipo: "talento.equipo.resuelto_retirado",
  revisada: "talento.equipo.resuelto_revisado",
};

function SegundoPaso({
  boton,
  direccion,
  pendiente,
  ocupado,
  alOcupar,
  alPreparar,
  alTerminar,
  refDelTitulo,
}: {
  /** Lo que abre el código: la revisión o el mensaje. */
  boton: string;
  direccion: string | null;
  pendiente: boolean;
  ocupado: boolean;
  alOcupar: (ocupado: boolean) => void;
  alPreparar: () => void;
  alTerminar: () => Promise<void>;
  refDelTitulo: RefObject<HTMLHeadingElement | null>;
}) {
  const [error, setError] = useState<string | null>(null);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const codigo = String(new FormData(e.currentTarget).get("codigo") ?? "").replace(/\s/g, "");
    alOcupar(true);
    // Sigue ocupado hasta que se ve la revisión: mientras tanto no se prepara otra app.
    try {
      const r = await pedir("/api/equipo/segundo-paso", { metodo: "POST", cuerpo: { codigo } });
      if (r.ok) return await alTerminar();
      setError(r.estado === 400 ? texto("talento.equipo.codigo_no_vale") : texto(r.clave));
    } finally {
      alOcupar(false);
    }
  }
  return (
    <Tarjeta titulo={texto("talento.equipo.segundo_paso_titulo")} refDelTitulo={refDelTitulo}>
      {direccion ? (
        <ClaveParaLaApp direccion={direccion} />
      ) : (
        <Parrafo>{texto("talento.equipo.segundo_paso_texto")}</Parrafo>
      )}
      {pendiente && (!direccion || error) ? (
        // La clave se muestra una sola vez: si recargó sin guardarla, sin esto no tenía salida. Con
        // la clave a la vista sale si un código falla: pudo preparar otra en otra pestaña.
        <PrepararDeNuevo cargando={ocupado} alPreparar={alPreparar} />
      ) : null}
      <Formulario onSubmit={enviar}>
        <CampoDeTexto
          name="codigo"
          etiqueta={texto("talento.equipo.codigo")}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          error={error ?? undefined}
        />
        <Boton type="submit" intent="principal" ancho="completo" cargando={ocupado}>
          {boton}
        </Boton>
      </Formulario>
    </Tarjeta>
  );
}

export function Equipo() {
  return <ElPanel inicial={equipo.useLoaderData()} />;
}

/** La página de un mensaje: el mensaje o, si falta, el código para abrirlo. */
export function MensajeDelEquipo() {
  const datos = mensajeDelEquipo.useLoaderData();
  const { id } = mensajeDelEquipo.useParams();
  if ("falta" in datos) return <ElPanel key={id} inicial={datos.falta} paraUnMensaje />;
  return <UnMensaje key={datos.mensaje.id} {...datos} />;
}

/**
 * El panel: el segundo paso o la cola, según quién mira. Para un mensaje (RF-TAL-47) es solo el segundo paso: al
 * darlo, su ruta se vuelve a leer y muestra el mensaje.
 */
function ElPanel({
  inicial,
  paraUnMensaje = false,
}: {
  readonly inicial: Estado;
  readonly paraUnMensaje?: boolean;
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>(inicial);
  const [error, setError] = useState<string | null>(null);
  // Uno solo para preparar la app y para dar el código: a la vez, un código de la clave anterior
  // podría confirmar la nueva.
  const [ocupado, setOcupado] = useState(false);
  // Al preparar, el botón que se tocó desaparece: sin esto, quien usa teclado volvería al principio.
  const [preparadas, setPreparadas] = useState(0);
  const tituloDelPaso = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (preparadas > 0) tituloDelPaso.current?.focus();
  }, [preparadas]);

  const deCifras = "deCifras" in estado && estado.deCifras;

  async function anotar() {
    setOcupado(true);
    setError(null);
    const r = await pedir<{ direccion: string }>("/api/equipo/segundo-paso/app", {
      metodo: "POST",
    });
    setOcupado(false);
    if (!r.ok) setError(texto(r.clave));
    // Con 409 la confirmó en otra pestaña: ya no se cambia, falta solo el código.
    if (!r.ok && r.estado !== 409) return;
    setEstado({
      paso: "codigo",
      direccion: r.ok ? r.datos.direccion : null,
      pendiente: r.ok,
      deCifras,
    });
    setPreparadas((n) => n + 1);
  }

  return (
    <>
      {paraUnMensaje ? (
        <Encabezado
          titulo={texto("talento.equipo.mensaje.nombre")}
          bajada={texto("talento.equipo.mensaje.pide_codigo")}
          volver={{ texto: texto("talento.equipo.volver"), href: "/equipo" }}
        />
      ) : (
        <Encabezado
          titulo={texto(deCifras ? "talento.cifras.titulo" : "talento.equipo.titulo")}
          bajada={estado.paso === "cola" ? texto("talento.equipo.bajada") : undefined}
        />
      )}
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {estado.paso === "fuera" ? (
        <Vacio icono={<IconoEscudo />} titulo={texto("talento.equipo.no_es_del_equipo")} />
      ) : null}
      {estado.paso === "con_google" ? (
        <Vacio
          icono={<IconoEscudo />}
          titulo={texto("talento.equipo.entre_con_google")}
          detalle={texto("talento.equipo.entre_con_google_texto")}
        />
      ) : null}
      {estado.paso === "sin_la_cola" ? (
        <Vacio icono={<IconoEscudo />} titulo={texto("talento.equipo.sin_la_cola")} />
      ) : null}
      {estado.paso === "anotar" ? (
        <Tarjeta titulo={texto("talento.equipo.anotar_titulo")}>
          <Boton intent="principal" ancho="completo" cargando={ocupado} onClick={anotar}>
            {texto("talento.equipo.anotar")}
          </Boton>
        </Tarjeta>
      ) : null}
      {estado.paso === "codigo" ? (
        <SegundoPaso
          // Con otra clave empieza de cero: el código y el error eran de la anterior.
          key={estado.direccion ?? ""}
          boton={texto(
            paraUnMensaje ? "talento.equipo.mensaje.abrir" : "talento.equipo.dar_codigo",
          )}
          direccion={estado.direccion}
          pendiente={estado.pendiente}
          ocupado={ocupado}
          alOcupar={setOcupado}
          alPreparar={anotar}
          refDelTitulo={tituloDelPaso}
          alTerminar={async () => {
            setError(null);
            // Para un mensaje no se lee el panel: su ruta se vuelve a leer y muestra lo que el código abrió.
            if (!paraUnMensaje) {
              const nuevo = await estadoDelEquipo();
              if (nuevo.paso === "a_las_cifras")
                return void (await router.navigate({ to: "/equipo/cifras" }));
              setEstado(nuevo);
            }
            // Hasta que se ve lo que abrió: si no, un segundo toque repetiría un código que ya valió.
            await router.invalidate({ sync: true });
            recuperarElFoco();
          }}
        />
      ) : null}
      {estado.paso === "cola" ? <LaCola cola={estado.cola} cat={estado.cat} /> : null}
    </>
  );
}

/** De qué es un mensaje. Un asunto que ya no se ofrece no está en el catálogo: se dice «Mensaje», nunca su código. */
const nombreDelAsunto = (cat: Catalogos, codigo: string) =>
  cat.escribanos?.asuntos.some((a) => a.codigo === codigo)
    ? nombre(cat.escribanos.asuntos, codigo)
    : texto("talento.equipo.mensaje.nombre");

const CAMBIO = {
  nombre: "talento.equipo.ficha.cambia_nombre",
  frase: "talento.equipo.ficha.cambia_frase",
  los_dos: "talento.equipo.ficha.titulo",
} as const;
const queCambia = (c: { cambiaNombre: boolean; cambiaFrase: boolean }) =>
  c.cambiaNombre && c.cambiaFrase ? "los_dos" : c.cambiaNombre ? "nombre" : "frase";

/** Lo que espera: cada fila lleva a su caso o a su mensaje. */
function LaCola({ cola, cat }: { readonly cola: Cola; readonly cat: Catalogos }) {
  const filas = enOrden(cola);
  if (filas.length === 0)
    return <Vacio icono={<IconoMaletin />} titulo={texto("talento.equipo.cola_vacia")} />;
  return (
    <Tabla
      nombre={texto("talento.equipo.titulo")}
      columnas={[
        { clave: "aviso", titulo: texto("talento.equipo.que_espera") },
        { clave: "porque", titulo: texto("talento.equipo.por_que_entro") },
        { clave: "distrito", titulo: texto("talento.publico.distrito"), secundaria: true },
        { clave: "cuando", titulo: texto("talento.equipo.cuando"), secundaria: true },
      ]}
      filas={filas.map((f) =>
        f.que === "mensaje"
          ? {
              id: f.mensaje.id,
              celdas: {
                aviso: (
                  <EnlaceALaPagina to="/equipo/mensaje/$id" params={{ id: f.mensaje.id }}>
                    {nombreDelAsunto(cat, f.mensaje.asunto)}
                  </EnlaceALaPagina>
                ),
                porque: (
                  <Pastilla tono="espera" forma="texto">
                    {texto("talento.equipo.mensaje.nombre")}
                  </Pastilla>
                ),
                distrito: null,
                cuando: dia(f.cuando),
              },
            }
          : f.que === "ficha"
            ? {
                id: f.cambio.id,
                celdas: {
                  aviso: (
                    <EnlaceALaPagina to="/equipo/ficha/$id" params={{ id: f.cambio.id }}>
                      {texto(CAMBIO[queCambia(f.cambio)])}
                    </EnlaceALaPagina>
                  ),
                  porque: (
                    <Pastilla tono="espera" forma="texto">
                      {texto("talento.equipo.ficha.por_que")}
                    </Pastilla>
                  ),
                  distrito: null,
                  cuando: dia(f.cuando),
                },
              }
            : {
                id: f.caso.id,
                // De un caso de reportes, cuántos son y el motivo más grave, a la vista sin abrirlo.
                nota: f.caso.reportes ? (
                  <ListaDeDatos
                    datos={[
                      {
                        etiqueta: texto("talento.equipo.reportes_cuantos"),
                        valor: numero(f.caso.reportes),
                      },
                      {
                        etiqueta: texto("talento.equipo.reportes_mas_grave"),
                        valor: nombre(cat.motivosDeReporte, f.caso.motivoMasGrave ?? null),
                      },
                    ]}
                  />
                ) : null,
                celdas: {
                  aviso: (
                    <EnlaceALaPagina to="/equipo/$id" params={{ id: f.caso.id }}>
                      {f.caso.puesto}
                    </EnlaceALaPagina>
                  ),
                  porque: <PorQueEntro motivo={f.caso.motivoDeEntrada} />,
                  distrito: f.caso.distrito ?? "",
                  cuando: dia(f.cuando),
                },
              },
      )}
    />
  );
}

/**
 * Un mensaje a Coddvisor (RF-TAL-47): lo que escribió, quién y a dónde responderle. La respuesta va por correo,
 * fuera de Talento; después se marca, que pregunta antes porque no se deshace (EX-11).
 */
function UnMensaje({
  mensaje: m,
  cat,
}: {
  readonly mensaje: MensajeACoddvisor;
  readonly cat: Catalogos;
}) {
  const router = useRouter();
  const [respondido, setRespondido] = useState(m.situacion === "respondido");
  const [loRespondioOtra, setLoRespondioOtra] = useState(false);
  const [preguntando, setPreguntando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function marcar() {
    setOcupado(true);
    setError(null);
    const r = await pedir<MensajeRespondido>(`/api/equipo/talento/mensajes/${m.id}/respondido`, {
      metodo: "POST",
    });
    setOcupado(false);
    // Sin el segundo paso vigente, esta misma página vuelve a pedir el código.
    if (!r.ok && r.clave === "talento.errores.panel_no_encontrado")
      return router.invalidate({ sync: true }).then(recuperarElFoco);
    const otra = !r.ok && r.clave === "talento.errores.mensaje_ya_respondido";
    if (!r.ok && !otra) return setError(texto(r.clave));
    setPreguntando(false);
    // Si otra persona se adelantó, tampoco queda nada por hacer: no se le responde dos veces.
    setLoRespondioOtra(otra);
    // Sin volver a leerlo: cada lectura queda anotada, y esto ya se sabe.
    setRespondido(true);
  }

  return (
    <>
      <Encabezado
        titulo={nombreDelAsunto(cat, m.asunto)}
        volver={{ texto: texto("talento.equipo.volver"), href: "/equipo" }}
      />
      <Tarjeta>
        <ListaDeDatos
          datos={[
            { etiqueta: texto("talento.equipo.mensaje.lo_que_escribio"), valor: m.texto },
            { etiqueta: texto("talento.equipo.cuando"), valor: momento(m.enviadoEn) },
          ]}
        />
      </Tarjeta>
      <Tarjeta titulo={texto("talento.equipo.mensaje.quien")}>
        <ListaDeDatos
          datos={[
            ...(m.nombre
              ? [{ etiqueta: texto("talento.equipo.mensaje.persona"), valor: m.nombre }]
              : []),
            ...(m.correo
              ? [{ etiqueta: texto("talento.equipo.mensaje.correo"), valor: m.correo }]
              : []),
            ...m.negocios.map((n) => ({
              etiqueta: texto("talento.equipo.mensaje.negocio"),
              valor: n,
            })),
          ]}
        />
        {respondido ? null : (
          <AvisoFijo>
            {texto(
              m.correo ? "talento.equipo.mensaje.desde_cual" : "talento.equipo.mensaje.sin_correo",
            )}
          </AvisoFijo>
        )}
      </Tarjeta>
      <Anuncio conFoco={respondido && m.situacion === "pendiente"}>
        {respondido ? (
          <AvisoFijo tono={loRespondioOtra ? "aviso" : "correcto"}>
            {texto(
              loRespondioOtra
                ? "talento.errores.mensaje_ya_respondido"
                : "talento.equipo.mensaje.listo",
            )}
          </AvisoFijo>
        ) : null}
      </Anuncio>
      {respondido ? null : (
        <>
          {m.correo ? (
            <BotonEnlace
              intent="principal"
              ancho="completo"
              icono={<IconoEnviar />}
              href={`mailto:${encodeURIComponent(m.correo)}?subject=${encodeURIComponent(texto("talento.equipo.mensaje.asunto_del_correo"))}`}
            >
              {texto("talento.equipo.mensaje.responder")}
            </BotonEnlace>
          ) : null}
          <Boton intent="secundario" ancho="completo" onClick={() => setPreguntando(true)}>
            {texto("talento.equipo.mensaje.marcar")}
          </Boton>
        </>
      )}
      <Confirmacion
        abierta={preguntando}
        titulo={texto("talento.equipo.mensaje.confirmar_titulo")}
        confirmar={texto("talento.equipo.mensaje.confirmar")}
        volver={texto("talento.equipo.mensaje.volver")}
        alConfirmar={marcar}
        alVolver={() => {
          setPreguntando(false);
          setError(null);
        }}
        cargando={ocupado}
        error={error ?? undefined}
      >
        <Parrafo>{texto("talento.equipo.mensaje.confirmar_texto")}</Parrafo>
      </Confirmacion>
    </>
  );
}

/**
 * No aprobar, con su motivo de una lista cerrada: ninguno viene puesto, y quien lo lee es el negocio, tal cual.
 */
function ConSuMotivo({
  etiqueta,
  motivos,
  boton,
  ocupado,
  alElegir,
}: {
  readonly etiqueta: string;
  readonly motivos: Catalogos["motivosDelEquipo"];
  readonly boton: string;
  readonly ocupado: boolean;
  readonly alElegir: (motivo: string) => void;
}) {
  const [falta, setFalta] = useState(false);
  return (
    <Formulario
      onSubmit={(e) => {
        e.preventDefault();
        const motivo = String(new FormData(e.currentTarget).get("motivo") ?? "");
        setFalta(motivo === "");
        if (motivo !== "") alElegir(motivo);
      }}
    >
      <Selector
        name="motivo"
        etiqueta={etiqueta}
        opciones={[
          { valor: "", texto: texto("talento.equipo.motivo_sin_elegir") },
          ...motivos.map((m) => ({ valor: m.codigo, texto: texto(m.clave) })),
        ]}
        error={falta ? texto("talento.equipo.elija_motivo") : undefined}
        onChange={() => setFalta(false)}
      />
      <Boton type="submit" intent="secundario" ancho="completo" cargando={ocupado}>
        {boton}
      </Boton>
    </Formulario>
  );
}

/** Lo que cambió el negocio después de leído: el servidor no resolvió nada y la página se vuelve a leer. */
const LO_LEIDO_CAMBIO = "talento.errores.lo_leido_cambio";

/** El cambio de nombre o de frase de un negocio (RF-TAL-54): lo de antes y lo nuevo, con su RUC al lado. */
export function UnCambioDeFicha() {
  const { cambio: c, cat } = fichaDelEquipo.useLoaderData();
  const router = useRouter();
  const [resultado, setResultado] = useState<CambioDeFichaResuelto["situacion"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function resolver(
    que: { decision: "aprobar" } | { decision: "no_aprobar"; motivo: string },
  ) {
    setOcupado(true);
    setError(null);
    const r = await pedir<CambioDeFichaResuelto>(
      `/api/equipo/talento/cambios-de-ficha/${c.id}/resolver`,
      { metodo: "POST", cuerpo: { ...que, version: c.version } },
    );
    if (!r.ok && r.estado === 404) return void (await router.navigate({ to: "/equipo" }));
    // Se queda ocupado hasta que está a la vista lo que se va a decidir.
    if (!r.ok && r.clave === LO_LEIDO_CAMBIO) await router.invalidate({ sync: true });
    setOcupado(false);
    if (!r.ok) return setError(texto(r.clave));
    // Sin volver a leerlo: ya no espera, y cada lectura queda anotada.
    setResultado(r.datos.situacion);
  }

  const lado = (clave: string, hoy: string | null, nuevo: string | null) =>
    nuevo === null ? null : (
      <Tarjeta titulo={texto(clave)}>
        <ListaDeDatos
          datos={[
            {
              etiqueta: texto("talento.equipo.ficha.hoy"),
              valor: hoy ?? texto("talento.equipo.ficha.sin_frase"),
            },
            { etiqueta: texto("talento.equipo.ficha.nuevo"), valor: nuevo },
          ]}
        />
      </Tarjeta>
    );
  return (
    <>
      <Encabezado
        titulo={texto(
          CAMBIO[
            queCambia({ cambiaNombre: c.nombreNuevo !== null, cambiaFrase: c.fraseNueva !== null })
          ],
        )}
        bajada={texto("talento.equipo.ficha.mientras")}
        volver={{ texto: texto("talento.equipo.volver"), href: "/equipo" }}
      />
      {lado("talento.equipo.ficha.nombre", c.nombre, c.nombreNuevo)}
      {lado("talento.equipo.ficha.frase", c.frase, c.fraseNueva)}
      {c.empresa ? <EmpresaDelCaso empresa={c.empresa} pendiente={false} /> : null}
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      <Anuncio conFoco={resultado !== null}>
        {resultado ? (
          <AvisoFijo tono={resultado === "aprobado" ? "correcto" : "aviso"}>
            {texto(
              resultado === "aprobado"
                ? "talento.equipo.ficha.aprobado"
                : "talento.equipo.ficha.no_aprobado",
            )}
          </AvisoFijo>
        ) : null}
      </Anuncio>
      {resultado ? null : (
        <>
          <Boton
            intent="principal"
            ancho="completo"
            cargando={ocupado}
            onClick={() => void resolver({ decision: "aprobar" })}
          >
            {texto("talento.equipo.ficha.aprobar")}
          </Boton>
          <ConSuMotivo
            etiqueta={texto("talento.equipo.ficha.motivo")}
            motivos={cat.motivosDeLaFicha ?? []}
            boton={texto("talento.equipo.ficha.no_aprobar")}
            ocupado={ocupado}
            alElegir={(motivo) => void resolver({ decision: "no_aprobar", motivo })}
          />
        </>
      )}
    </>
  );
}

/**
 * La empresa de un primer aviso: el nombre que escribió junto a su RUC y su
 * razón social, para compararlos (RF-TAL-06). Nada decide solo: decide quien lee.
 */
function EmpresaDelCaso({
  nombre,
  empresa,
  pendiente,
}: {
  /** El que escribió, para compararlo. Sin él si la página ya lo muestra arriba. */
  readonly nombre?: string;
  /** Lo que falta hacer se dice solo mientras el caso espera. */
  readonly pendiente: boolean;
  readonly empresa: NonNullable<Caso["empresa"]>;
}) {
  const mirada = empresa.miradaEn !== null;
  return (
    <Tarjeta titulo={texto("talento.equipo.empresa.titulo")}>
      <ListaDeDatos
        datos={[
          ...(nombre === undefined
            ? []
            : [{ etiqueta: texto("talento.equipo.empresa.nombre"), valor: nombre }]),
          {
            etiqueta: texto("talento.equipo.empresa.ruc"),
            valor: empresa.identificadorTributario,
          },
          {
            etiqueta: texto("talento.equipo.empresa.razon_social"),
            valor: empresa.razonSocial ?? (
              <Pastilla tono={mirada ? "aviso" : "espera"} forma="texto">
                {texto(
                  mirada ? "talento.equipo.empresa.sin_leer" : "talento.equipo.empresa.sin_mirar",
                )}
              </Pastilla>
            ),
          },
        ]}
      />
      {pendiente ? (
        <AvisoFijo>
          {texto(
            !mirada
              ? "talento.equipo.empresa.espere"
              : empresa.razonSocial
                ? "talento.equipo.empresa.comparar"
                : "talento.equipo.empresa.busque",
          )}
        </AvisoFijo>
      ) : null}
    </Tarjeta>
  );
}

/**
 * La dirección del local de un primer aviso, para revisarla: el equipo la marca
 * como revisada o le quita la marca. Repetir lo mismo no cambia nada.
 */
function DireccionDelLocal({
  direccion,
}: {
  readonly direccion: NonNullable<Caso["direccionDelLocal"]>;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function marcar(verificada: boolean) {
    setOcupado(true);
    setError(null);
    // Se marca la dirección que se ve en pantalla: si cambió desde que se leyó
    // el caso, el servidor no la marca y el caso se vuelve a leer.
    const r = await pedir<DireccionMarcada>(
      `/api/equipo/talento/negocios/${direccion.negocio}/locales/${direccion.local}/direccion`,
      { metodo: "POST", cuerpo: { verificada, huella: direccion.huella } },
    );
    setOcupado(false);
    if (!r.ok) {
      setError(texto(r.clave));
      if (r.clave === "talento.errores.direccion_cambio") await router.invalidate();
      return;
    }
    await router.invalidate();
  }

  return (
    <Tarjeta titulo={texto("talento.equipo.direccion.titulo")}>
      <ListaDeDatos
        datos={[
          { etiqueta: texto("talento.equipo.direccion.local"), valor: direccion.nombre },
          { etiqueta: texto("talento.equipo.direccion.direccion"), valor: direccion.direccion },
          {
            etiqueta: texto("talento.equipo.direccion.situacion"),
            valor: (
              <Pastilla tono={direccion.verificadaEn ? "correcto" : "espera"} forma="texto">
                {direccion.verificadaEn
                  ? texto("talento.equipo.direccion.revisada_el", {
                      fecha: momento(direccion.verificadaEn),
                    })
                  : texto("talento.equipo.direccion.sin_revisar")}
              </Pastilla>
            ),
          },
        ]}
      />
      <AvisoFijo>{texto("talento.equipo.direccion.texto")}</AvisoFijo>
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {direccion.verificada ? (
        <Boton intent="enlace" cargando={ocupado} onClick={() => void marcar(false)}>
          {texto("talento.equipo.direccion.quitar")}
        </Boton>
      ) : (
        <Boton
          intent="secundario"
          ancho="completo"
          cargando={ocupado}
          onClick={() => void marcar(true)}
        >
          {texto("talento.equipo.direccion.marcar")}
        </Boton>
      )}
    </Tarjeta>
  );
}

type AvisoQueSeLee = Pick<Caso, "puesto" | "oficio" | "tareas" | "pideExperiencia" | "opciones">;

/** Lo que se lee de un aviso: el de hoy y el que se reportó dicen lo mismo, en el mismo orden. */
const datosDelAviso = (a: AvisoQueSeLee, cat: Catalogos) => [
  { etiqueta: texto("talento.publico.oficio"), valor: nombre(cat.oficios, a.oficio) },
  { etiqueta: texto("talento.publico.tareas"), valor: a.tareas },
  {
    etiqueta: texto("talento.publico.experiencia"),
    valor: texto(
      a.pideExperiencia ? "talento.editor.experiencia_si" : "talento.editor.experiencia_no",
    ),
  },
  ...a.opciones.map((o) => ({
    etiqueta: texto("talento.editor.opcion", { numero: String(o.orden) }),
    valor: resumenDeOpcion(o),
  })),
];

/** Un texto del aviso, con el puesto por título: el negocio también lo pudo cambiar. Lo que borró sale con su raya. */
function TextoDelAviso({
  aviso,
  cat,
  children,
}: {
  readonly aviso: AvisoQueSeLee;
  readonly cat: Catalogos;
  readonly children?: ReactNode;
}) {
  return (
    <ConIcono icono={<IconoMaletin />} titulo={aviso.puesto}>
      {children}
      <ListaDeDatos datos={datosDelAviso(aviso, cat)} />
    </ConIcono>
  );
}

const PAPELES = [
  ["publicada", "talento.equipo.lo_reportado"],
  ["aceptada", "talento.equipo.lo_aceptado"],
] as const;

/**
 * Lo que se reportó (RF-TAL-17): los textos que estaban a la vista y, aparte, el que aceptó quien postuló, si es
 * otro. Cada uno dice si así está hoy o si el negocio ya lo cambió. El de hoy va al final, solo si no es
 * ninguno de ellos. Nada dice quién reportó.
 */
function LoQueSeReporto({
  textos,
  caso,
  cat,
}: {
  readonly textos: readonly TextoReportado[];
  readonly caso: Caso;
  readonly cat: Catalogos;
}) {
  return (
    <>
      {PAPELES.map(([papel, titulo]) => {
        const suyos = textos.filter((t) => t.papel === papel);
        return suyos.length === 0 ? null : (
          <Tarjeta key={papel} titulo={texto(titulo)}>
            <Pila espacio="grande">
              {suyos.map((t, i) => (
                <TextoDelAviso key={i} aviso={t} cat={cat}>
                  <Pastilla tono={t.igualAlDeHoy ? "espera" : "aviso"} forma="texto">
                    {texto(
                      t.igualAlDeHoy ? "talento.equipo.asi_esta_hoy" : "talento.equipo.ya_cambio",
                    )}
                  </Pastilla>
                </TextoDelAviso>
              ))}
            </Pila>
          </Tarjeta>
        );
      })}
      {textos.some((t) => t.igualAlDeHoy) ? null : (
        <Tarjeta titulo={texto("talento.equipo.asi_esta_hoy")}>
          <TextoDelAviso aviso={caso} cat={cat} />
        </Tarjeta>
      )}
    </>
  );
}

export function CasoDelEquipo() {
  const { caso, cat } = casoDelEquipo.useLoaderData();
  const router = useRouter();
  const [resultado, setResultado] = useState<Resuelto["situacion"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const tipo = conocido(caso.motivoDeEntrada);
  // Sin la razón social mirada, el servidor no aprueba: el botón no se ofrece y la tarjeta dice por qué.
  const esperaRazonSocial = caso.empresa?.miradaEn === null;
  // Un reporte se decide también con el aviso cerrado: solo a la vista se promete que ahí sigue (RF-TAL-17).
  const aLaVista = caso.avisoHoy === "a_la_vista";
  const textos = caso.textos ?? [];

  async function resolver(
    cuerpo: { decision: "aprobar" } | { decision: "rechazar"; motivo: string },
  ) {
    setOcupado(true);
    const r = await pedir<Resuelto>(`/api/equipo/talento/revisiones/${caso.id}/resolver`, {
      metodo: "POST",
      // Con la huella del nombre y la frase que se leyeron aquí: si el negocio los cambió, no se aprueba.
      cuerpo:
        cuerpo.decision === "aprobar" && caso.huellaDeLaFicha
          ? { ...cuerpo, huellaDeLaFicha: caso.huellaDeLaFicha }
          : cuerpo,
    });
    // Primero se lee otra vez el caso. Al decidir, porque el negocio pudo cerrar el aviso mientras tanto, y el resultado
    // dice cómo queda. Y si cambió su nombre o su frase, para que se lea lo nuevo antes de aprobar.
    if (r.ok || r.clave === LO_LEIDO_CAMBIO) await router.invalidate({ sync: true });
    setOcupado(false);
    // Sin el segundo paso vigente, el caso responde que no existe (R13,
    // decisión 6): el panel vuelve a preguntar por el código.
    if (!r.ok && r.estado === 404) return router.navigate({ to: "/equipo" });
    if (!r.ok) return setError(texto(r.clave));
    setResultado(r.datos.situacion);
  }

  return (
    <>
      <Encabezado
        titulo={caso.puesto}
        volver={{ texto: texto("talento.equipo.volver"), href: "/equipo" }}
      />
      <Tarjeta>
        <ListaDeDatos
          datos={[
            {
              etiqueta: texto("talento.equipo.por_que_entro"),
              valor: <PorQueEntro motivo={caso.motivoDeEntrada} />,
            },
            // La cola lo esconde en el teléfono: aquí se ve siempre.
            { etiqueta: texto("talento.equipo.cuando"), valor: dia(caso.entroEn) },
            // El de una empresa va abajo, junto a su razón social.
            ...(caso.empresa
              ? []
              : [{ etiqueta: texto("talento.publico.negocio"), valor: caso.negocio }]),
            // Sin distrito, se borró la dirección del local (RF-TAL-16).
            ...(caso.distrito
              ? [{ etiqueta: texto("talento.publico.distrito"), valor: caso.distrito }]
              : []),
            // De un reporte, los textos van en sus tarjetas: primero el que se reportó.
            ...(textos.length > 0 ? [] : datosDelAviso(caso, cat)),
            // La frase es del negocio, no de una versión del aviso: va siempre aquí.
            ...(caso.frase
              ? [{ etiqueta: texto("talento.equipo.ficha.su_frase"), valor: caso.frase }]
              : []),
          ].filter((d) => d.valor !== "")}
        />
        {caso.avisoHoy && !aLaVista && caso.situacion === "pendiente" && !resultado ? (
          <AvisoFijo>
            {texto(
              caso.avisoHoy === "cerrado"
                ? "talento.equipo.aviso_cerrado"
                : "talento.equipo.aviso_fuera_de_la_vista",
            )}
          </AvisoFijo>
        ) : null}
      </Tarjeta>
      {textos.length > 0 ? <LoQueSeReporto textos={textos} caso={caso} cat={cat} /> : null}
      {caso.cancelaciones ? (
        <Tarjeta titulo={texto("talento.equipo.motivo_de_entrada.cancelaciones")}>
          <ListaDeDatos
            datos={[
              {
                etiqueta: texto("talento.equipo.cancelaciones_veces"),
                valor: numero(caso.cancelaciones.veces),
              },
            ]}
          />
          {caso.cancelaciones.fechas.length > 0 ? (
            <LineaDeTiempo
              nombre={texto("talento.equipo.cancelaciones_cuando")}
              pasos={caso.cancelaciones.fechas.map((f) => ({ titulo: momento(f) }))}
            />
          ) : null}
          <AvisoFijo>{texto("talento.equipo.cancelaciones_texto")}</AvisoFijo>
        </Tarjeta>
      ) : null}
      {caso.reportes ? (
        <Tarjeta titulo={texto("talento.equipo.motivo_de_entrada.reporte")}>
          <ListaDeDatos
            datos={[
              ...caso.reportes.motivos.map((m) => ({
                etiqueta: nombre(cat.motivosDeReporte, m.motivo),
                valor: numero(m.veces),
              })),
              ...(caso.reportes.deMas > 0
                ? [
                    {
                      etiqueta: texto("talento.equipo.reportes_de_mas"),
                      valor: numero(caso.reportes.deMas),
                    },
                  ]
                : []),
              ...(caso.reportes.primeroEn
                ? [
                    {
                      etiqueta: texto("talento.equipo.reportes_primero"),
                      valor: momento(caso.reportes.primeroEn),
                    },
                  ]
                : []),
              ...(caso.reportes.ultimoEn
                ? [
                    {
                      etiqueta: texto("talento.equipo.reportes_ultimo"),
                      valor: momento(caso.reportes.ultimoEn),
                    },
                  ]
                : []),
            ]}
          />
          <AvisoFijo>{texto("talento.equipo.reportes_texto")}</AvisoFijo>
        </Tarjeta>
      ) : null}
      {caso.empresa ? (
        <EmpresaDelCaso
          nombre={caso.negocio}
          empresa={caso.empresa}
          pendiente={caso.situacion === "pendiente" && !resultado}
        />
      ) : null}
      {/* Sin dirección, se borró: ya no hay nada que revisar (RF-TAL-16). */}
      {caso.direccionDelLocal?.direccion ? (
        <DireccionDelLocal direccion={caso.direccionDelLocal} />
      ) : null}
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      <Anuncio>
        {resultado ? (
          <AvisoFijo tono={tonoDe(resultado)}>
            {texto(
              resultado === "desestimada" && !aLaVista
                ? "talento.equipo.resuelto_desestimado_fuera"
                : RESULTADO[resultado],
            )}
          </AvisoFijo>
        ) : null}
      </Anuncio>
      {resultado ? null : caso.situacion === "pendiente" && tipo === "cancelaciones" ? (
        // Solo se marca como revisado: no hay aviso que publicar ni que devolver.
        <Boton
          intent="principal"
          ancho="completo"
          cargando={ocupado}
          onClick={() => resolver({ decision: "aprobar" })}
        >
          {texto("talento.equipo.marcar_revisado")}
        </Boton>
      ) : caso.situacion === "pendiente" && tipo === null ? (
        <AvisoFijo tono="aviso">{texto("talento.equipo.sin_acciones")}</AvisoFijo>
      ) : caso.situacion === "pendiente" ? (
        <>
          {esperaRazonSocial ? null : (
            <Boton
              intent="principal"
              ancho="completo"
              cargando={ocupado}
              onClick={() => resolver({ decision: "aprobar" })}
            >
              {texto(
                tipo !== "reporte"
                  ? "talento.equipo.aprobar"
                  : aLaVista
                    ? "talento.equipo.desestimar"
                    : "talento.equipo.solo_desestimar",
              )}
            </Boton>
          )}
          <ConSuMotivo
            etiqueta={texto(
              tipo === "reporte" ? "talento.equipo.motivo_para_retirar" : "talento.equipo.motivo",
            )}
            motivos={cat.motivosDelEquipo}
            boton={texto(tipo === "reporte" ? "talento.equipo.retirar" : "talento.equipo.rechazar")}
            ocupado={ocupado}
            alElegir={(motivo) => void resolver({ decision: "rechazar", motivo })}
          />
        </>
      ) : (
        <AvisoFijo tono={tonoDe(caso.situacion)}>{texto(RESUELTO[caso.situacion])}</AvisoFijo>
      )}
    </>
  );
}
