// Un aviso abierto (RF-TAL-07, RF-TAL-08, RF-TAL-17): lo que dice el aviso, con el nombre del negocio
// (nunca el de una persona con RUC 10) y la insignia; postular, que se abre en el mismo aviso; y reportar,
// sin cuenta. Lo usan la página de un aviso (rutas/trabajos.tsx) y, compacto, Avisos (rutas/inicio.tsx).
//
// Postular: sin cuenta, a entrar; con el perfil incompleto, al perfil; si no, se elige la opción, se acepta
// el consentimiento vigente y se envía.
import type {
  Catalogos,
  FichaPublica,
  ListaPublica,
  MisPostulaciones,
  Postulado,
} from "@coddvisor/empleo/contratos";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  BarraDeAccion,
  Boton,
  Casilla,
  Cifra,
  Eleccion,
  Encabezado,
  Formulario,
  IconoBillete,
  IconoLista,
  IconoMaletin,
  ListaDeDatos,
  PanelLateral,
  Parrafo,
  Pastilla,
  Pila,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { huellaDe } from "../al-volver.ts";
import { catalogos, nombre } from "../catalogos.ts";
import { operar, pedir } from "../cliente.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { textoDelFallo } from "../fallo.ts";
import { frase } from "../formato.ts";
import { olvidarAviso } from "../lo-cargado.ts";
import { detalleDeOpcion, partesDelSueldo, resumenDeOpcion, sueldoDeOpcion } from "../opciones.ts";
import { paisDelCatalogo } from "../pais.ts";
import { ReportarAviso } from "../reportar.tsx";
import { miPerfil, perfilCompleto } from "../rutas/perfil.tsx";
import { raiz } from "../rutas/raiz.tsx";
import { PUBLICADO } from "./tarjeta-de-aviso.tsx";

type Opciones = ListaPublica["avisos"][number]["opciones"];

/** Cada opción del aviso: su jornada como rótulo y lo que paga como el dato que resalta. */
function datosDeLasOpciones(opciones: Opciones) {
  return opciones.map((o) => ({
    etiqueta: detalleDeOpcion(o) ?? "",
    valor: sueldoDeOpcion(o) ?? "",
  }));
}

/** Un dato vacío no se muestra: un rótulo sin valor no le dice nada a nadie. */
const conValor = <T extends { valor: string }>(datos: T[]) => datos.filter((d) => d.valor !== "");

/**
 * El aviso entero, como lo ve quien busca trabajo (EX-08, EX-10): arriba el puesto y lo que paga, grande;
 * el negocio con su insignia; un bloque con su ícono por cada cosa que el aviso trae; reportar; y al pie,
 * fija, la barra con «Quiero postular». Compacto es el que va al lado de la lista: su título es de segundo
 * nivel, porque la página ya tiene el suyo, y en vez de volver lleva a la página del aviso.
 */
export function AvisoAbierto({
  ficha: a,
  cat,
  compacto = false,
  seguirPostulando = false,
}: {
  ficha: FichaPublica;
  cat: Catalogos;
  compacto?: boolean;
  /** Volvió de entrar o de su perfil a seguir postulando (RF-TAL-08). */
  seguirPostulando?: boolean;
}) {
  const cuenta = useCuentaQueMira();
  const primera = a.opciones[0];
  const sueldo = primera ? partesDelSueldo(primera) : null;
  return (
    <Pila>
      {compacto ? (
        <Titulo nivel={2}>{a.puesto}</Titulo>
      ) : (
        <Encabezado
          titulo={a.puesto}
          volver={{ texto: texto("talento.publico.volver"), href: "/" }}
        />
      )}
      {sueldo ? <Cifra numero={sueldo.monto} unidad={sueldo.unidad} /> : null}
      <Pila espacio="chico">
        <Parrafo>{a.nombrePublico ?? texto("talento.publico.negocio_persona")}</Parrafo>
        {a.rucActivoYHabido ? (
          <Pastilla tono="correcto">{texto("talento.publico.insignia")}</Pastilla>
        ) : null}
        <Parrafo tono="suave">{frase(PUBLICADO, a.publicadoEn)}</Parrafo>
      </Pila>
      {compacto ? (
        <EnlaceALaPagina to="/aviso/$direccion" params={{ direccion: a.direccion }}>
          {texto("talento.publico.ver")}
        </EnlaceALaPagina>
      ) : null}
      <Tarjeta titulo={texto("talento.publico.tareas")} icono={<IconoMaletin />}>
        <Parrafo>{a.tareas}</Parrafo>
        <ListaDeDatos
          datos={conValor([
            { etiqueta: texto("talento.publico.distrito"), valor: a.distrito },
            { etiqueta: texto("talento.publico.oficio"), valor: nombre(cat.oficios, a.oficio) },
          ])}
        />
      </Tarjeta>
      <Tarjeta titulo={texto("talento.publico.piden")} icono={<IconoLista />}>
        <Parrafo>
          {texto(
            a.pideExperiencia ? "talento.editor.experiencia_si" : "talento.editor.experiencia_no",
          )}
        </Parrafo>
      </Tarjeta>
      <Tarjeta titulo={texto("talento.publico.paga")} icono={<IconoBillete />}>
        <ListaDeDatos datos={datosDeLasOpciones(a.opciones)} />
      </Tarjeta>
      <ReportarAviso
        clave={`reportar:${a.id}`}
        ruta={`/api/talento/publico/avisos/${a.id}/reportes`}
        cat={cat}
      />
      <Postular
        key={cuenta}
        cuenta={cuenta}
        ficha={a}
        cat={cat}
        compacto={compacto}
        seguirPostulando={seguirPostulando}
      />
    </Pila>
  );
}

