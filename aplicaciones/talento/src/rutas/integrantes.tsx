// Su equipo (RF-TAL-18, RF-NEG-04 y RF-NEG-05): las personas del negocio con
// su rol, su local y su situación, y las invitaciones que nadie aceptó. Una
// tabla y un panel lateral (EX-08): invitar a alguien, el detalle de una
// persona (cambiar su rol, suspender o devolverle el acceso, darla de baja) y
// sumar un local se hacen en el panel, sin salir de la tabla. La invitación es
// un enlace que se copia o se manda por WhatsApp. Ningún panel lleva ámbar, y en
// los que se llenan el botón que envía va al pie, a la vista (R12, T76).
//
// Invitar, cambiar un rol y devolver el acceso piden el segundo paso: si la
// sesión no lo dio, el panel lo pide primero. Suspender y dar de baja no lo
// piden (02, «Lo grave»). Solo se ofrece lo que el rol deja; quien decide es la
// base. Dar de baja pregunta antes: no se deshace (EX-11).
import type {
  Integrantes,
  InvitacionHecha,
  MiNegocio,
  MisPermisos,
} from "@coddvisor/identidad/contratos";
import { existe, texto } from "@coddvisor/textos";
import {
  Anuncio,
  AvisoDeError,
  AvisoFijo,
  Boton,
  CampoDeTexto,
  Confirmacion,
  ConIniciales,
  CopiarEnlace,
  Encabezado,
  Formulario,
  ListaDeFilas,
  PanelLateral,
  Parrafo,
  Pastilla,
  Selector,
  Tabla,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, redirect, useRouter } from "@tanstack/react-router";
import { type FormEvent, type ReactNode, useId, useMemo, useState } from "react";
import { operar, pedir } from "../cliente.ts";
import { useCuentaQueMira } from "../cuenta-que-mira.ts";
import { fecha, frase } from "../formato.ts";
import { misPermisos, puede, puedeEnTodo, sinNegocio, veSuEquipo } from "../negocio.ts";
import { zonas } from "../pais.ts";
import { ClaveParaLaApp } from "../piezas/clave-para-la-app.tsx";
import { raiz } from "./raiz.tsx";

type Integrante = Integrantes["integrantes"][number];
type RolDado = Integrante["roles"][number];
type Hecha = (typeof InvitacionHecha)["_output"];
type Locales = MiNegocio["locales"];

