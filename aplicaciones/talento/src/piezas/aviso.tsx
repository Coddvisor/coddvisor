// Un aviso abierto (RF-TAL-07, RF-TAL-08, RF-TAL-17): lo que dice el aviso, con el nombre del negocio
// (nunca el de una persona con RUC 10) y la insignia; postular, que se abre en el mismo aviso; y reportar,
// sin cuenta. Lo usa la página de un aviso (rutas/trabajos.tsx).
//
// Postular: sin cuenta, a entrar; con el perfil incompleto, al perfil; si no, se elige la opción, se acepta
// el consentimiento vigente y se envía. De entrar y del perfil se vuelve aquí a seguir ese mismo paso
// (R30, regreso.ts): la hoja se abre sola, y nunca envía nada sola.
import type {
  Catalogos,
  FichaPublica,
  MisPostulaciones,
  Postulado,
} from "@coddvisor/empleo/contratos";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { existe, texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  BarraDeAccion,
  Boton,
  Casilla,
  DosColumnas,
  Eleccion,
  Encabezado,
  Formulario,
  IconoCandado,
  IconoEscudo,
  IconoLibro,
  IconoLista,
  IconoPin,
  IconoReloj,
  LineaDeDatos,
  ListaDeCifras,
  ListaDeDatos,
  PanelLateral,
  Parrafo,
  Pastilla,
  Tarjeta,
  useLadoALado,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { huellaDe } from "../al-volver.ts";
import { catalogos, nombre } from "../catalogos.ts";
import { operar, pedir } from "../cliente.ts";
import { useCuentaQueMira } from "../cuenta-que-mira.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { textoDelFallo } from "../fallo.ts";
import { frase } from "../formato.ts";
import { olvidarAviso } from "../lo-cargado.ts";
import { miPerfil, perfilCompleto } from "../mi-perfil.ts";
import { cifraDelSueldo, detalleDeOpcion, resumenDeOpcion } from "../opciones.ts";
import { paisDelCatalogo } from "../pais.ts";
import { conAviso, tocaSeguir } from "../regreso.ts";
import { ReportarAviso } from "../reportar.tsx";
import { QuienEsElNegocio } from "./quien-es-el-negocio.tsx";
import { OPCIONES_A_LA_VISTA, PUBLICADO } from "./tarjeta-de-aviso.tsx";

/** A partir de cuántas opciones el panel dice cuántas son y, en la computadora, se desplazan. */
const MUCHAS_OPCIONES = OPCIONES_A_LA_VISTA + 1;

const HASTA = {
  hoy: "talento.publico.hasta_hoy",
  ayer: "talento.publico.hasta_hoy",
  otro: "talento.publico.hasta",
} as const;

/** El negocio de un aviso: su nombre, o que es de una persona con RUC (nunca el suyo). */
const negocioDe = (a: FichaPublica) => a.nombrePublico ?? texto("talento.publico.negocio_persona");

/** La portada de la ficha: el puesto y el negocio, con su razón social si la SUNAT la da. */
export function PortadaDelAviso({ ficha: a }: { readonly ficha: FichaPublica }) {
  return (
    <Encabezado
      portada="baja"
      titulo={a.puesto}
      bajada={negocioDe(a)}
      bajadaAparte={
        a.razonSocial ? texto("talento.publico.razon_social", { nombre: a.razonSocial }) : undefined
      }
      volver={{ texto: texto("talento.publico.volver"), href: "/" }}
    />
  );
}

/** El panel de sueldo: cada opción con su sueldo grande y lo que conviene saber antes de postular. */
function OpcionesDePago({
  ficha: a,
  barra,
}: {
  readonly ficha: FichaPublica;
  /** «Postular», en la computadora: va aquí, después de las opciones y antes de lo que conviene saber. */
  readonly barra?: ReactNode;
}) {
  const muchas = a.opciones.length >= MUCHAS_OPCIONES;
  const de = [
    muchas ? texto("talento.publico.opciones_son", { n: String(a.opciones.length) }) : "",
    texto(a.opciones.length > 1 ? "talento.publico.opcion_elegir" : "talento.publico.opcion_unica"),
  ];
  return (
    <Tarjeta titulo={texto("talento.publico.opciones_de_pago")}>
      <Parrafo tono="suave">{de.filter((t) => t !== "").join(" ")}</Parrafo>
      <ListaDeCifras
        opciones={a.opciones.map((o) => {
          const sueldo = cifraDelSueldo(o);
          return {
            cifra: sueldo?.numero,
            unidad: sueldo?.unidad,
            detalle: detalleDeOpcion(o) ?? undefined,
          };
        })}
        nombreSiSeDesplaza={muchas ? texto("talento.publico.todas_las_opciones") : undefined}
      />
      {barra}
      <Parrafo tono="suave" icono={<IconoEscudo />}>
        {texto("talento.postular.gratis")}
      </Parrafo>
      <Parrafo tono="suave" icono={<IconoReloj />}>
        {frase(HASTA, a.venceEn)}
      </Parrafo>
      <Parrafo tono="suave" icono={<IconoCandado />}>
        {texto("talento.publico.antes_de_enviar")}
      </Parrafo>
    </Tarjeta>
  );
}

/**
 * El aviso, como lo ve quien busca trabajo (EX-08, EX-10), bajo su portada: en una línea el sello del RUC, el
 * distrito y cuándo se publicó; la experiencia y lo que hará; y al lado, el panel de sueldo con «Postular»
 * dentro. En el teléfono, «Postular» queda fijo abajo.
 */
export function AvisoAbierto({ ficha: a, cat }: { ficha: FichaPublica; cat: Catalogos }) {
  const cuenta = useCuentaQueMira();
  const ladoALado = useLadoALado();
  const datos = [
    ...(a.rucActivoYHabido
      ? [
          {
            clave: "ruc",
            dato: (
              <Pastilla tono="correcto" forma="texto">
                {texto("talento.publico.insignia")}
              </Pastilla>
            ),
          },
        ]
      : []),
    { clave: "distrito", icono: <IconoPin />, dato: a.distrito },
    { clave: "publicado", icono: <IconoReloj />, dato: frase(PUBLICADO, a.publicadoEn) },
  ];
  return (
    <Postular key={cuenta} cuenta={cuenta} ficha={a} cat={cat}>
      {(barra) => (
        <DosColumnas
          nombreDelLado={texto("talento.publico.opciones_de_pago")}
          arriba={<LineaDeDatos datos={datos} />}
          lado={<OpcionesDePago ficha={a} barra={ladoALado ? barra : undefined} />}
          barra={ladoALado ? undefined : barra}
        >
          <Tarjeta titulo={texto("talento.publico.experiencia")} icono={<IconoLibro />}>
            <Parrafo>
              {texto(
                a.pideExperiencia
                  ? "talento.editor.experiencia_si"
                  : "talento.editor.experiencia_no",
              )}
            </Parrafo>
          </Tarjeta>
          <Tarjeta titulo={texto("talento.publico.hara")} icono={<IconoLista />}>
            <Parrafo>{a.tareas}</Parrafo>
            <ListaDeDatos
              datos={[
                {
                  etiqueta: texto("talento.publico.oficio"),
                  valor: nombre(cat.oficios, a.oficio),
                },
              ]}
            />
          </Tarjeta>
          {/* Lo que el negocio cuenta de sí mismo (RF-TAL-54) y cómo responde (RF-TAL-65). Sin nada, la página es la de siempre. */}
          {a.negocio || a.comoResponde ? (
            <Tarjeta titulo={texto("talento.negocio.quien_es")}>
              <QuienEsElNegocio
                cat={cat}
                negocio={{
                  nombre: a.nombrePublico,
                  razonSocial: a.razonSocial ?? null,
                  rucActivoYHabido: a.rucActivoYHabido,
                  distrito: a.distrito,
                  comoResponde: a.comoResponde ?? null,
                  ...(a.negocio ?? SIN_LLENAR),
                }}
              />
            </Tarjeta>
          ) : null}
          <ReportarAviso
            // Con su nombre delante: su hermano, postular, lleva la misma cuenta como llave.
            key={`reportar ${cuenta}`}
            clave={`reportar:${a.id}`}
            ruta={`/api/talento/publico/avisos/${a.id}/reportes`}
            cat={cat}
          />
        </DosColumnas>
      )}
    </Postular>
  );
}

/** Un negocio que no contó nada de sí mismo. */
const SIN_LLENAR = { giro: null, desdeAnio: null, tamano: null, frase: null } as const;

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
 * sin caché, y el siguiente intento lleva esta versión del aviso aunque lo
 * guardado todavía no la tenga. La del consentimiento, nunca: se manda solo la
 * del texto que la persona leyó y marcó (RF-TAL-08; R45, decisión 6).
 */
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

function versionVigenteDelAviso(detalle: readonly string[] | undefined): number {
  const aviso = Number(detalle?.[0]);
  return Number.isInteger(aviso) ? aviso : 0;
}

/** Cuántas páginas de su lista se miran: 200 postulaciones. Más atrás, lo dice el servidor al enviar. */
const PAGINAS_DE_SU_LISTA = 4;

/** Si ya postuló a este aviso, según su lista. Si no se sabe, no: el servidor no deja postular dos veces. */
async function yaPostulo(aviso: string): Promise<boolean> {
  let cursor = "";
  for (let i = 0; i < PAGINAS_DE_SU_LISTA; i++) {
    const r = await pedir<MisPostulaciones>(
      `/api/talento/mis-postulaciones?pais=${encodeURIComponent(paisDelCatalogo())}${cursor}`,
    );
    if (!r.ok) return false;
    if (r.datos.postulaciones.some((p) => p.avisoId === aviso)) return true;
    if (!r.datos.siguiente) return false;
    cursor = `&cursor=${encodeURIComponent(r.datos.siguiente)}`;
  }
  return false;
}

/**
 * Postular: el panel que se abre encima del aviso, sin perderlo (R12, decisión 9). Cerrado, es la barra del
 * pie con «Postular»; abierto, la barra no está y el panel no lleva botón ámbar: el envío va en su
 * pie, junto a lo que haya salido mal.
 */
function Postular({
  ficha: a,
  cat,
  cuenta,
  children,
}: {
  ficha: FichaPublica;
  cat: Catalogos;
  /** Con qué cuenta se abrió (al-volver.ts, huellaDe). */
  cuenta: string;
  /** La página, con la barra de «Postular» donde ella la ponga. */
  children: (barra: ReactNode) => ReactNode;
}) {
  const router = useRouter();
  const ladoALado = useLadoALado();
  const [abierta, setAbierta] = useState(false);
  const [versionVigente, setVersionVigente] = useState(0);
  const [revisando, setRevisando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<{ texto: string; salida?: string } | null>(null);
  const [faltan, setFaltan] = useState<ReadonlySet<"opcion" | "acepto">>(new Set());
  const formulario = useId();
  const quiero = useRef<HTMLButtonElement>(null);
  const seCerro = useRef(false);
  const unaSola = a.opciones.length === 1 ? (a.opciones[0]?.id ?? null) : null;

  /** `alVolver`: llega de entrar o del perfil y no tocó el botón. Si ya postuló, se dice y no se abre. */
  async function abrir(alVolver: boolean) {
    setError(null);
    setFaltan(new Set());
    setRevisando(true);
    // Sin cuenta, a entrar (lo hace miPerfil); con el perfil incompleto, al perfil.
    try {
      const perfil = await miPerfil();
      if (!perfilCompleto(perfil))
        return void (await router.navigate({ to: "/perfil", search: { aviso: a.id } }));
      if (alVolver && (await yaPostulo(a.id))) {
        setRevisando(false);
        return setError({ texto: texto("talento.errores.ya_postulo"), salida: "postulaciones" });
      }
    } catch (e) {
      setRevisando(false);
      if (e instanceof Error) return setError({ texto: texto(e.message) });
      return void (await router.navigate({ to: "/entrar", search: conAviso(a.id) }));
    }
    setRevisando(false);
    setAbierta(true);
  }

  // Al volver de entrar o del perfil, sigue el mismo paso que el botón, una sola vez. Es de cuando se abre la
  // ficha: lo que `abrir` use de después no la vuelve a correr.
  useEffect(() => {
    if (tocaSeguir(a.id)) void abrir(true);
  }, []);

  // Al cerrar, el foco vuelve a «Postular», que vuelve a estar.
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
      if (hoy === null)
        return setError({ texto: texto(quien.ok ? claveDelErrorAlEntrar(null) : quien.clave) });
      // Salió: a entrar, con su aviso. Entró otra: la página se vuelve a leer y postular empieza de cero.
      if (hoy !== cuenta)
        return void (await (hoy === ""
          ? router.navigate({ to: "/entrar", search: conAviso(a.id) })
          : router.invalidate()));
      const r = await operar<Postulado>(`postular:${a.id}`, "/api/talento/postulaciones", {
        cuerpo: {
          opcionId,
          numeroDeVersion: Math.max(a.numeroDeVersion, versionVigente),
          consentimiento: cat.consentimiento.numero,
        },
      });
      if (r.ok)
        return void (await router.navigate({
          to: "/mis-postulaciones/$id",
          params: { id: r.datos.id },
        }));
      if (r.clave === "talento.errores.sin_sesion")
        return void (await router.navigate({ to: "/entrar", search: conAviso(a.id) }));
      const salida = SALIDA[r.clave];
      setError({
        texto: textoDelFallo(r),
        ...(salida ? { salida } : {}),
      });
      // El aviso o el consentimiento cambiaron: se vuelve a leer la ficha, sin caché.
      // Sin `sync`, el enrutador la vuelve a leer por detrás y la espera termina antes.
      if (r.clave === "talento.errores.postular_cambio") {
        setVersionVigente(versionVigenteDelAviso(r.detalle));
        pedirSinCache = true;
        await router.invalidate({ sync: true });
      }
    } finally {
      setEnviando(false);
    }
  }

  // Una versión que esta página todavía no sabe decir: rige desde que se publicó la web nueva y esta se abrió
  // antes. La ficha se ve igual, y postular pide recargar: nadie acepta un texto que no leyó.
  const textoDesconocido = cat.consentimiento ? !existe(cat.consentimiento.clave) : false;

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
      {children(
        abierta ? null : (
          // Lo que salió mal, o que ya postuló, va en la barra, que siempre está a la vista (EX-04).
          <BarraDeAccion dentro={ladoALado ? "tarjeta" : "lado"} mensaje={aviso}>
            <Boton
              ref={quiero}
              intent="principal"
              ancho="completo"
              cargando={revisando}
              onClick={() => abrir(false)}
            >
              {texto("talento.postular.boton")}
            </Boton>
          </BarraDeAccion>
        ),
      )}
      <PanelLateral
        abierto={abierta}
        titulo={texto("talento.postular.titulo", { puesto: a.puesto })}
        cerrar={texto("talento.postular.cerrar")}
        alCerrar={() => setAbierta(false)}
        pie={
          textoDesconocido ? (
            <Boton intent="secundario" ancho="completo" onClick={() => window.location.reload()}>
              {texto("talento.postular.recargar")}
            </Boton>
          ) : cat.consentimiento ? (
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
        {textoDesconocido ? (
          <AvisoDeError>{texto("talento.postular.texto_nuevo")}</AvisoDeError>
        ) : cat.consentimiento ? (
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
