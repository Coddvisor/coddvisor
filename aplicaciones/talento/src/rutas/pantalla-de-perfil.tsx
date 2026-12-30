// La pantalla de Mi perfil (RF-TAL-08, RF-TAL-53), que baja aparte: su ruta está en perfil.tsx. Sigue la maqueta
// (R45): casi todo se elige a toques, en una tarjeta por tema, y al lado en la computadora, o debajo en el
// teléfono, «Así le ven los negocios», el avance y «Guardar cambios». Lo de al lado sale de lo que la persona
// toca, sin guardar, y es la misma ficha que lee el negocio: nunca su fecha de nacimiento, su celular ni su
// correo.
// Se guarda a medias; postular pide cuatro datos (avance-del-perfil.ts). Lleva la versión que se vio: si cambió
// por otro lado, no la pisa; relee, deja lo escrito sobre lo último y pide guardar otra vez
// (perfil-escrito.ts). Si llegó desde un aviso, al completarlo vuelve a él.
// Lo escrito es de una cuenta: si en otra pestaña entró otra, no se guarda en
// su perfil ni se le muestra.
// Lo escrito no se pierde al salir y volver (EX-12): queda un borrador en la
// memoria de la página mientras dure, nunca en el navegador (son datos
// personales). Se borra al guardar, al salir de la cuenta y al olvidarla.
// Si las listas no bajan, se ven y se guardan los datos básicos, y lo demás no se toca.
import type {
  Catalogos,
  MiPerfil,
  Perfil,
  PerfilGuardado,
  TrabajoAnterior,
} from "@coddvisor/empleo/contratos";
import { CELULAR, LIMITES_DEL_PERFIL, SIN_EXPERIENCIA } from "@coddvisor/empleo/contratos/valores";
import { texto } from "@coddvisor/textos/perfil";
import {
  Anuncio,
  AreaDeTexto,
  AvisoDeError,
  AvisoFijo,
  BarraDeAvance,
  Boton,
  CampoDeTexto,
  DeDosEnDos,
  DosColumnas,
  Encabezado,
  Etiquetas,
  FilasDeCampos,
  Formulario,
  GrupoDeCasillas,
  IconoQuitar,
  ListaDeDatos,
  Parrafo,
  Pila,
  Selector,
  Tarjeta,
} from "@coddvisor/ui-web";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { aLoMas } from "../a-lo-mas.ts";
import { alVolverALaPestana } from "../al-volver.ts";
import { type Avance, avanceDelPerfil, type Parte } from "../avance-del-perfil.ts";
import { nombre as nombreDelCatalogo } from "../catalogos.ts";
import { operar, pedir } from "../cliente.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { textoDelFallo } from "../fallo.ts";
import { lista } from "../formato.ts";
import { distritoEscrito } from "../lista-de-distritos.ts";
import {
  copiaDeLoEscrito,
  gruposDeSaber,
  type OpcionConNombre,
  opcionesDe,
  trabajoCambiado,
} from "../listas-del-perfil.ts";
import type { ParaElegir } from "../lo-que-se-elige.ts";
import {
  elBorrador,
  guardarBorrador,
  miPerfil,
  PARA_POSTULAR,
  type ParaPostular,
  quienEntro,
  soltarBorrador,
} from "../mi-perfil.ts";
import { paisDelCatalogo, prefijoTelefonico } from "../pais.ts";
import {
  alGuardar,
  type Campo,
  celularLimpio,
  desdeElPerfil,
  type Escrito,
  type Guardado,
  type Lista,
  paraEnviar,
  sinGuardar,
  sobreLoUltimo,
  trabajoCompleto,
  trabajoVacio,
} from "../perfil-escrito.ts";
import { CampoDeDistrito } from "../piezas/campo-de-distrito.tsx";
import { FichaDeLaPersona } from "../piezas/ficha-de-la-persona.tsx";
import { conAviso } from "../regreso.ts";

/** Cómo se nombra cada dato que postular pide, cuando falta. */
const LO_QUE_FALTA = {
  nombre: "talento.perfil.falta_nombre",
  fechaNacimiento: "talento.perfil.falta_fecha_nacimiento",
  distrito: "talento.perfil.falta_distrito",
  celular: "talento.perfil.falta_celular",
} as const satisfies Record<ParaPostular, string>;

/** Cómo se nombra la parte que sigue. */
const LO_QUE_SIGUE = {
  oficios: "talento.perfil.sigue_oficios",
  estudios: "talento.perfil.sigue_estudios",
  anios: "talento.perfil.sigue_anios",
  trabajos: "talento.perfil.sigue_trabajos",
  horarios: "talento.perfil.sigue_horarios",
  sabe_hacer: "talento.perfil.sigue_sabe_hacer",
} as const satisfies Record<Exclude<Parte, "datos">, string>;