/**
 * Quién mira, según el marco. Si en otra pestaña entra otra persona, o sale, cambia, y postular empieza de
 * cero: lo que una marcó no se envía con la cuenta de la otra. Si la cuenta no responde, sigue la última.
 */
function useCuentaQueMira(): string {
  const { huella } = raiz.useLoaderData();
  const [cuenta, setCuenta] = useState(huella);
  if (huella !== null && huella !== cuenta) setCuenta(huella);
  return cuenta ?? "";
}

/** Lo que se ofrece después de un error al postular, según cuál fue. */
const SALIDA: Readonly<Record<string, "perfil" | "postulaciones">> = {
  "talento.errores.perfil_incompleto": "perfil",
  "talento.errores.menor_de_edad": "perfil",
  "talento.errores.ya_postulo": "postulaciones",
  "talento.errores.cupo_lleno": "postulaciones",
};

/**
 * Lo vigente, según el servidor, cuando el aviso o el consentimiento cambiaron
 * (CV062: [versión del aviso, versión del consentimiento]). La ficha y los
 * catálogos se guardan un rato en el navegador: al volver a pedirlos, se pide
 * sin caché, y el siguiente intento lleva estas versiones aunque lo guardado
 * todavía no las tenga.
 */
interface Vigente {
  readonly numeroDeVersion: number;
  readonly consentimiento: number;
}
let pedirSinCache = false;

/**
 * La ficha de un aviso y los catálogos, para el cargador de una ruta, por la dirección del aviso o por
 * su identificador (RF-TAL-31). Después de que el aviso o el consentimiento cambiaron al postular, se
 * piden una vez sin caché. Null si el aviso no existe.
 */
export async function leerAviso(
  referencia: string,
): Promise<{ ficha: FichaPublica; cat: Catalogos } | null> {
  const sinCache = pedirSinCache;
  pedirSinCache = false;
  const [r, cat] = await Promise.all([
    pedir<FichaPublica>(`/api/talento/publico/avisos/${encodeURIComponent(referencia)}`, {
      sinCache,
    }),
    catalogos({ sinCache }),
  ]);
  if (!r.ok) {
    // Lo que el servidor no acepta como referencia tampoco es un aviso.
    if ([400, 404, 422].includes(r.estado)) {
      olvidarAviso(referencia);
      return null;
    }
    throw new Error(r.clave);
  }
  return { ficha: r.datos, cat };
}

function vigenteDelDetalle(detalle: readonly string[] | undefined): Vigente | null {
  const [aviso, consentimiento] = (detalle ?? []).map(Number);
  return Number.isInteger(aviso) && Number.isInteger(consentimiento)
    ? { numeroDeVersion: aviso as number, consentimiento: consentimiento as number }
    : null;
}

/**
 * Si ya postuló a este aviso, para decirlo antes de abrir el panel. Mira lo más reciente; si no se sabe, el
 * servidor lo dice al enviar.
 */