const LIMITE = 50;
const rutaDeLaLista = (cursor?: string) =>
  `/api/negocio/integrantes?limite=${LIMITE}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;

async function cargar() {
  const permisos = await misPermisos();
  if (!veSuEquipo(permisos)) throw new Error("identidad.errores.sin_permiso");
  const [lista, negocio] = await Promise.all([
    pedir<Integrantes>(rutaDeLaLista(), { sinCache: true }),
    pedir<MiNegocio>("/api/negocio"),
  ]);
  for (const r of [lista, negocio]) {
    if (r.ok) continue;
    if (r.estado === 401) throw redirect({ to: "/entrar" });
    if (r.estado === 404) return sinNegocio();
    throw new Error(r.clave);
  }
  if (!lista.ok || !negocio.ok) throw new Error("identidad.errores.algo_fallo");
  return { permisos, pagina: lista.datos, negocio: negocio.datos };
}

/** El nombre de un rol, desde el catálogo; uno que la pantalla no conoce, con su código. */
const nombreDelRol = (clave: string, codigo: string) => (existe(clave) ? texto(clave) : codigo);

/** Un rol con su local: «Encargado en Comas» o «Dueño en todo el negocio». */
function rolConLocal(r: Pick<RolDado, "clave" | "localId"> & { codigo: string }, locales: Locales) {
  const rol = nombreDelRol(r.clave, r.codigo);
  const local = r.localId ? locales.find((l) => l.id === r.localId) : null;
  return local
    ? texto("talento.integrantes.rol_en_local", { rol, local: local.nombre })
    : texto("talento.integrantes.rol_en_todo", { rol });
}

const rolesDe = (i: Integrante, locales: Locales) =>
  i.roles.length === 0
    ? [texto("talento.integrantes.sin_rol")]
    : i.roles.map((r) => rolConLocal(r, locales));

const SITUACION = {
  activa: { clave: "talento.integrantes.situacion.activa", tono: "correcto" },
  suspendida: { clave: "talento.integrantes.situacion.suspendida", tono: "aviso" },
  de_baja: { clave: "talento.integrantes.situacion.de_baja", tono: "cerrado" },
} as const;

function SituacionDe({ i }: { i: Integrante }) {
  const s = SITUACION[i.situacion];
  return <Pastilla tono={s.tono}>{texto(s.clave)}</Pastilla>;
}

type Panel = { tipo: "invitar" } | { tipo: "persona"; id: string } | { tipo: "local" } | null;

/**
 * El segundo paso de la cuenta (/api/cuenta/segundo-paso): preparar la app de
 * códigos si no la tiene, y escribir el código. Al terminar, la página vuelve
 * a leer los permisos y el panel sigue con lo que se iba a hacer.
 */
function SegundoPaso({ situacion }: { situacion: MisPermisos["segundoPaso"]["situacion"] }) {
  const router = useRouter();
  const [direccion, setDireccion] = useState<string | null>(null);
  const [preparada, setPreparada] = useState(situacion !== "sin_anotar");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function preparar() {
    setOcupado(true);
    setError(null);
    const r = await pedir<{ direccion: string }>("/api/cuenta/segundo-paso/app", {
      metodo: "POST",
    });
    setOcupado(false);
    // Ya la tenía preparada: falta solo el código.
    if (!r.ok && r.estado === 409) return setPreparada(true);
    if (!r.ok) return setError(texto(r.clave));
    setDireccion(r.datos.direccion);
    setPreparada(true);
  }

  async function dar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const codigo = String(new FormData(e.currentTarget).get("codigo") ?? "").replace(/\s/g, "");
    setOcupado(true);
    setError(null);
    // Sigue ocupado hasta que la página vuelve a leer los permisos: mientras
    // tanto, el mismo código no sale dos veces. Sin `sync`, el enrutador vuelve
    // a leer por detrás y la espera termina antes.
    try {
      const r = await pedir("/api/cuenta/segundo-paso", { metodo: "POST", cuerpo: { codigo } });
      if (r.ok) return void (await router.invalidate({ sync: true }));
      setError(texto(r.estado === 400 ? "talento.equipo.codigo_no_vale" : r.clave));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Tarjeta titulo={texto("talento.integrantes.segundo_paso_titulo")}>
      <Parrafo>{texto("talento.integrantes.segundo_paso_por_que")}</Parrafo>
      {preparada ? (
        <>
          {direccion ? (
            <ClaveParaLaApp direccion={direccion} />
          ) : (
            <Parrafo>{texto("talento.equipo.segundo_paso_texto")}</Parrafo>
          )}
          {situacion === "pendiente" && !direccion ? (
            // La preparó y no la confirmó: si perdió la clave, la prepara de nuevo.
            <>
              <Parrafo tono="suave">{texto("talento.integrantes.preparar_de_nuevo_texto")}</Parrafo>
              <Boton intent="enlace" cargando={ocupado} onClick={preparar}>
                {texto("talento.integrantes.preparar_de_nuevo")}
              </Boton>
            </>
          ) : null}
          <Formulario onSubmit={dar}>
            <CampoDeTexto
              name="codigo"
              etiqueta={texto("talento.equipo.codigo")}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              error={error ?? undefined}
            />
            <Boton type="submit" intent="secundario" ancho="completo" cargando={ocupado}>
              {texto("talento.integrantes.seguir")}
            </Boton>
          </Formulario>
        </>
      ) : (
        <>
          <Parrafo>{texto("talento.equipo.anotar_titulo")}</Parrafo>
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
          <Boton intent="secundario" ancho="completo" cargando={ocupado} onClick={preparar}>
            {texto("talento.equipo.anotar")}
          </Boton>
        </>
      )}
    </Tarjeta>
  );
}

/** El rol y, si es de un local, cuál: el local se pregunta solo para esos roles. */
function RolYLocal({
  permisos,
  locales,
  rolInicial,
  localInicial,
}: {
  permisos: MisPermisos;
  locales: Locales;
  rolInicial?: string;
  localInicial?: string | null;
}) {
  const [rol, setRol] = useState(rolInicial ?? permisos.rolesQueDa[0]?.codigo ?? "");
  const deUnLocal = permisos.rolesQueDa.find((r) => r.codigo === rol)?.alcance === "local";
  return (
    <>
      <Selector
        name="rol"
        etiqueta={texto("talento.integrantes.rol")}
        opciones={permisos.rolesQueDa.map((r) => ({
          valor: r.codigo,
          texto: nombreDelRol(r.clave, r.codigo),
        }))}
        value={rol}
        onChange={(e) => setRol(e.currentTarget.value)}
      />
      {deUnLocal ? (
        <Selector
          name="local"
          etiqueta={texto("talento.integrantes.local")}
          ayuda={texto("talento.integrantes.local_ayuda")}
          opciones={locales.map((l) => ({ valor: l.id, texto: l.nombre }))}
          defaultValue={localInicial ?? locales[0]?.id}
        />
      ) : null}
    </>
  );
}

/** Lo que piden el rol y el local del formulario, como los espera el servidor. */
function rolDelFormulario(datos: FormData, permisos: MisPermisos) {
  const rol = String(datos.get("rol") ?? "");
  const deUnLocal = permisos.rolesQueDa.find((r) => r.codigo === rol)?.alcance === "local";
  return { rol, localId: deUnLocal ? String(datos.get("local") ?? "") || null : null };
}

/**
 * Un panel con algo que llenar: el botón que envía va al pie. Solo existe mientras está abierto: al abrirlo
 * otra vez empieza de cero.
 */
function PanelConFormulario({
  titulo,
  alCerrar,
  enviar,
  children,
}: {
  titulo: string;
  alCerrar: () => void;
  /** El botón del pie, o null si no hay nada que enviar. */
  enviar: { formulario: string; texto: string; ocupado: boolean } | null;
  children: ReactNode;
}) {
  return (
    <PanelLateral
      abierto
      titulo={titulo}
      cerrar={texto("talento.integrantes.cerrar")}
      alCerrar={alCerrar}
      ocupado={enviar?.ocupado ?? false}
      pie={
        enviar ? (
          <Boton
            type="submit"
            form={enviar.formulario}
            intent="secundario"
            ancho="completo"
            cargando={enviar.ocupado}
          >
            {enviar.texto}
          </Boton>
        ) : null
      }
    >
      {children}
    </PanelLateral>
  );
}

function PanelDeInvitar({
  permisos,
  negocio,
  alInvitar,
  alCerrar,
}: {
  permisos: MisPermisos;
  negocio: MiNegocio;
  alInvitar: () => Promise<void>;
  alCerrar: () => void;
}) {
  const formulario = useId();
  const [hecha, setHecha] = useState<Hecha | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [faltaCorreo, setFaltaCorreo] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const correo = String(datos.get("correo") ?? "").trim();
    setError(null);
    setFaltaCorreo(!/^\S+@\S+\.\S+$/.test(correo));
    if (!/^\S+@\S+\.\S+$/.test(correo)) return;
    setOcupado(true);
    const r = await operar<Hecha>("invitar", "/api/negocio/invitaciones", {
      cuerpo: { correo, ...rolDelFormulario(datos, permisos) },
    });
    setOcupado(false);
    if (!r.ok) {
      // La sesión perdió el segundo paso: la página lo vuelve a leer y lo pide.
      if (r.clave === "identidad.errores.falta_segundo_paso") return alInvitar();
      return setError(texto(r.clave));
    }
    setHecha(r.datos);
    await alInvitar();
  }

  const enlace = hecha
    ? {
        etiqueta: texto("talento.integrantes.enlace"),
        enlace: hecha.enlace,
        compartir: {
          texto: texto("talento.integrantes.whatsapp"),
          href: texto("talento.integrantes.whatsapp_direccion", {
            texto: encodeURIComponent(
              texto("talento.integrantes.whatsapp_texto", {
                negocio: negocio.nombre,
                enlace: hecha.enlace,
              }),
            ),
          }),
        },
      }
    : null;
  const conPaso = permisos.segundoPaso.vigente;

  return (
    <PanelConFormulario
      titulo={texto("talento.integrantes.invitar")}
      alCerrar={alCerrar}
      enviar={
        conPaso && !hecha
          ? { formulario, texto: texto("talento.integrantes.crear_invitacion"), ocupado }
          : null
      }
    >
      {!conPaso ? <SegundoPaso situacion={permisos.segundoPaso.situacion} /> : null}
      {conPaso && hecha && enlace ? (
        <>
          <Anuncio conFoco>
            <Parrafo>
              {texto("talento.integrantes.invitacion_lista", { fecha: fecha(hecha.venceEn) })}
            </Parrafo>
          </Anuncio>
          <CopiarEnlace
            {...enlace}
            copiar={texto("talento.integrantes.copiar")}
            copiado={texto("talento.integrantes.copiado")}
            noSePudo={texto("talento.integrantes.no_se_pudo_copiar")}
          />
          <Boton intent="enlace" onClick={() => setHecha(null)}>
            {texto("talento.integrantes.otra_invitacion")}
          </Boton>
        </>
      ) : null}
      {conPaso && !hecha ? (
        <Formulario id={formulario} onSubmit={enviar}>
          <CampoDeTexto
            name="correo"
            type="email"
            etiqueta={texto("talento.integrantes.correo")}
            ayuda={texto("talento.integrantes.correo_ayuda")}
            error={faltaCorreo ? texto("talento.integrantes.correo_falta") : undefined}
            autoComplete="off"
            maxLength={254}
          />
          <RolYLocal permisos={permisos} locales={negocio.locales} />
          {error ? <AvisoDeError>{error}</AvisoDeError> : null}
        </Formulario>
      ) : null}
    </PanelConFormulario>
  );
}

type Accion = "suspender" | "reactivar" | "dar-de-baja";

function Persona({
  i,
  permisos,
  locales,
  alTerminar,
}: {
  i: Integrante;
  permisos: MisPermisos;
  locales: Locales;
  alTerminar: (mensaje: string | null) => Promise<void>;
}) {
  // Lo que salió mal se dice en el bloque de lo que se tocó: arriba del panel no se vería.
  const [error, setError] = useState<{ en: "rol" | "acceso" | "baja"; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState<Accion | "rol" | null>(null);
  const [preguntando, setPreguntando] = useState(false);
  const administra = puede(permisos, "identidad.administrar");
  const conPaso = permisos.segundoPaso.vigente;
  const primerRol = i.roles[0];

  async function cambiar(accion: Accion) {
    setOcupado(accion);
    setError(null);
    const r = await operar(`${accion}:${i.id}`, `/api/negocio/integrantes/${i.id}/${accion}`, {
      cuerpo: { version: i.version },
    });
    setOcupado(null);
    if (!r.ok)
      return setError({ en: accion === "dar-de-baja" ? "baja" : "acceso", texto: texto(r.clave) });
    setPreguntando(false);
    const hecho = {
      suspender: "talento.integrantes.suspendido",
      reactivar: "talento.integrantes.reactivado",
      "dar-de-baja": "talento.integrantes.dado_de_baja",
    }[accion];
    await alTerminar(texto(hecho, { nombre: i.nombre }));
  }

  async function guardarRol(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setOcupado("rol");
    setError(null);
    const r = await operar(`rol:${i.id}`, `/api/negocio/integrantes/${i.id}/rol`, {
      cuerpo: { version: i.version, ...rolDelFormulario(new FormData(e.currentTarget), permisos) },
    });
    setOcupado(null);
    if (!r.ok) return setError({ en: "rol", texto: texto(r.clave) });
    await alTerminar(texto("talento.integrantes.rol_guardado"));
  }

  const nota = i.esUsted
    ? i.principal
      ? "talento.integrantes.no_se_cambia_usted_principal"
      : "talento.integrantes.no_se_cambia_usted"
    : i.principal
      ? "talento.integrantes.no_se_cambia_principal"
      : null;
  const seCambia = administra && nota === null && i.situacion !== "de_baja";

  const errorEn = (en: "rol" | "acceso") =>
    error?.en === en ? <AvisoDeError>{error.texto}</AvisoDeError> : null;

  return (
    <>
      <ConIniciales nombre={i.nombre}>
        <Parrafo>{i.correo}</Parrafo>
        {rolesDe(i, locales).map((rol) => (
          <Parrafo key={rol} tono="suave">
            {rol}
          </Parrafo>
        ))}
        <SituacionDe i={i} />
      </ConIniciales>
      {nota ? <AvisoFijo>{texto(nota)}</AvisoFijo> : null}
      {nota === null && i.situacion === "de_baja" ? (
        // De baja no se le devuelve el acceso: se le invita otra vez.
        <AvisoFijo>{texto("talento.integrantes.de_baja_nota")}</AvisoFijo>
      ) : null}
      {seCambia && !conPaso ? <SegundoPaso situacion={permisos.segundoPaso.situacion} /> : null}
      {seCambia && conPaso && i.situacion === "activa" && permisos.rolesQueDa.length > 0 ? (
        <Tarjeta titulo={texto("talento.integrantes.cambiar_rol")}>
          <Formulario onSubmit={guardarRol}>
            <RolYLocal
              permisos={permisos}
              locales={locales}
              {...(primerRol
                ? { rolInicial: primerRol.codigo, localInicial: primerRol.localId }
                : {})}
            />
            {errorEn("rol")}
            <Boton type="submit" intent="secundario" ancho="completo" cargando={ocupado === "rol"}>
              {texto("talento.integrantes.guardar_rol")}
            </Boton>
          </Formulario>
        </Tarjeta>
      ) : null}
      {seCambia ? (
        <Tarjeta titulo={texto("talento.integrantes.su_acceso")}>
          {i.situacion === "activa" ? (
            <>
              <Parrafo tono="suave">{texto("talento.integrantes.suspender_texto")}</Parrafo>
              <Boton
                intent="secundario"
                ancho="completo"
                cargando={ocupado === "suspender"}
                onClick={() => cambiar("suspender")}
              >
                {texto("talento.integrantes.suspender")}
              </Boton>
            </>
          ) : null}
          {conPaso && i.situacion === "suspendida" ? (
            <Boton
              intent="secundario"
              ancho="completo"
              cargando={ocupado === "reactivar"}
              onClick={() => cambiar("reactivar")}
            >
              {texto("talento.integrantes.reactivar")}
            </Boton>
          ) : null}
          {errorEn("acceso")}
          <Boton
            intent="enlace"
            onClick={() => {
              setError(null);
              setPreguntando(true);
            }}
          >
            {texto("talento.integrantes.dar_de_baja")}
          </Boton>
        </Tarjeta>
      ) : null}
      <Confirmacion
        abierta={preguntando}
        titulo={texto("talento.integrantes.baja_titulo", { nombre: i.nombre })}
        confirmar={texto("talento.integrantes.dar_de_baja")}
        volver={texto("talento.integrantes.baja_volver")}
        alConfirmar={() => cambiar("dar-de-baja")}
        alVolver={() => {
          setPreguntando(false);
          setError(null);
        }}
        cargando={ocupado === "dar-de-baja"}
        error={error?.en === "baja" ? error.texto : undefined}
      >
        <Parrafo>{texto("talento.integrantes.baja_texto")}</Parrafo>
      </Confirmacion>
    </>
  );
}

const CAMPOS_DEL_LOCAL = ["nombre", "direccion", "distrito", "zonaHoraria"] as const;
type CampoDelLocal = (typeof CAMPOS_DEL_LOCAL)[number];

function PanelDelLocal({
  alTerminar,
  alCerrar,
}: {
  alTerminar: (mensaje: string) => Promise<void>;
  alCerrar: () => void;
}) {
  const formulario = useId();
  const { elegida, opciones } = useMemo(zonas, []);
  const [faltan, setFaltan] = useState<ReadonlySet<CampoDelLocal>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    // Con una sola zona en el país, no hay qué elegir: va la del país.
    const valor = (c: CampoDelLocal) =>
      c === "zonaHoraria" && opciones.length <= 1 ? elegida : String(datos.get(c) ?? "").trim();
    const vacios = new Set(CAMPOS_DEL_LOCAL.filter((c) => valor(c) === ""));
    setFaltan(vacios);
    setError(null);
    if (vacios.size > 0) return;
    setOcupado(true);
    const r = await operar<{ id: string }>("sumar-local", "/api/negocio/locales", {
      cuerpo: {
        nombre: valor("nombre"),
        direccion: valor("direccion"),
        distrito: valor("distrito"),
        zonaHoraria: valor("zonaHoraria"),
      },
    });
    setOcupado(false);
    if (!r.ok) return setError(texto(r.clave));
    await alTerminar(texto("talento.integrantes.local_sumado", { nombre: valor("nombre") }));
  }

  const falta = (c: CampoDelLocal) =>
    faltan.has(c) ? texto("talento.abrir.errores.obligatorio") : undefined;
  return (
    <PanelConFormulario
      titulo={texto("talento.integrantes.sumar_local")}
      alCerrar={alCerrar}
      enviar={{ formulario, texto: texto("talento.integrantes.guardar_local"), ocupado }}
    >
      <Formulario id={formulario} onSubmit={enviar}>
        <CampoDeTexto
          name="nombre"
          etiqueta={texto("talento.integrantes.local_nombre")}
          ayuda={texto("talento.integrantes.local_nombre_ayuda")}
          error={falta("nombre")}
          maxLength={200}
        />
        <CampoDeTexto
          name="direccion"
          etiqueta={texto("talento.abrir.direccion")}
          ayuda={texto("talento.abrir.direccion_ayuda")}
          error={falta("direccion")}
          autoComplete="street-address"
          maxLength={200}
        />
        <CampoDeTexto
          name="distrito"
          etiqueta={texto("talento.abrir.distrito")}
          ayuda={texto("talento.abrir.distrito_ayuda")}
          error={falta("distrito")}
          autoComplete="address-level3"
          maxLength={200}
        />
        {opciones.length > 1 ? (
          <Selector
            name="zonaHoraria"
            etiqueta={texto("talento.abrir.zona_horaria")}
            ayuda={texto("talento.abrir.zona_horaria_ayuda")}
            error={falta("zonaHoraria")}
            opciones={opciones}
            defaultValue={elegida}
          />
        ) : null}
        {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      </Formulario>
    </PanelConFormulario>
  );
}

function SuEquipo() {
  const { permisos, pagina, negocio } = integrantes.useLoaderData();
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Las páginas que siguen a la primera, si la persona pidió más.
  const [mas, setMas] = useState<{ integrantes: Integrante[]; siguiente: string | null } | null>(
    null,
  );
  const [cargando, setCargando] = useState(false);

  const lista = [...pagina.integrantes, ...(mas?.integrantes ?? [])];
  const siguiente = mas ? mas.siguiente : pagina.siguiente;
  const invita = puede(permisos, "identidad.invitar") && permisos.rolesQueDa.length > 0;
  const sumaLocales = puedeEnTodo(permisos, "identidad.administrar");
  const administra = puede(permisos, "identidad.administrar");
  const abierta = panel?.tipo === "persona" ? lista.find((i) => i.id === panel.id) : undefined;

  async function releer() {
    setMas(null);
    await router.invalidate();
  }

  async function terminar(m: string | null) {
    setPanel(null);
    setMensaje(m);
    await releer();
  }

  async function verMas() {
    if (!siguiente) return;
    setCargando(true);
    const r = await pedir<Integrantes>(rutaDeLaLista(siguiente), { sinCache: true });
    setCargando(false);
    if (!r.ok) return setError(texto(r.clave));
    setMas((m) => ({
      integrantes: [...(m?.integrantes ?? []), ...r.datos.integrantes],
      siguiente: r.datos.siguiente,
    }));
  }

  async function cancelar(id: string, correo: string) {
    setError(null);
    const r = await operar(
      `cancelar-invitacion:${id}`,
      `/api/negocio/invitaciones/${id}/cancelar`,
      {
        cuerpo: {},
      },
    );
    if (!r.ok) return setError(texto(r.clave));
    setMensaje(texto("talento.integrantes.invitacion_cancelada", { correo }));
    await releer();
  }

  const nombreDe = (i: Integrante) =>
    i.esUsted ? texto("talento.integrantes.usted", { nombre: i.nombre }) : i.nombre;

  return (
    <>
      <Encabezado
        titulo={texto("talento.integrantes.titulo")}
        bajada={texto("talento.integrantes.bajada")}
        acciones={
          // Secundario, como en la maqueta: la página es para mirar quién está (EX-10).
          invita ? (
            <Boton
              intent="secundario"
              ancho="completo"
              onClick={() => setPanel({ tipo: "invitar" })}
            >
              {texto("talento.integrantes.invitar")}
            </Boton>
          ) : null
        }
      />
      <Anuncio>{mensaje ? <Parrafo>{mensaje}</Parrafo> : null}</Anuncio>
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {lista.length <= 1 && pagina.invitaciones.length === 0 ? (
        <Parrafo tono="suave">{texto("talento.integrantes.vacio")}</Parrafo>
      ) : null}
      <Tabla
        nombre={texto("talento.integrantes.lista")}
        columnas={[
          { clave: "persona", titulo: texto("talento.integrantes.persona") },
          { clave: "rol", titulo: texto("talento.integrantes.que_puede") },
        ]}
        filas={lista.map((i) => ({
          id: i.id,
          celdas: {
            persona: (
              <ConIniciales nombre={i.nombre}>
                {administra ? (
                  <Boton intent="enlace" onClick={() => setPanel({ tipo: "persona", id: i.id })}>
                    {nombreDe(i)}
                  </Boton>
                ) : (
                  <Parrafo>{nombreDe(i)}</Parrafo>
                )}
                <Parrafo tono="suave">{i.correo}</Parrafo>
                {/* Con su persona y no en otra columna: en el teléfono se ve sin correr la tabla. */}
                <SituacionDe i={i} />
              </ConIniciales>
            ),
            // Cada papel con su local, uno por renglón: un bloque sin más, que en la computadora hereda de
            // la celda el no partirse (un párrafo se partiría y dejaría la columna en un hilo).
            // La clave es el rol con su local, que la base no repite: dos locales pueden llamarse igual.
            rol:
              i.roles.length === 0
                ? rolesDe(i, negocio.locales)
                : i.roles.map((r) => (
                    <div key={`${r.codigo} ${r.localId}`}>{rolConLocal(r, negocio.locales)}</div>
                  )),
          },
        }))}
      />
      {siguiente ? (
        <Boton intent="secundario" ancho="completo" cargando={cargando} onClick={verMas}>
          {texto("talento.integrantes.mas")}
        </Boton>
      ) : null}
      {pagina.invitaciones.length > 0 ? (
        <>
          <Titulo nivel={2}>{texto("talento.integrantes.invitaciones")}</Titulo>
          <ListaDeFilas
            nombre={texto("talento.integrantes.invitaciones")}
            filas={pagina.invitaciones.map((v) => ({
              id: v.id,
              titulo: v.correo,
              detalles: [
                rolConLocal(v.rol, negocio.locales),
                frase(
                  {
                    hoy: "talento.integrantes.invitacion_vence_hoy",
                    otro: "talento.integrantes.invitacion_vence",
                  },
                  v.venceEn,
                ),
              ],
              accion: invita ? (
                <Boton intent="secundario" onClick={() => cancelar(v.id, v.correo)}>
                  {texto("talento.integrantes.cancelar_invitacion")}
                </Boton>
              ) : undefined,
            }))}
          />
        </>
      ) : null}
      <Titulo nivel={2}>{texto("talento.integrantes.locales")}</Titulo>
      <ListaDeFilas
        nombre={texto("talento.integrantes.lista_de_locales")}
        filas={negocio.locales.map((l) => ({
          id: l.id,
          titulo: l.nombre,
          detalles: [
            l.distrito
              ? texto("talento.integrantes.direccion_y_distrito", {
                  direccion: l.direccion,
                  distrito: l.distrito,
                })
              : l.direccion,
          ],
        }))}
      />
      {sumaLocales ? (
        <Boton intent="secundario" ancho="completo" onClick={() => setPanel({ tipo: "local" })}>
          {texto("talento.integrantes.sumar_local")}
        </Boton>
      ) : null}

      {panel?.tipo === "invitar" ? (
        <PanelDeInvitar
          permisos={permisos}
          negocio={negocio}
          alInvitar={async () => {
            // Lo de antes («Listo…») ya no es lo último que pasó.
            setMensaje(null);
            await releer();
          }}
          alCerrar={() => setPanel(null)}
        />
      ) : null}
      <PanelLateral
        abierto={abierta !== undefined}
        titulo={abierta?.nombre ?? ""}
        cerrar={texto("talento.integrantes.cerrar")}
        alCerrar={() => setPanel(null)}
      >
        {abierta ? (
          <Persona
            key={`${abierta.id}-${abierta.version}`}
            i={abierta}
            permisos={permisos}
            locales={negocio.locales}
            alTerminar={terminar}
          />
        ) : null}
      </PanelLateral>
      {panel?.tipo === "local" ? (
        <PanelDelLocal alTerminar={terminar} alCerrar={() => setPanel(null)} />
      ) : null}
    </>
  );
}

/** Con otra cuenta u otro negocio, la página empieza de cero: ni un enlace ni una clave pasan a la otra. */
function DeQuienMira() {
  return <SuEquipo key={useCuentaQueMira()} />;
}

export const integrantes = createRoute({
  getParentRoute: () => raiz,
  path: "/negocio/equipo",
  staticData: { lado: "negocio", pestana: "su_equipo", ancho: "ancha" },
  loader: cargar,
  component: DeQuienMira,
});