/**
 * Cuánto se espera a la lista de distritos al guardar uno escrito a mano. Con internet lento tarda varios
 * segundos: con 2 se guardaba uno que no existe. Si la red se queda callada, pasado esto vale lo escrito.
 */
const ESPERA_DE_LOS_DISTRITOS = 10_000;

/** Sin las listas no se pide llenar lo que no se ve. */
function queSigue({ sigue, paraPostular }: Avance, conListas: boolean): string {
  if (sigue === null) return texto("talento.perfil.avance_completo");
  if (sigue === "datos")
    return texto("talento.perfil.sigue_para_postular", {
      que: lista(paraPostular.map((c) => texto(LO_QUE_FALTA[c]))),
    });
  if (!conListas) return texto("talento.perfil.ya_puede");
  return texto("talento.perfil.ya_puede_postular", { que: texto(LO_QUE_SIGUE[sigue]) });
}

const opciones = (l: readonly OpcionConNombre[]) =>
  l.map((o) => ({ valor: o.codigo, texto: o.nombre }));
/** Las de una lista desplegable, con «Elija» primero: dejarlo así es no decirlo. */
const conElija = (l: readonly { valor: string; texto: string }[]) => [
  { valor: "", texto: texto("talento.perfil.elija") },
  ...l,
];
const alcance = (n: number, tope: number) =>
  texto(
    n > tope
      ? "talento.perfil.eligio_de_mas"
      : n === tope
        ? "talento.perfil.eligio_todos"
        : "talento.perfil.eligio",
    {
      n: String(n),
      tope: String(tope),
    },
  );

const ruta = getRouteApi("/perfil");

/** Lo que lee la ruta y necesita la pantalla. */
interface DatosDelPerfil {
  readonly cuenta: string;
  /** El de su cuenta: se muestra y no se cambia aquí. */
  readonly correo: string;
  readonly perfil: Perfil | null;
  /** El nombre que escribió al entrar con un código, si entró así. */
  readonly seLlama: string | null;
  readonly cat: Catalogos;
  /** Las listas para elegir, o null si no bajaron. */
  readonly para: ParaElegir | null;
  /** El aviso desde el que llegó, si iba a postular. */
  readonly aviso?: string | undefined;
}

/** «Puedo empezar ya» se toca junto a los horarios, pero se guarda aparte: no es un horario. */
const EMPEZAR_YA = "puede_empezar_ya";

/** Cada cuenta, su formulario: al entrar otra, nada de la anterior queda en la pantalla. */
export function PerfilDeLaCuenta() {
  const datos = ruta.useLoaderData();
  const { aviso } = ruta.useSearch();
  const { cuenta } = datos;
  const [primera] = useState(cuenta);
  return <PaginaDelPerfil key={cuenta} {...datos} aviso={aviso} entroOtra={cuenta !== primera} />;
}