async function yaPostulo(avisoId: string): Promise<boolean> {
  const r = await pedir<MisPostulaciones>(
    `/api/talento/mis-postulaciones?pais=${encodeURIComponent(paisDelCatalogo())}`,
    { sinCache: true },
  );
  return r.ok && r.datos.postulaciones.some((p) => p.avisoId === avisoId);
}

/**
 * Postular: el panel que se abre encima del aviso, sin perderlo (R12, decisión 9). Cerrado, es la barra del
 * pie con «Quiero postular»; abierto, la barra no está y el panel no lleva botón ámbar: el envío va en su
 * pie, junto a lo que haya salido mal.
 */
function Postular({
  ficha: a,
  cat,
  compacto,
  seguirPostulando,
  cuenta,
}: {
  ficha: FichaPublica;
  cat: Catalogos;
  compacto: boolean;
  seguirPostulando: boolean;
  /** Con qué cuenta se abrió (al-volver.ts, huellaDe). */
  cuenta: string;
}) {
  const router = useRouter();
  const [abierta, setAbierta] = useState(false);
  const [vigente, setVigente] = useState<Vigente | null>(null);
  const [revisando, setRevisando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<{ texto: string; salida?: string; ya?: boolean } | null>(null);
  const [faltan, setFaltan] = useState<ReadonlySet<"opcion" | "acepto">>(new Set());
  const formulario = useId();
  const quiero = useRef<HTMLButtonElement>(null);
  const seCerro = useRef(false);
  const unaSola = a.opciones.length === 1 ? (a.opciones[0]?.id ?? null) : null;

  async function abrir({ alVolver = false } = {}) {
    setError(null);
    setFaltan(new Set());
    setRevisando(true);
    // Sin cuenta, a entrar (lo hace miPerfil); con el perfil incompleto, al perfil.
    try {
      const perfil = await miPerfil();
      if (!perfilCompleto(perfil))
        return void (await router.navigate({ to: "/perfil", search: { aviso: a.id } }));
    } catch (e) {
      setRevisando(false);
      if (e instanceof Error) return setError({ texto: texto(e.message) });
      return void (await router.navigate({ to: "/entrar", search: { aviso: a.id } }));
    }
    const ya = alVolver && (await yaPostulo(a.id));
    setRevisando(false);
    if (ya) return fallo("talento.errores.ya_postulo");
    setAbierta(true);
  }

  /** El error en palabras, con la salida que le toca. */
  function fallo(clave: string, dicho = texto(clave)) {
    const salida = SALIDA[clave];
    setError({
      texto: dicho,
      ya: clave === "talento.errores.ya_postulo",
      ...(salida ? { salida } : {}),
    });
  }

  // Al volver de entrar o del perfil, el mismo paso que el botón, una sola vez: el pedido se saca de la
  // dirección para que recargar o compartir la página no abra el panel otra vez.
  const siguio = useRef(false);
  useEffect(() => {
    if (!seguirPostulando || siguio.current) return;
    siguio.current = true;
    void router
      .navigate({
        to: ".",
        search: ({ postular: _, ...resto }: { postular?: 1 }) => resto,
        replace: true,
      })
      .then(() => abrir({ alVolver: true }));
  });

  // Lo que salió mal va al final de lo que se llena: se lleva a la vista.
  useEffect(() => {
    if (!error || !abierta) return;
    document
      .getElementById(formulario)
      ?.querySelector('[role="alert"]')
      ?.scrollIntoView({ block: "center" });
  }, [error, abierta, formulario]);

  // Al cerrar, el foco vuelve a «Quiero postular», que vuelve a estar.
  useEffect(() => {
    if (!abierta && seCerro.current) quiero.current?.focus();
    seCerro.current = abierta;
  }, [abierta]);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const opcionId = String(f.get("opcion") ?? "");
    const acepto = f.get("acepto") !== null;
    const falta = new Set<"opcion" | "acepto">();
    if (opcionId === "") falta.add("opcion");
    if (!acepto) falta.add("acepto");
    setFaltan(falta);
    setError(null);
    if (falta.size > 0 || !cat.consentimiento) {
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    // Sigue enviando hasta que la página termina de cambiar o de volver a leerse:
    // mientras tanto, el botón no manda una segunda postulación.
    setEnviando(true);
    try {
      // En otra pestaña pudo entrar otra persona, y tocar Enviar antes de que la página se entere: lo que
      // marcó una no se envía con la cuenta de la otra. Si no se sabe quién es, tampoco se envía.
      const quien = await pedir<CuentaActual>("/api/cuenta", { sinCache: true });
      const hoy = huellaDe(quien);
      if (hoy === null) return fallo(quien.ok ? claveDelErrorAlEntrar(null) : quien.clave);
      // Salió: a entrar, con su aviso. Entró otra: la página se vuelve a leer y postular empieza de cero.
      if (hoy !== cuenta)
        return void (await (hoy === ""
          ? router.navigate({ to: "/entrar", search: { aviso: a.id } })
          : router.invalidate()));
      const r = await operar<Postulado>(`postular:${a.id}`, "/api/talento/postulaciones", {
        cuerpo: {
          opcionId,
          numeroDeVersion: Math.max(a.numeroDeVersion, vigente?.numeroDeVersion ?? 0),
          consentimiento: Math.max(cat.consentimiento.numero, vigente?.consentimiento ?? 0),
        },
      });
      if (r.ok)
        return void (await router.navigate({
          to: "/mis-postulaciones/$id",
          params: { id: r.datos.id },
        }));
      if (r.clave === "talento.errores.sin_sesion")
        return void (await router.navigate({ to: "/entrar", search: { aviso: a.id } }));
      fallo(r.clave, textoDelFallo(r));
      // El aviso o el consentimiento cambiaron: se vuelve a leer la ficha, sin caché.
      // Sin `sync`, el enrutador la vuelve a leer por detrás y la espera termina antes.
      if (r.clave === "talento.errores.postular_cambio") {
        setVigente(vigenteDelDetalle(r.detalle));
        pedirSinCache = true;
        await router.invalidate({ sync: true });
      }
    } finally {
      setEnviando(false);
    }
  }

  const aviso = error ? (
    <AvisoDeError>
      {error.texto}
      {error.salida === "perfil" ? (
        <EnlaceALaPagina to="/perfil" search={{ aviso: a.id }}>
          {texto("talento.postular.ir_al_perfil")}
        </EnlaceALaPagina>
      ) : null}
      {error.salida === "postulaciones" ? (
        <EnlaceALaPagina to="/mis-postulaciones">
          {texto("talento.postular.ver_mis_postulaciones")}
        </EnlaceALaPagina>
      ) : null}
    </AvisoDeError>
  ) : null;

  return (
    <>
      {abierta ? null : (
        // Lo que salió mal va en la barra, que siempre está a la vista (EX-04). Si ya postuló a este aviso, no
        // se le pide otra vez (RF-TAL-08).
        <BarraDeAccion
          dentro={compacto ? "panel" : "pagina"}
          mensaje={aviso}
          nota={error?.ya ? undefined : texto("talento.postular.gratis")}
        >
          {error?.ya ? null : (
            <Boton
              ref={quiero}
              intent="principal"
              ancho="completo"
              cargando={revisando}
              onClick={() => abrir()}
            >
              {texto("talento.postular.boton")}
            </Boton>
          )}
        </BarraDeAccion>
      )}
      <PanelLateral
        abierto={abierta}
        titulo={texto("talento.postular.titulo", { puesto: a.puesto })}
        cerrar={texto("talento.postular.cerrar")}
        alCerrar={() => setAbierta(false)}
        pie={
          cat.consentimiento ? (
            <Boton
              type="submit"
              form={formulario}
              intent="secundario"
              ancho="completo"
              cargando={enviando}
            >
              {texto(enviando ? "talento.postular.enviando" : "talento.postular.enviar")}
            </Boton>
          ) : null
        }
      >
        {cat.consentimiento ? (
          <Formulario id={formulario} onSubmit={enviar}>
            <Eleccion
              key={a.numeroDeVersion}
              forma="pildoras"
              leyenda={texto("talento.postular.opcion")}
              name="opcion"
              elegida={unaSola}
              opciones={a.opciones.map((o) => ({ valor: o.id, texto: resumenDeOpcion(o) }))}
              error={faltan.has("opcion") ? texto("talento.postular.elija_opcion") : undefined}
            />
            <Casilla
              key={cat.consentimiento.numero}
              name="acepto"
              etiqueta={texto(cat.consentimiento.clave)}
              error={faltan.has("acepto") ? texto("talento.postular.acepte") : undefined}
            />
            {aviso}
          </Formulario>
        ) : (
          <AvisoDeError>{texto("talento.errores.postular_no_disponible")}</AvisoDeError>
        )}
      </PanelLateral>
    </>
  );
}
