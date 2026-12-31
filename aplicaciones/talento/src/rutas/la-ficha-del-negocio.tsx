// La pantalla de Mi negocio (RF-TAL-54, R46), como la maqueta: la ficha que se llena y, al lado, «Así ven su negocio
// quienes postulan», que es la misma pieza del aviso y cambia al escribir, qué ve cada persona y uno de sus avisos. Bajo la ficha, sus
// locales y su RUC, y al final «Guardar cambios». Cada tarjeta es de un solo tema (EX-21).
//
// - Lo que se elige de una lista y el año se ven enseguida. El nombre y la frase nuevos los lee antes el equipo de
//   Coddvisor: la pantalla dice cuál espera, qué se ve hoy, y deja cancelarlo.
// - El formulario parte de lo que espera, no de lo que se ve: guardar otra cosa con el nombre de hoy cancelaría el nuevo.
// - Si otra persona guardó mientras tanto, lo escrito se queda y se muestra lo guardado hoy, para decidir.
// - Con RUC de una persona no se pide la frase, porque el aviso no la muestra (RF-TAL-04).
// - Quien no administra el negocio lo ve sin cómo cambiarlo (RF-TAL-18).
import type { AvisoEnMisAvisos, Catalogos, FichaDelNegocio } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import {
  CLAVE_DE_OTRA_PERSONA,
  CLAVE_DE_OTRO_NEGOCIO,
} from "@coddvisor/identidad/contratos/pestana";
import { texto } from "@coddvisor/textos/negocio";
import {
  Anuncio,
  Apartado,
  AreaDeTexto,
  AvisoDeError,
  AvisoFijo,
  Boton,
  CampoDeTexto,
  DeDosEnDos,
  DosColumnas,
  Encabezado,
  FilaDeBotones,
  Formulario,
  IconoAlerta,
  IconoEscudo,
  IconoMaletin,
  IconoPin,
  IconoReloj,
  IconoUsuarios,
  ListaDeDatos,
  letrasDe,
  Parrafo,
  Pastilla,
  Selector,
  Tabla,
  Tarjeta,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import {
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
  useState,
} from "react";
import { nombre as nombreDe } from "../catalogos.ts";
import { olvidarOperacion, operar, pedir, quedoSinSaberse, type Respuesta } from "../cliente.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { QuienEsElNegocio } from "../piezas/quien-es-el-negocio.tsx";
import { TarjetaDeAviso } from "../piezas/tarjeta-de-aviso.tsx";
import { claveSegunCantidad } from "../plural.ts";

const RUTA = "/api/talento/negocio/ficha";
const CAMBIO = "talento.errores.ficha.cambio";
const YA_RESUELTO = "talento.errores.ficha.ya_resuelto";
/** La sesión ya es de otra persona, o está en otro negocio: el servidor no hizo nada. */
const DE_OTRO: readonly string[] = [CLAVE_DE_OTRA_PERSONA, CLAVE_DE_OTRO_NEGOCIO];

const CAMPOS = ["nombre", "giro", "desdeAnio", "tamano", "frase"] as const;
type Campo = (typeof CAMPOS)[number];
/** Lo escrito, tal cual: vacío es «sin llenar». */
type Escrito = Readonly<Record<Campo, string>>;

/** Lo que llena el formulario: lo que espera al equipo, si hay; si no, lo que se ve. */
const paraEscribir = (f: FichaDelNegocio): Escrito => ({
  nombre: f.enEspera?.nombre ?? f.nombre,
  giro: f.giro ?? "",
  desdeAnio: f.desdeAnio === null ? "" : String(f.desdeAnio),
  tamano: f.tamano ?? "",
  frase: f.enEspera?.frase ?? f.frase ?? "",
});

/**
 * Lo escrito después de una respuesta: se pone lo nuevo solo donde nadie siguió escribiendo desde que salió el pedido.
 */
const sinPisar =
  (salio: Escrito, llego: Escrito) =>
  (ahora: Escrito): Escrito =>
    Object.fromEntries(
      CAMPOS.map((c) => [c, ahora[c] === salio[c] ? llego[c] : ahora[c]]),
    ) as Record<Campo, string>;

/**
 * Lo que esperaba ya no espera: el nombre y la frase vuelven a los de hoy, pero solo donde seguía lo que esperaba. Lo
 * que la persona escribió encima, sin guardar, se queda.
 */
const sinLoQueEsperaba = (antes: FichaDelNegocio, hoy: FichaDelNegocio) => {
  const esperaba = paraEscribir(antes);
  const { nombre, frase } = paraEscribir(hoy);
  return sinPisar(esperaba, { ...esperaba, nombre, frase });
};

/** El año escrito, si es uno de cuatro números. Que haya llegado lo dice el servidor. */
const anioDe = (t: string): number | null => (/^\d{4}$/.test(t.trim()) ? Number(t.trim()) : null);

/** Las letras que quedan de un tope, o cuántas sobran: no se corta lo que la persona pega. */
function loQueQueda(escrito: string, tope: number): string {
  const n = tope - letrasDe(escrito.trim());
  const cuantas = String(Math.abs(n));
  return texto(
    claveSegunCantidad(
      cuantas,
      n < 0
        ? {
            una: "talento.negocio.letras_de_mas.una",
            varias: "talento.negocio.letras_de_mas.varias",
          }
        : {
            una: "talento.negocio.letras_quedan.una",
            varias: "talento.negocio.letras_quedan.varias",
          },
    ),
    { n: cuantas },
  );
}

interface Datos {
  readonly cuenta: string;
  readonly negocio: MiNegocio;
  readonly ficha: FichaDelNegocio;
  readonly cat: Catalogos;
  /** Su último aviso a la vista, si tiene alguno. */
  readonly aviso: AvisoEnMisAvisos | null;
  readonly sePuedeCorregir: boolean;
}

/**
 * Cómo se mide lo que responde el negocio, y por qué todavía no sale (RF-TAL-65, EX-14). Va fuera de la vista previa: el
 * público no lo lee. Un servidor de antes no lo manda, y entonces no se dice nada.
 */
function ComoSeMide({ ficha: f }: { readonly ficha: FichaDelNegocio }) {
  if (!f.medicion) return null;
  const { minimoDePersonas, diasParaResponder } = f.medicion;
  const frases = [
    texto(
      claveSegunCantidad(diasParaResponder, {
        una: "talento.negocio.medicion.un_dia",
        varias: "talento.negocio.medicion.dias",
      }),
      { dias: String(diasParaResponder) },
    ),
    f.ruc.esDePersona ? texto("talento.negocio.medicion.de_persona") : null,
    // Dice desde cuándo se mide, no que falten personas: con RUC de persona, o con un RUC sin consultar, puede no salir
    // por otra cosa.
    f.comoResponde
      ? null
      : texto(
          claveSegunCantidad(minimoDePersonas, {
            una: "talento.negocio.medicion.desde_una",
            varias: "talento.negocio.medicion.desde_varias",
          }),
          { n: String(minimoDePersonas) },
        ),
  ];
  return <Parrafo tono="suave">{frases.filter(Boolean).join(" ")}</Parrafo>;
}

export function LaFicha({ cuenta, negocio, ficha: leida, cat, aviso, sePuedeCorregir }: Datos) {
  const [ficha, setFicha] = useState(leida);
  const [escrito, setEscrito] = useState(() =>
    paraEscribir(leida.puedeCambiar ? leida : { ...leida, enEspera: null }),
  );
  // A quien no la cambia, lo que se ve hoy: lo que espera todavía no lo ve nadie de fuera.
  const conEspera = ficha.puedeCambiar && ficha.enEspera !== null;
  const [unLocal, ...otros] = negocio.locales;
  const visto = {
    nombre: ficha.ruc.esDePersona ? null : escrito.nombre.trim(),
    razonSocial: ficha.ruc.razonSocial,
    rucActivoYHabido: ficha.ruc.situacion === "activo_y_habido",
    distrito: otros.length === 0 ? (unLocal?.distrito ?? null) : null,
    giro: escrito.giro || null,
    desdeAnio: anioDe(escrito.desdeAnio),
    tamano: escrito.tamano || null,
    frase: escrito.frase.trim() || null,
    comoResponde: ficha.comoResponde ?? null,
  };
  const sinLlenar = !visto.giro && visto.desdeAnio === null && !visto.tamano && !visto.frase;
  const loDemas = (
    <>
      <SusLocales locales={negocio.locales} administra={ficha.puedeCambiar} />
      <SuRuc ruc={ficha.ruc} sePuedeCorregir={sePuedeCorregir} administra={ficha.puedeCambiar} />
    </>
  );
  return (
    <DosColumnas
      ladoAncho
      espacio="grande"
      nombreDelLado={texto("talento.negocio.vista")}
      lado={
        <>
          <Tarjeta
            enRotulo
            titulo={texto(conEspera ? "talento.negocio.vista_espera" : "talento.negocio.vista")}
          >
            <QuienEsElNegocio negocio={visto} cat={cat} />
          </Tarjeta>
          <ComoSeMide ficha={ficha} />
          {ficha.puedeCambiar && sinLlenar ? (
            <Parrafo tono="suave">{texto("talento.negocio.vista_por_llenar")}</Parrafo>
          ) : null}
          <QueVeCadaQuien esDePersona={ficha.ruc.esDePersona} />
          {aviso ? <UnoDeSusAvisos aviso={aviso} locales={negocio.locales} cat={cat} /> : null}
        </>
      }
    >
      <Encabezado
        // El guardado, no lo que se escribe: es de quién es la página, no la vista previa.
        negocio={ficha.nombre}
        titulo={texto("talento.negocio.titulo")}
        bajada={texto("talento.negocio.bajada")}
      />
      {ficha.puedeCambiar ? (
        <SuFicha
          deQuien={{ deLaCuenta: cuenta, delNegocio: negocio.id }}
          ficha={ficha}
          cat={cat}
          escrito={escrito}
          alEscribir={setEscrito}
          alLeer={setFicha}
        >
          {loDemas}
        </SuFicha>
      ) : (
        <>
          <SoloLectura ficha={ficha} cat={cat} />
          {loDemas}
        </>
      )}
    </DosColumnas>
  );
}

/**
 * Su último aviso, como sale en la lista: la misma tarjeta, sin el nombre del negocio (RF-TAL-07) y sin otra caja
 * alrededor, que con la letra al doble partía el sueldo. Es una muestra sin enlace: salir de la página borraría lo
 * escrito sin guardar.
 */
function UnoDeSusAvisos({
  aviso: a,
  locales,
  cat,
}: {
  readonly aviso: AvisoEnMisAvisos;
  readonly locales: MiNegocio["locales"];
  readonly cat: Catalogos;
}) {
  return (
    <Apartado enRotulo conLinea={false} titulo={texto("talento.negocio.uno_de_sus_avisos")}>
      <TarjetaDeAviso
        muestra
        cat={cat}
        aviso={{
          puesto: a.puesto,
          oficio: a.oficio,
          distrito: locales.find((l) => l.id === a.establecimientoId)?.distrito ?? "",
          publicadoEn: a.publicadoEn ?? undefined,
          opciones: a.opciones,
        }}
      />
    </Apartado>
  );
}

/** El motivo que eligió el equipo, con el texto de esta pantalla: nadie más lo muestra. */
function porQue(cat: Catalogos, codigo: string): string {
  const motivo = cat.motivosDeLaFicha?.find((m) => m.codigo === codigo);
  return motivo ? texto(motivo.clave) : texto("talento.negocio.no_aprobado.sin_motivo");
}

/** Lo que espera al equipo, o lo último que no aprobó, antes del formulario. */
function DelEquipo({
  ficha: f,
  cat,
  cancelando,
  guardando,
  alCancelar,
}: {
  readonly ficha: FichaDelNegocio;
  readonly cat: Catalogos;
  readonly cancelando: boolean;
  readonly guardando: boolean;
  readonly alCancelar: () => void;
}) {
  if (f.enEspera)
    return (
      <Tarjeta titulo={texto("talento.negocio.espera.titulo")} iconoDelTitulo={<IconoReloj />}>
        <Parrafo>{texto("talento.negocio.espera.texto")}</Parrafo>
        <ListaDeDatos
          datos={[
            ...(f.enEspera.nombre !== null
              ? [
                  { etiqueta: texto("talento.negocio.espera.nombre_hoy"), valor: f.nombre },
                  { etiqueta: texto("talento.negocio.espera.nombre"), valor: f.enEspera.nombre },
                ]
              : []),
            ...(f.enEspera.frase !== null
              ? [
                  {
                    etiqueta: texto("talento.negocio.espera.frase_hoy"),
                    valor: f.frase ?? texto("talento.negocio.espera.sin_frase"),
                  },
                  { etiqueta: texto("talento.negocio.espera.frase"), valor: f.enEspera.frase },
                ]
              : []),
          ]}
        />
        <FilaDeBotones>
          <Boton
            intent="secundario"
            cargando={cancelando}
            disabled={guardando}
            onClick={alCancelar}
          >
            {texto("talento.negocio.espera.cancelar")}
          </Boton>
        </FilaDeBotones>
      </Tarjeta>
    );
  if (f.noAprobado)
    return (
      <Tarjeta
        titulo={texto("talento.negocio.no_aprobado.titulo")}
        iconoDelTitulo={<IconoAlerta />}
      >
        <ListaDeDatos
          datos={[
            {
              etiqueta: texto("talento.negocio.no_aprobado.motivo"),
              valor: porQue(cat, f.noAprobado.motivo),
            },
            ...(f.noAprobado.nombre !== null
              ? [
                  {
                    etiqueta: texto("talento.negocio.no_aprobado.nombre"),
                    valor: f.noAprobado.nombre,
                  },
                ]
              : []),
            ...(f.noAprobado.frase !== null
              ? [
                  {
                    etiqueta: texto("talento.negocio.no_aprobado.frase"),
                    valor: f.noAprobado.frase,
                  },
                ]
              : []),
          ]}
        />
        <Parrafo tono="suave">{texto("talento.negocio.no_aprobado.texto")}</Parrafo>
      </Tarjeta>
    );
  return null;
}

/** Lo guardado hoy que no es lo escrito, cuando otra persona guardó mientras tanto. */
function LoGuardadoHoy({
  hoy,
  escrito,
  cat,
}: {
  readonly hoy: Escrito;
  readonly escrito: Escrito;
  readonly cat: Catalogos;
}) {
  // Los de cuando se supo: vive dentro de lo que se anuncia, y con cada tecla se leería otra vez.
  const [distintos] = useState(() => CAMPOS.filter((c) => hoy[c] !== escrito[c].trim()));
  const nombres: Readonly<Record<Campo, string>> = {
    nombre: "talento.negocio.nombre",
    giro: "talento.negocio.giro",
    desdeAnio: "talento.negocio.desde_anio",
    tamano: "talento.negocio.tamano",
    frase: "talento.negocio.frase",
  };
  const valor = (c: Campo) =>
    c === "giro"
      ? nombreDe(cat.giros ?? [], hoy.giro || null)
      : c === "tamano"
        ? nombreDe(cat.tamanos ?? [], hoy.tamano || null)
        : hoy[c];
  if (distintos.length === 0) return null;
  return (
    <>
      <Parrafo tono="rotulo">{texto("talento.negocio.cambio_hoy")}</Parrafo>
      <ListaDeDatos
        datos={distintos.map((c) => ({ etiqueta: texto(nombres[c]), valor: valor(c) }))}
      />
    </>
  );
}

function SuFicha({
  deQuien,
  ficha,
  cat,
  escrito,
  alEscribir,
  alLeer,
  children,
}: {
  /** Va en cada pedido: si en otra pestaña entró otra persona o se eligió otro negocio, el servidor no hace nada. */
  readonly deQuien: { readonly deLaCuenta: string; readonly delNegocio: string };
  readonly ficha: FichaDelNegocio;
  readonly cat: Catalogos;
  readonly escrito: Escrito;
  readonly alEscribir: Dispatch<SetStateAction<Escrito>>;
  readonly alLeer: (f: FichaDelNegocio) => void;
  /** Lo que va entre los campos y «Guardar cambios», que cierra la página. */
  readonly children: ReactNode;
}) {
  const router = useRouter();
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({});
  const [error, setError] = useState<{ clave: string; hoy?: Escrito } | null>(null);
  const [listo, setListo] = useState<string | null>(null);
  // Lo de cancelar se dice arriba, donde estaba su botón, y lo de guardar, junto al suyo.
  const [alCancelar, setAlCancelar] = useState<{ clave: string; bien: boolean } | null>(null);
  const [ocupado, setOcupado] = useState<"guardar" | "cancelar" | null>(null);
  const { esDePersona } = ficha.ruc;

  const cambiar = (c: Campo) => (e: { currentTarget: { value: string } }) => {
    const { value } = e.currentTarget;
    alEscribir((antes) => ({ ...antes, [c]: value }));
    setErrores((antes) => ({ ...antes, [c]: undefined }));
    setListo(null);
  };
  /** Lo que todo campo lleva: su nombre, su valor y su error, que se va al corregirlo. */
  const campo = (c: Campo, etiqueta: string) => ({
    name: c,
    etiqueta: texto(etiqueta),
    value: escrito[c],
    onChange: cambiar(c),
    error: errores[c],
  });

  /**
   * Lo que no salió bien: qué se dice. Si otra persona guardó antes, o el equipo ya resolvió, se lee lo de hoy y lo
   * escrito se queda. Null si la página pasa a ser de otra cuenta o de otro negocio.
   */
  async function loQueFallo(
    r: Extract<Respuesta<unknown>, { ok: false }>,
    sinRed: string,
  ): Promise<{ clave: string; hoy?: Escrito } | null> {
    if (DE_OTRO.includes(r.clave)) {
      // Nada de lo leído para la primera vuelve a la vista, tampoco con «Atrás» (RF-TAL-10).
      router.clearCache();
      await router.invalidate({ sync: true });
      return null;
    }
    if (r.clave !== CAMBIO && r.clave !== YA_RESUELTO)
      return { clave: quedoSinSaberse(r) ? sinRed : r.clave };
    const hoy = await pedir<FichaDelNegocio>(RUTA, { sinCache: true });
    if (!hoy.ok) return { clave: r.clave };
    alLeer(hoy.datos);
    if (r.clave === CAMBIO) return { clave: r.clave, hoy: paraEscribir(hoy.datos) };
    // Si lo que esperaba se quedara en su campo, lo no aprobado se mandaría otra vez.
    alEscribir(sinLoQueEsperaba(ficha, hoy.datos));
    return { clave: r.clave };
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Uno a la vez: cancelar mientras se guarda borraría lo recién escrito.
    if (ocupado) return;
    setListo(null);
    setError(null);
    setAlCancelar(null);
    const anio = escrito.desdeAnio.trim();
    if (anio !== "" && anioDe(anio) === null)
      return setErrores({ desdeAnio: texto("talento.errores.ficha.anio_no_existe") });
    setErrores({});
    setOcupado("guardar");
    try {
      const r = await operar<FichaDelNegocio>("guardar-ficha", RUTA, {
        metodo: "PUT",
        ...deQuien,
        cuerpo: {
          version: ficha.version,
          nombre: escrito.nombre,
          giro: escrito.giro || null,
          desdeAnio: anioDe(anio),
          tamano: escrito.tamano || null,
          frase: esDePersona ? null : escrito.frase.trim() || null,
        },
      });
      // El servidor dice qué campo no pasó, y el tope si es por largo.
      const [cual, tope] = (r.ok ? undefined : r.detalle) ?? [];
      const suyo = CAMPOS.find((c) => c === cual);
      if (!r.ok && r.estado === 422 && suyo)
        return setErrores({ [suyo]: texto(r.clave, tope === undefined ? {} : { letras: tope }) });
      if (!r.ok) return setError(await loQueFallo(r, "talento.negocio.sin_red"));
      alLeer(r.datos);
      alEscribir(sinPisar(escrito, paraEscribir(r.datos)));
      setListo(r.datos.enEspera ? "talento.negocio.guardado_espera" : "talento.negocio.guardado");
    } finally {
      setOcupado(null);
    }
  }

  async function cancelar() {
    const { enEspera } = ficha;
    if (!enEspera || ocupado) return;
    setListo(null);
    setError(null);
    setAlCancelar(null);
    setOcupado("cancelar");
    try {
      const clave = `cancelar-ficha:${enEspera.id}`;
      const r = await operar<FichaDelNegocio>(clave, `${RUTA}/cambios/${enEspera.id}/cancelar`, {
        ...deQuien,
        // La que se vio: si otra persona escribió otro, no se le borra.
        cuerpo: { version: ficha.version },
      });
      if (!r.ok) {
        const fallo = await loQueFallo(r, "talento.negocio.espera.sin_red");
        return setAlCancelar(fallo && { clave: fallo.clave, bien: false });
      }
      olvidarOperacion(clave);
      alLeer(r.datos);
      alEscribir(sinLoQueEsperaba(ficha, r.datos));
      setAlCancelar({ clave: "talento.negocio.espera.cancelado", bien: true });
    } finally {
      setOcupado(null);
    }
  }

  return (
    <>
      {alCancelar && !alCancelar.bien ? (
        <AvisoDeError>{texto(alCancelar.clave)}</AvisoDeError>
      ) : null}
      {/* El botón que se tocó ya no está: el foco va a lo que pasó. */}
      <Anuncio conFoco={alCancelar?.bien === true}>
        {alCancelar?.bien ? <AvisoFijo tono="correcto">{texto(alCancelar.clave)}</AvisoFijo> : null}
      </Anuncio>
      <DelEquipo
        ficha={ficha}
        cat={cat}
        cancelando={ocupado === "cancelar"}
        guardando={ocupado === "guardar"}
        alCancelar={() => void cancelar()}
      />
      <Formulario onSubmit={guardar}>
        <Tarjeta titulo={texto("talento.negocio.ficha")} iconoDelTitulo={<IconoMaletin />}>
          <DeDosEnDos>
            <CampoDeTexto
              {...campo("nombre", "talento.negocio.nombre")}
              autoComplete="organization"
            />
            <Selector
              {...campo("giro", "talento.negocio.giro")}
              opciones={[
                { valor: "", texto: texto("talento.negocio.giro_sin_elegir") },
                ...(cat.giros ?? []).map((g) => ({ valor: g.codigo, texto: texto(g.clave) })),
              ]}
            />
            <CampoDeTexto
              {...campo("desdeAnio", "talento.negocio.desde_anio")}
              ayuda={texto("talento.negocio.desde_anio_ayuda")}
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
            />
            <Selector
              {...campo("tamano", "talento.negocio.tamano")}
              opciones={[
                { valor: "", texto: texto("talento.negocio.tamano_sin_decir") },
                ...(cat.tamanos ?? []).map((t) => ({ valor: t.codigo, texto: texto(t.clave) })),
              ]}
            />
          </DeDosEnDos>
          {esDePersona ? (
            <AvisoFijo>{texto("talento.negocio.de_persona")}</AvisoFijo>
          ) : (
            <>
              <AreaDeTexto
                {...campo("frase", "talento.negocio.frase")}
                ayuda={texto("talento.negocio.frase_ayuda")}
                rows={3}
                cuenta={loQueQueda(escrito.frase, ficha.letrasDeLaFrase)}
              />
              <Parrafo tono="suave" icono={<IconoEscudo />}>
                {texto(
                  ficha.loNuevoEspera
                    ? "talento.negocio.lo_nuevo_espera"
                    : "talento.negocio.con_el_primer_aviso",
                )}
              </Parrafo>
            </>
          )}
        </Tarjeta>
        {children}
        {error ? (
          <AvisoDeError>
            {texto(error.clave)}
            {error.hoy ? <LoGuardadoHoy hoy={error.hoy} escrito={escrito} cat={cat} /> : null}
          </AvisoDeError>
        ) : null}
        <Anuncio>{listo ? <AvisoFijo tono="correcto">{texto(listo)}</AvisoFijo> : null}</Anuncio>
        <FilaDeBotones>
          <Boton
            type="submit"
            intent="principal"
            cargando={ocupado === "guardar"}
            disabled={ocupado === "cancelar"}
          >
            {texto(ocupado === "guardar" ? "talento.negocio.guardando" : "talento.negocio.guardar")}
          </Boton>
        </FilaDeBotones>
      </Formulario>
    </>
  );
}

/** La ficha para quien no administra el negocio: lo que se ve hoy, sin campos ni botones. */
function SoloLectura({
  ficha: f,
  cat,
}: {
  readonly ficha: FichaDelNegocio;
  readonly cat: Catalogos;
}) {
  return (
    <Tarjeta titulo={texto("talento.negocio.ficha")} iconoDelTitulo={<IconoMaletin />}>
      {/* Lo que no se llenó no se dice: no es una pregunta para quien solo la lee. */}
      <ListaDeDatos
        datos={[
          { etiqueta: texto("talento.negocio.nombre"), valor: f.nombre },
          {
            etiqueta: texto("talento.negocio.leer.giro"),
            valor: nombreDe(cat.giros ?? [], f.giro),
          },
          {
            etiqueta: texto("talento.negocio.leer.desde_anio"),
            valor: f.desdeAnio === null ? "" : String(f.desdeAnio),
          },
          {
            etiqueta: texto("talento.negocio.leer.tamano"),
            valor: nombreDe(cat.tamanos ?? [], f.tamano),
          },
          { etiqueta: texto("talento.negocio.leer.frase"), valor: f.frase ?? "" },
        ].filter((d) => d.valor !== "")}
      />
      <Parrafo tono="suave">{texto("talento.negocio.solo_quien_administra")}</Parrafo>
    </Tarjeta>
  );
}

/** Cómo figura el RUC y qué hacer. Sin consultar todavía, lo dice. */
const SITUACION = {
  activo_y_habido: { tono: "correcto", texto: "talento.publico.insignia", hacer: null },
  no_habido: {
    tono: "aviso",
    texto: "talento.negocio.ruc.no_activo",
    hacer: "talento.negocio.ruc.no_activo_texto",
  },
  de_baja: {
    tono: "aviso",
    texto: "talento.negocio.ruc.no_activo",
    hacer: "talento.negocio.ruc.no_activo_texto",
  },
  no_existe: {
    tono: "aviso",
    texto: "talento.negocio.ruc.no_existe",
    hacer: "talento.negocio.ruc.no_existe_texto",
  },
  sin_revisar: {
    tono: "espera",
    texto: "talento.negocio.ruc.sin_revisar",
    hacer: "talento.negocio.ruc.sin_revisar_texto",
  },
} as const;

function SuRuc({
  ruc,
  administra,
  sePuedeCorregir,
}: {
  readonly ruc: FichaDelNegocio["ruc"];
  readonly administra: boolean;
  readonly sePuedeCorregir: boolean;
}) {
  const s = SITUACION[ruc.situacion ?? "sin_revisar"];
  const datos = [
    ...(ruc.numero ? [{ etiqueta: texto("talento.negocio.ruc.numero"), valor: ruc.numero }] : []),
    ...(ruc.razonSocial
      ? [{ etiqueta: texto("talento.negocio.ruc.razon_social"), valor: ruc.razonSocial }]
      : []),
  ];
  return (
    <Tarjeta
      titulo={texto("talento.negocio.ruc.titulo")}
      iconoDelTitulo={<IconoEscudo />}
      juntoAlTitulo={<Pastilla tono={s.tono}>{texto(s.texto)}</Pastilla>}
    >
      {s.hacer ? <Parrafo tono="suave">{texto(s.hacer)}</Parrafo> : null}
      {datos.length > 0 ? (
        <DeDosEnDos>
          {datos.map((d) => (
            <ListaDeDatos key={d.valor} datos={[d]} />
          ))}
        </DeDosEnDos>
      ) : null}
      {ruc.numero === null ? (
        <Parrafo tono="suave">{texto("talento.negocio.ruc.solo_quien_administra")}</Parrafo>
      ) : ruc.esDePersona ? (
        <Parrafo tono="suave">{texto("talento.negocio.ruc.lleva_dni")}</Parrafo>
      ) : null}
      {administra && sePuedeCorregir ? (
        <FilaDeBotones>
          <BotonALaPagina to="/corregir-ruc" intent="secundario">
            {texto("talento.cuenta.corregir_ruc")}
          </BotonALaPagina>
        </FilaDeBotones>
      ) : null}
    </Tarjeta>
  );
}

/** Sus locales. Hoy se suman en Su equipo; cuando R20 traiga su pantalla, el enlace lleva ahí. */
function SusLocales({
  locales,
  administra,
}: {
  readonly locales: MiNegocio["locales"];
  readonly administra: boolean;
}) {
  return (
    <Tarjeta titulo={texto("talento.negocio.locales.titulo")} iconoDelTitulo={<IconoPin />}>
      <ListaDeDatos
        datos={locales.map((l) => ({
          etiqueta: l.nombre,
          valor: l.distrito
            ? texto("talento.integrantes.direccion_y_distrito", {
                direccion: l.direccion,
                distrito: l.distrito,
              })
            : l.direccion,
        }))}
      />
      {administra ? (
        <FilaDeBotones>
          <BotonALaPagina to="/negocio/equipo" intent="secundario" icono={<IconoPin />}>
            {texto("talento.negocio.locales.sumar")}
          </BotonALaPagina>
        </FilaDeBotones>
      ) : null}
    </Tarjeta>
  );
}

/** Las reglas de hoy: cada dato, si lo lee quien mira el aviso y si lo lee quien aceptó una entrevista en el local. */
const QUE_SE_VE = (esDePersona: boolean) =>
  esDePersona
    ? ([
        ["talento.negocio.ve.ficha_persona", true, true],
        ["talento.negocio.ve.ruc_persona", true, true],
        ["talento.negocio.ve.responde_persona", true, true],
        ["talento.negocio.ve.distrito", true, true],
        ["talento.negocio.ve.direccion", false, true],
        ["talento.negocio.ve.numero_persona", false, false],
      ] as const)
    : ([
        ["talento.negocio.ve.ficha", true, true],
        ["talento.negocio.ve.ruc", true, true],
        ["talento.negocio.ve.responde", true, true],
        ["talento.negocio.ve.distrito", true, true],
        ["talento.negocio.ve.direccion", false, true],
        ["talento.negocio.ve.numero", false, false],
      ] as const);

function QueVeCadaQuien({ esDePersona }: { readonly esDePersona: boolean }) {
  const loVe = (si: boolean) =>
    si ? (
      <Pastilla tono="correcto" forma="texto">
        {texto("talento.negocio.ve.si")}
      </Pastilla>
    ) : (
      texto("talento.negocio.ve.no")
    );
  return (
    <Tarjeta titulo={texto("talento.negocio.ve.titulo")} iconoDelTitulo={<IconoUsuarios />}>
      <Tabla
        nombre={texto("talento.negocio.ve.tabla")}
        enTarjeta
        columnas={[
          { clave: "dato", titulo: texto("talento.negocio.ve.dato") },
          { clave: "mira", titulo: texto("talento.negocio.ve.quien_mira") },
          { clave: "acepto", titulo: texto("talento.negocio.ve.quien_acepto") },
        ]}
        filas={QUE_SE_VE(esDePersona).map(([dato, mira, acepto]) => ({
          id: dato,
          celdas: { dato: texto(dato), mira: loVe(mira), acepto: loVe(acepto) },
        }))}
      />
    </Tarjeta>
  );
}