function PaginaDelPerfil({
  cuenta,
  correo,
  perfil,
  seLlama,
  cat,
  para,
  aviso,
  entroOtra,
}: DatosDelPerfil & { readonly entroOtra: boolean }) {
  const router = useRouter();
  const pais = paisDelCatalogo();
  // Lo guardado sobre lo que se escribe: lleva la versión que se vio. Con un
  // borrador, la de cuando se escribió: si cambió, guardar lo dice.
  const [sobre, setSobre] = useState<Guardado>(
    () => elBorrador(cuenta)?.sobre ?? desdeElPerfil(perfil),
  );
  // Un perfil nuevo llega con el nombre que dijo al entrar, todavía sin guardar.
  const [escrito, setEscrito] = useState<Escrito>(
    () =>
      elBorrador(cuenta)?.escrito ??
      (perfil === null && seLlama
        ? {
            ...sobre,
            valores: { ...sobre.valores, nombre: seLlama.slice(0, LIMITES_DEL_PERFIL.nombre) },
          }
        : sobre),
  );
  const [faltan, setFaltan] = useState<ReadonlySet<string>>(new Set());
  const [celularMalo, setCelularMalo] = useState(false);
  /** Escribió un distrito que no está en la lista, o que comparten varios. */
  const [distritoMalo, setDistritoMalo] = useState(false);
  /** Al guardar quedaba un distrito escrito y sin elegir entre los que puede ir. */
  const [porSumarMalo, setPorSumarMalo] = useState(false);
  /** Al guardar había un trabajo a medias: se marca lo que le falta. */
  const [marcarTrabajos, setMarcarTrabajos] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    entroOtra ? texto("talento.errores.cuenta_cambio") : null,
  );
  const [guardado, setGuardado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [quitoLoEscrito, setQuitoLoEscrito] = useState(false);
  /** Lo que se escribe para sumar un distrito al que puede ir. No es del perfil hasta elegirlo. */
  const [porSumar, setPorSumar] = useState("");
  /** A él va el foco al quitar el último distrito. */
  const sumarDistrito = useRef<HTMLInputElement>(null);
  /** Si la pantalla sigue abierta: lo que vuelve tarde no mueve a quien ya está en otra cosa. */
  const abierta = useRef(true);
  useEffect(() => {
    abierta.current = true;
    return () => {
      abierta.current = false;
    };
  }, []);

  function poner(cambio: Partial<Escrito>) {
    const nuevo = { ...escrito, ...cambio };
    guardarBorrador({ cuenta, escrito: nuevo, sobre });
    setEscrito(nuevo);
    setGuardado(false);
  }
  const ponerValores = (v: Partial<Record<Campo, string>>) =>
    poner({ valores: { ...escrito.valores, ...v } });
  const ponerLista = (cual: Lista) => (elegidos: string[]) =>
    poner({ listas: { ...escrito.listas, [cual]: elegidos } });
  const ponerTrabajo = (i: number, cambio: Partial<TrabajoAnterior>) =>
    poner({
      trabajos: escrito.trabajos.map((t, n) => {
        if (n !== i) return t;
        const nuevo = { ...t, ...cambio };
        return para ? trabajoCambiado(para, nuevo, sobre.trabajos) : nuevo;
      }),
    });

  // Al volver a la pestaña la web solo relee la página si cambió la cuenta o el negocio
  // (al-volver.ts). Su propio perfil no gasta lecturas ni anota accesos: aquí se lee otra vez.
  // Sin red o sin sesión, la pantalla queda como está.
  const [releido, setReleido] = useState<Perfil | null>(null);
  useEffect(
    () =>
      alVolverALaPestana(async () => {
        const r = await pedir<MiPerfil>("/api/talento/perfil", { sinCache: true });
        // Se pregunta después de leer: si la sesión sigue siendo esta, lo leído es suyo.
        const quien = await quienEntro();
        if (r.ok && quien.ok && quien.datos.id === cuenta) setReleido(r.datos.perfil);
      }),
    [cuenta],
  );
  // Sin nada escrito, se muestra lo último, lo haya traído el enrutador o el regreso.
  const masNuevo = releido && releido.version > (perfil?.version ?? 0) ? releido : perfil;
  if (!elBorrador(cuenta) && masNuevo && masNuevo.version > (sobre.version ?? 0)) {
    const ultimo = desdeElPerfil(masNuevo);
    setSobre(ultimo);
    setEscrito(ultimo);
  }
  // Lo retirado se ofrece solo mientras siga guardado: quitado, la base ya no lo acepta.
  const guardados = new Set([
    ...Object.values(sobre.valores),
    ...Object.values(sobre.listas).flat(),
    ...sobre.trabajos.flatMap((t) => [t.negocio, t.tiempo]),
  ]);
  const retiradas = (masNuevo?.retiradas ?? []).filter((r) => guardados.has(r.codigo));

  /**
   * Cambió por otro lado: lo escrito queda sobre lo último, y el siguiente guardado ya vale.
   * Devuelve false si lo leído ya no es de esta cuenta: entró otra mientras el guardado iba y venía.
   */
  async function releer(): Promise<boolean> {
    const leido = await miPerfil();
    // Se pregunta después de leer: si la sesión sigue siendo esta, lo leído es suyo.
    const quien = await quienEntro();
    if (!quien.ok) throw new Error(quien.clave);
    if (quien.datos.id !== cuenta) return false;
    const ultimo = desdeElPerfil(leido);
    // Con lo que haya tocado mientras el guardado iba y venía.
    const junto = sobreLoUltimo(sobre, elBorrador(cuenta)?.escrito ?? escrito, ultimo);
    guardarBorrador({ cuenta, escrito: junto, sobre: ultimo });
    setReleido(leido);
    setSobre(ultimo);
    setEscrito(junto);
    return true;
  }

  async function guardar() {
    setError(null);
    setGuardado(false);
    setQuitoLoEscrito(false);
    setFaltan(new Set());
    let suyo = escrito;
    let sinHallar = false;
    const hasta = Date.now() + ESPERA_DE_LOS_DISTRITOS;
    // Escrito a mano y sin guardar así antes: se busca en la lista, que con internet lento puede seguir en camino.
    for (;;) {
      const { distrito, distritoCodigo } = suyo.valores;
      const aMano = distrito.trim();
      if (aMano === "" || distritoCodigo !== "" || aMano === sobre.valores.distrito) break;
      setGuardando(true);
      const d = await aLoMas(distritoEscrito(pais, aMano), Math.max(0, hasta - Date.now()));
      setGuardando(false);
      // Vale lo que haya escrito mientras esperaba. Si cambió su distrito, se busca ese.
      const ultimo = elBorrador(cuenta)?.escrito ?? suyo;
      const cambio =
        ultimo.valores.distrito !== distrito || ultimo.valores.distritoCodigo !== distritoCodigo;
      suyo = ultimo;
      if (cambio) continue;
      sinHallar = d === "ninguno";
      if (d && d !== "ninguno") {
        suyo = {
          ...suyo,
          valores: { ...suyo.valores, distrito: d.aLaVista, distritoCodigo: d.codigo },
        };
        guardarBorrador({ cuenta, escrito: suyo, sobre });
        setEscrito(suyo);
      }
      break;
    }
    // Sin las listas, un trabajo a medias no se ve ni se puede completar: los trabajos quedan como estaban.
    if (!para && !suyo.trabajos.every(trabajoCompleto))
      suyo = { ...suyo, trabajos: sobre.trabajos };
    const enviado = alGuardar(suyo);
    const elCelular = celularLimpio(enviado.valores.celular);
    const malo = elCelular !== "" && !CELULAR.forma.test(elCelular);
    const aMedias = enviado.trabajos.some((t) => !trabajoCompleto(t));
    setCelularMalo(malo);
    setMarcarTrabajos(aMedias);
    setDistritoMalo(sinHallar);
    const sinElegir = para !== null && porSumar.trim() !== "";
    setPorSumarMalo(sinElegir);
    // El foco va al primer campo marcado: lo lleva el Formulario.
    if (malo || aMedias || sinHallar || sinElegir) return;

    setGuardando(true);
    const datos = paraEnviar(sobre, suyo, pais);
    const quien = await quienEntro();
    // En otra pestaña entró otra cuenta: esto no va a su perfil. Se relee y la pantalla pasa a ser la suya.
    if (quien.ok && quien.datos.id !== cuenta) {
      setGuardando(false);
      return router.invalidate();
    }
    const r = quien.ok
      ? await operar<PerfilGuardado>("perfil", "/api/talento/perfil", {
          metodo: "PUT",
          cuerpo: { ...datos, version: sobre.version },
        })
      : quien;
    if (!r.ok) {
      if (r.estado === 401 || (r.estado === 403 && r.clave === "talento.errores.sin_sesion"))
        return router.navigate({ to: "/entrar", search: conAviso(aviso) });
      // Sin respuesta del servidor, pudo haberse guardado: se recuerda qué se envió.
      if (quien.ok && (r.estado === 0 || r.estado >= 500)) {
        const conEnvio = { ...sobre, sinRespuesta: [...(sobre.sinRespuesta ?? []), enviado] };
        setSobre(conEnvio);
        const escribiendo = elBorrador(cuenta);
        if (escribiendo) guardarBorrador({ ...escribiendo, sobre: conEnvio });
      }
      let dice = textoDelFallo(r);
      if (r.clave === "talento.errores.perfil_cambio") {
        try {
          // Lo leído era de otra cuenta: nada de él queda aquí; la pantalla pasa a ser de esa cuenta.
          if (!(await releer())) {
            setGuardando(false);
            return router.invalidate();
          }
        } catch (e) {
          // miPerfil: sin sesión redirige; lo demás llega como error con su clave.
          if (!(e instanceof Error))
            return router.navigate({ to: "/entrar", search: conAviso(aviso) });
          dice = texto(e.message);
        }
      }
      setGuardando(false);
      setError(dice);
      return;
    }
    setGuardando(false);
    setSobre({ ...enviado, id: r.datos.id, version: r.datos.version });
    // Lo que se tocó mientras el guardado iba y venía sigue sin guardar.
    const despues = elBorrador(cuenta)?.escrito;
    if (despues && despues !== escrito && despues !== suyo) {
      guardarBorrador({
        cuenta,
        escrito: despues,
        sobre: { ...enviado, id: r.datos.id, version: r.datos.version },
      });
      return;
    }
    soltarBorrador(cuenta);
    setEscrito({ ...enviado, version: r.datos.version });
    if (!abierta.current) return;
    // Si vino a postular y ya está completo, vuelve al aviso, con la hoja abierta (R30); si no, marca lo que falta.
    const falta = new Set(PARA_POSTULAR.filter((c) => datos[c] === null));
    if (aviso && falta.size === 0)
      return router.navigate({
        to: "/trabajos/$id",
        params: { id: aviso },
        search: { postular: 1 },
      });
    setGuardado(true);
    if (aviso) setFaltan(falta);
  }

  const { valores, listas, trabajos } = escrito;
  const falta = (campo: ParaPostular) =>
    faltan.has(campo) ? texto("talento.perfil.falta_para_postular") : undefined;
  const avance = avanceDelPerfil(escrito);
  const copia = copiaDeLoEscrito(escrito, para, retiradas);
  const conAlgo = Object.values(copia).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v)));
  // Lo elegido antes viaja aunque las listas no bajen y no se le pueda poner su nombre aquí.
  const callaAlgo =
    !para &&
    (valores.estudios !== "" ||
      valores.aniosDeExperiencia !== "" ||
      valores.puedeEmpezarYa !== "" ||
      trabajos.length > 0 ||
      [listas.horarios, listas.jornadas, listas.distritosDondePuede, listas.sabeHacer].some(
        (l) => l.length > 0,
      ));
  const oficios = cat.oficios.map((o) => ({ valor: o.codigo, texto: texto(o.clave) }));
  // El +51 solo se ve: uno guardado con otro código se muestra entero. Null, y no undefined: el campo es el mismo.
  const delPais = prefijoTelefonico();
  const prefijo = delPais && valores.celular.trim().startsWith("+") ? null : delPais;
  const deLaLista = valores.distritoCodigo !== "";

  const lado = (
    <>
      <Tarjeta>
        {para ? (
          <BarraDeAvance valor={avance.completas} maximo={avance.partes}>
            {texto("talento.perfil.avance", {
              n: String(avance.completas),
              de: String(avance.partes),
            })}
          </BarraDeAvance>
        ) : null}
        <Parrafo>{queSigue(avance, para !== null)}</Parrafo>
        {error ? <AvisoDeError>{error}</AvisoDeError> : null}
        {/* Guardó bien: no es un error. Lo que falta lo marca cada campo, y el foco va al primero. */}
        <Anuncio>
          {faltan.size > 0 ? <Parrafo>{texto("talento.perfil.faltan")}</Parrafo> : null}
          {guardado && faltan.size === 0 ? (
            <Parrafo>{texto("talento.perfil.guardado")}</Parrafo>
          ) : null}
        </Anuncio>
        <Boton type="submit" intent="principal" ancho="completo" cargando={guardando}>
          {texto(guardando ? "talento.perfil.guardando" : "talento.perfil.guardar")}
        </Boton>
        {aviso ? (
          <EnlaceALaPagina to="/trabajos/$id" params={{ id: aviso }}>
            {texto("talento.perfil.volver_al_aviso")}
          </EnlaceALaPagina>
        ) : null}
      </Tarjeta>
      <Tarjeta titulo={texto("talento.perfil.asi_le_ven")}>
        {conAlgo ? (
          <FichaDeLaPersona copia={copia} cat={cat} enviada={false} />
        ) : (
          <Parrafo tono="suave">{texto("talento.perfil.asi_le_ven_vacio")}</Parrafo>
        )}
        {callaAlgo ? <Parrafo>{texto("talento.perfil.asi_le_ven_sin_listas")}</Parrafo> : null}
        {sinGuardar(escrito, sobre) ? (
          <Parrafo>{texto("talento.perfil.sin_guardar")}</Parrafo>
        ) : null}
      </Tarjeta>
    </>
  );

  return (
    <>
      <Encabezado titulo={texto("talento.menu.mi_perfil")} bajada={texto("talento.perfil.texto")} />
      <Formulario
        onSubmit={(e) => {
          e.preventDefault();
          void guardar();
        }}
      >
        <DosColumnas lado={lado} nombreDelLado={texto("talento.perfil.lado")}>
          <Tarjeta titulo={texto("talento.perfil.sus_datos")}>
            <DeDosEnDos>
              <CampoDeTexto
                name="nombre"
                etiqueta={texto("talento.perfil.nombre")}
                autoComplete="name"
                value={valores.nombre}
                onChange={(e) => ponerValores({ nombre: e.currentTarget.value })}
                maxLength={LIMITES_DEL_PERFIL.nombre}
                error={falta("nombre")}
              />
              <CampoDeDistrito
                etiqueta={texto("talento.perfil.distrito")}
                ayuda={texto(
                  sobre.valores.distrito !== "" &&
                    valores.distrito === sobre.valores.distrito &&
                    !deLaLista
                    ? "talento.perfil.distrito_por_elegir"
                    : "talento.perfil.distrito_ayuda",
                )}
                siNoBaja={texto("talento.perfil.distrito_sin_lista")}
                pais={pais}
                valor={valores.distrito}
                elegido={deLaLista}
                maxLength={LIMITES_DEL_PERFIL.distrito}
                // Lo que se escribe ya no es el distrito que se había elegido: su código se va.
                alEscribir={(t) => {
                  setDistritoMalo(false);
                  ponerValores({ distrito: t, distritoCodigo: "" });
                }}
                alElegir={(d) => {
                  setDistritoMalo(false);
                  ponerValores({ distrito: d.aLaVista, distritoCodigo: d.codigo });
                }}
                error={distritoMalo ? texto("talento.perfil.distrito_elija") : falta("distrito")}
              />
              <CampoDeTexto
                name="celular"
                type="tel"
                inputMode="tel"
                etiqueta={texto("talento.perfil.celular")}
                ayuda={texto("talento.perfil.celular_ayuda")}
                prefijo={prefijo}
                autoComplete={prefijo ? "tel-national" : "tel"}
                value={valores.celular}
                onChange={(e) => {
                  setCelularMalo(false);
                  ponerValores({ celular: e.currentTarget.value });
                }}
                maxLength={CELULAR.largoAlEscribir}
                error={celularMalo ? texto("talento.perfil.celular_no_vale") : falta("celular")}
              />
              <CampoDeTexto
                name="fechaNacimiento"
                type="date"
                etiqueta={texto("talento.perfil.fecha_nacimiento")}
                ayuda={texto("talento.perfil.fecha_nacimiento_ayuda")}
                autoComplete="bday"
                value={valores.fechaNacimiento}
                onChange={(e) => ponerValores({ fechaNacimiento: e.currentTarget.value })}
                error={falta("fechaNacimiento")}
              />
            </DeDosEnDos>
            <Pila espacio="chico">
              <ListaDeDatos datos={[{ etiqueta: texto("talento.perfil.correo"), valor: correo }]} />
              <Parrafo tono="suave">{texto("talento.perfil.correo_ayuda")}</Parrafo>
            </Pila>
          </Tarjeta>

          <Tarjeta titulo={texto("talento.perfil.que_busca")}>
            <GrupoDeCasillas
              leyenda={texto("talento.perfil.oficios")}
              forma="fichas"
              name="oficios"
              opciones={oficios}
              elegidas={listas.oficios}
              alCambiar={ponerLista("oficios")}
              maximo={para?.listas.topes.oficios}
              alcance={para ? alcance(listas.oficios.length, para.listas.topes.oficios) : undefined}
            />
            {para ? (
              <DeDosEnDos>
                <Selector
                  etiqueta={texto("talento.perfil.estudios")}
                  opciones={conElija(opciones(opcionesDe(para, "estudios", retiradas)))}
                  value={valores.estudios}
                  onChange={(e) => ponerValores({ estudios: e.currentTarget.value })}
                />
                <Selector
                  etiqueta={texto("talento.perfil.anios")}
                  opciones={conElija(opciones(opcionesDe(para, "anios_de_experiencia", retiradas)))}
                  value={valores.aniosDeExperiencia}
                  onChange={(e) => ponerValores({ aniosDeExperiencia: e.currentTarget.value })}
                />
              </DeDosEnDos>
            ) : null}
          </Tarjeta>

          {para ? null : <AvisoFijo tono="aviso">{texto("talento.perfil.sin_listas")}</AvisoFijo>}

          {para || valores.experiencia !== "" ? (
            <Tarjeta titulo={texto("talento.perfil.donde_trabajo")}>
              {para ? (
                <>
                  <Parrafo tono="suave">{texto("talento.perfil.donde_trabajo_texto")}</Parrafo>
                  {valores.aniosDeExperiencia === SIN_EXPERIENCIA &&
                  trabajos.some((t) => !trabajoVacio(t)) ? (
                    <Parrafo>{texto("talento.perfil.sin_experiencia_nota")}</Parrafo>
                  ) : null}
                  <Trabajos
                    para={para}
                    trabajos={trabajos}
                    retiradas={retiradas}
                    oficios={oficios}
                    marcar={marcarTrabajos && valores.aniosDeExperiencia !== SIN_EXPERIENCIA}
                    alCambiar={ponerTrabajo}
                    alSumar={() =>
                      poner({ trabajos: [...trabajos, { oficio: "", negocio: "", tiempo: "" }] })
                    }
                    alQuitar={(i) => poner({ trabajos: trabajos.filter((_, n) => n !== i) })}
                  />
                </>
              ) : null}
              {valores.experiencia !== "" ? (
                <Pila espacio="chico">
                  <ListaDeDatos
                    datos={[
                      {
                        etiqueta: texto("talento.perfil.escribio_antes"),
                        valor: valores.experiencia,
                      },
                    ]}
                  />
                  {valores.aniosDeExperiencia === SIN_EXPERIENCIA ? (
                    <Parrafo>{texto("talento.perfil.escribio_antes_no_va")}</Parrafo>
                  ) : (
                    <Parrafo tono="suave">{texto("talento.perfil.escribio_antes_texto")}</Parrafo>
                  )}
                  <Boton
                    intent="discreto"
                    icono={<IconoQuitar />}
                    aria-label={texto("talento.perfil.quitar_que", {
                      que: texto("talento.perfil.escribio_antes"),
                    })}
                    onClick={() => {
                      ponerValores({ experiencia: "" });
                      setQuitoLoEscrito(true);
                    }}
                  >
                    {texto("talento.perfil.quitar")}
                  </Boton>
                </Pila>
              ) : null}
              <Anuncio conFoco>
                {quitoLoEscrito && valores.experiencia === "" ? (
                  <Parrafo>{texto("talento.perfil.escribio_antes_quitado")}</Parrafo>
                ) : null}
              </Anuncio>
            </Tarjeta>
          ) : null}

          {para ? (
            <>
              <Tarjeta titulo={texto("talento.perfil.cuando_y_donde")}>
                <GrupoDeCasillas
                  leyenda={texto("talento.perfil.horarios")}
                  forma="fichas"
                  name="horarios"
                  opciones={[
                    ...opciones(opcionesDe(para, "horario", retiradas)),
                    { valor: EMPEZAR_YA, texto: texto("talento.perfil.empezar_ya") },
                  ]}
                  elegidas={
                    valores.puedeEmpezarYa === ""
                      ? listas.horarios
                      : [...listas.horarios, EMPEZAR_YA]
                  }
                  alCambiar={(elegidos) =>
                    poner({
                      valores: {
                        ...valores,
                        puedeEmpezarYa: elegidos.includes(EMPEZAR_YA) ? "si" : "",
                      },
                      listas: { ...listas, horarios: elegidos.filter((e) => e !== EMPEZAR_YA) },
                    })
                  }
                  ayuda={texto("talento.perfil.empezar_ya_ayuda", {
                    dias: String(para.listas.topes.diasDeEmpezarYa),
                  })}
                />
                <GrupoDeCasillas
                  leyenda={texto("talento.perfil.jornadas")}
                  forma="fichas"
                  name="jornadas"
                  opciones={opciones(opcionesDe(para, "jornada", retiradas))}
                  elegidas={listas.jornadas}
                  alCambiar={ponerLista("jornadas")}
                />
                <Pila espacio="chico">
                  <Parrafo tono="rotulo">{texto("talento.perfil.puede_ir")}</Parrafo>
                  <Etiquetas
                    nombre={texto("talento.perfil.puede_ir")}
                    etiquetas={listas.distritosDondePuede.map((c) => ({
                      valor: c,
                      texto: escrito.nombresDeDistritos[c] ?? c,
                    }))}
                    alQuitar={(c) =>
                      ponerLista("distritosDondePuede")(
                        listas.distritosDondePuede.filter((x) => x !== c),
                      )
                    }
                    quitar={(que) => texto("talento.perfil.quitar_que", { que })}
                    siNoQueda={sumarDistrito}
                  />
                  {listas.distritosDondePuede.length < para.listas.topes.distritos ? (
                    <CampoDeDistrito
                      campo={sumarDistrito}
                      etiqueta={texto("talento.perfil.puede_ir_sumar")}
                      ayuda={alcance(
                        listas.distritosDondePuede.length,
                        para.listas.topes.distritos,
                      )}
                      siNoBaja={texto("talento.perfil.puede_ir_sin_lista")}
                      pais={pais}
                      valor={porSumar}
                      elegido={false}
                      sinEstos={listas.distritosDondePuede}
                      error={porSumarMalo ? texto("talento.perfil.puede_ir_elija") : undefined}
                      alEscribir={(t) => {
                        setPorSumar(t);
                        setPorSumarMalo(false);
                      }}
                      alElegir={(d) => {
                        setPorSumar("");
                        setPorSumarMalo(false);
                        poner({
                          listas: {
                            ...listas,
                            distritosDondePuede: [...listas.distritosDondePuede, d.codigo],
                          },
                          nombresDeDistritos: {
                            ...escrito.nombresDeDistritos,
                            [d.codigo]: d.aLaVista,
                          },
                        });
                      }}
                    />
                  ) : (
                    <Parrafo tono="suave">
                      {alcance(listas.distritosDondePuede.length, para.listas.topes.distritos)}
                    </Parrafo>
                  )}
                </Pila>
              </Tarjeta>
              <Tarjeta titulo={texto("talento.perfil.lo_que_sabe")}>
                <Parrafo tono="suave">{texto("talento.perfil.lo_que_sabe_texto")}</Parrafo>
                {gruposDeSaber(para, listas.oficios, listas.sabeHacer, retiradas).map((g) => {
                  const titulo =
                    g.de === "comun"
                      ? texto("talento.perfil.sabe_comun")
                      : g.de === "marcado"
                        ? texto("talento.perfil.sabe_marcado")
                        : nombreDelCatalogo(cat.oficios, g.de.oficio);
                  return (
                    <GrupoDeCasillas
                      key={titulo}
                      leyenda={titulo}
                      forma="columnas"
                      name="sabeHacer"
                      opciones={opciones(g.opciones)}
                      elegidas={listas.sabeHacer}
                      alCambiar={ponerLista("sabeHacer")}
                    />
                  );
                })}
              </Tarjeta>
            </>
          ) : null}

          <Tarjeta titulo={texto("talento.perfil.sobre_usted")}>
            <AreaDeTexto
              name="presentacion"
              etiqueta={texto("talento.perfil.presentacion")}
              ayuda={texto("talento.perfil.presentacion_ayuda")}
              value={valores.presentacion}
              onChange={(e) => ponerValores({ presentacion: e.currentTarget.value })}
              maxLength={LIMITES_DEL_PERFIL.presentacion}
            />
          </Tarjeta>
        </DosColumnas>
      </Formulario>
    </>
  );
}

/** Dónde trabajó antes: hasta el tope, con qué hizo, en qué tipo de negocio y cuánto tiempo. */
function Trabajos({
  para,
  trabajos,
  retiradas,
  oficios,
  marcar,
  alCambiar,
  alSumar,
  alQuitar,
}: {
  readonly para: ParaElegir;
  readonly trabajos: readonly TrabajoAnterior[];
  readonly retiradas: NonNullable<Perfil["retiradas"]>;
  readonly oficios: readonly { valor: string; texto: string }[];
  /** Si se marca lo que le falta a uno que quedó a medias. */
  readonly marcar: boolean;
  readonly alCambiar: (i: number, cambio: Partial<TrabajoAnterior>) => void;
  readonly alSumar: () => void;
  readonly alQuitar: (i: number) => void;
}) {
  // Lo retirado, solo en el trabajo que ya lo tenía.
  const lasDe = (lista: "tipo_de_negocio" | "tiempo", suya: string) =>
    conElija(
      opciones(
        opcionesDe(
          para,
          lista,
          retiradas.filter((r) => r.codigo === suya),
        ),
      ),
    );
  const maximo = para.listas.topes.trabajosAnteriores;
  return (
    <FilasDeCampos
      filas={trabajos.map((t, i) => {
        const error = (v: string) =>
          marcar && v === "" && !trabajoVacio(t)
            ? texto("talento.perfil.trabajo_a_medias")
            : undefined;
        return {
          clave: String(i),
          nombre: texto("talento.perfil.trabajo", { n: String(i + 1) }),
          campos: (
            <>
              <Selector
                etiqueta={texto("talento.perfil.trabajo_que")}
                opciones={conElija(oficios)}
                value={t.oficio}
                onChange={(e) => alCambiar(i, { oficio: e.currentTarget.value })}
                error={error(t.oficio)}
              />
              <Selector
                etiqueta={texto("talento.perfil.trabajo_donde")}
                opciones={lasDe("tipo_de_negocio", t.negocio)}
                value={t.negocio}
                onChange={(e) => alCambiar(i, { negocio: e.currentTarget.value })}
                error={error(t.negocio)}
              />
              <Selector
                etiqueta={texto("talento.perfil.trabajo_tiempo")}
                opciones={lasDe("tiempo", t.tiempo)}
                value={t.tiempo}
                onChange={(e) => alCambiar(i, { tiempo: e.currentTarget.value })}
                error={error(t.tiempo)}
              />
            </>
          ),
        };
      })}
      alSumar={alSumar}
      alQuitar={(clave) => alQuitar(Number(clave))}
      sumar={texto("talento.perfil.trabajo_sumar")}
      quitar={texto("talento.perfil.quitar")}
      maximo={maximo}
      completo={texto("talento.perfil.trabajos_completos", { tope: String(maximo) })}
    />
  );
}
