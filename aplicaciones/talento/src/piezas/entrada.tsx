// Entrar a Talento (RF-TAL-01 y RF-TAL-55): con Google o con el correo y un código, en tres pasos. El correo, el código
// que le llegó y, solo la primera vez, su nombre. Es una sola pieza para Entrar, «Para negocios» y la invitación: cada
// una pone lo que va alrededor del primer paso, y los otros dos ocupan la tarjeta.
//
// Con el correo apagado es la entrada de siempre, solo con Google. Dentro de Facebook o Instagram, donde Google no deja
// entrar, el correo va solo.
//
// El código pendiente lo recuerda el servidor con una cookie: si el celular cierra la página mientras la persona lee su
// correo, al volver abre en el paso del código. Aquí solo vive lo que se está escribiendo.
import type { EntradaConCorreo } from "@coddvisor/identidad/contratos";
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import {
  correoCompleto,
  LARGO_DEL_CORREO,
  LARGO_DEL_NOMBRE,
} from "@coddvisor/identidad/contratos/valores";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  AvisoDeError,
  Boton,
  BotonDeGoogle,
  CampoDeCodigo,
  CampoDeTexto,
  FilaDeBotones,
  Formulario,
  Parrafo,
  Resaltado,
  Separador,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { entrarConGoogle } from "../cliente.ts";
import { correoQueQuiso } from "../correo-mal-escrito.ts";
import {
  comprobarCodigo,
  decirNombre,
  escritoEnLaEntrada,
  pedirCodigo,
  comoSeEntra as preguntarComoSeEntra,
  reloj,
} from "../entrada.ts";
import { type Fallo, textoDelFallo } from "../fallo.ts";
import { esNavegadorDeOtraApp } from "../navegador-de-otra-app.ts";
import type { Regreso } from "../regreso.ts";
import { EntradaDesdeOtraApp } from "./entrada-desde-otra-app.tsx";

const PIDE_CODIGO = "identidad.entrar.errores.google_no_asegura";
const NO_SALIO = "identidad.codigo.errores.no_salio";
const ESPERA = "identidad.codigo.errores.espera";
const TOPE = "identidad.codigo.errores.tope";

/** Lo mismo, sin mandar a entrar con Google a quien no puede. */
const SIN_GOOGLE: Readonly<Record<string, string>> = {
  [NO_SALIO]: "talento.entrar.no_salio_en_otra_app",
  [TOPE]: "talento.entrar.tope_en_otra_app",
};

/** Un código que se pidió: a qué correo fue, y cómo es. */
interface Pedido {
  readonly correo: string;
  readonly cifras: number;
  readonly minutos: number;
  /** Desde cuándo se puede pedir otro. */
  readonly otroDesde: number;
  /** Por qué ya no sirve, en palabras, si se supo: lo que toca es pedir otro. */
  readonly muerto?: string | undefined;
}

const PASO_EL_TIEMPO = "talento.entrar.paso_el_tiempo";
/** Marca el lugar del correo en la frase del catálogo, para resaltarlo. */
const AQUI_VA_EL_CORREO = "\n";

/** Los segundos que faltan para una hora, mientras se ve la pantalla. */
function useLoQueFalta(hasta: number): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const mirar = () => {
      setAhora(Date.now());
      if (Date.now() >= hasta) clearInterval(cada);
    };
    const cada = setInterval(mirar, 1000);
    mirar();
    return () => clearInterval(cada);
  }, [hasta]);
  return Math.max(0, Math.ceil((hasta - ahora) / 1000));
}

const enSegundos = (segundos: number) => Date.now() + segundos * 1000;

export function Entrada({
  comoSeEntra: { conCorreo, pendiente },
  regreso,
  errorDeVuelta,
  otraApp,
  children,
}: {
  /** Lo que respondió el servidor antes de dibujar. */
  comoSeEntra: EntradaConCorreo;
  /** A dónde vuelve quien entra, y a dónde si Google falla (regreso.ts). */
  regreso: Regreso;
  /** El error con que volvió Google. */
  errorDeVuelta?: string | undefined;
  /** El enlace para quien está dentro de otra aplicación y el correo está apagado. */
  otraApp: { readonly camino: string; readonly nota?: string };
  /** Lo que envuelve al primer paso: la tarjeta de cada página. */
  children: (formas: ReactNode) => ReactNode;
}) {
  // Quien vuelve de Google con un error lo lee en el primer paso, aunque tenga un código pendiente.
  const [paso, setPaso] = useState<"correo" | "codigo" | "nombre">(
    pendiente && errorDeVuelta === undefined ? pendiente.falta : "correo",
  );
  const [pedido, setPedido] = useState<Pedido | null>(() =>
    pendiente && conCorreo
      ? { ...conCorreo, correo: pendiente.correo, otroDesde: enSegundos(pendiente.segundos) }
      : null,
  );
  /** Lo que el paso al que se llega tiene que decir. */
  const [traido, setTraido] = useState<Fallo | null>(null);
  const [cambioDePaso, setCambioDePaso] = useState(false);

  function ir(a: typeof paso, conFallo: Fallo | null = null) {
    setTraido(conFallo);
    setCambioDePaso(true);
    setPaso(a);
    window.scrollTo(0, 0);
  }
  // Como la vuelta de Google: la página nace de nuevo, y nada de quien no había entrado queda en la memoria.
  const entro = () => {
    window.location.replace(regreso.volverA);
    return new Promise<void>(() => {});
  };

  if (conCorreo && pedido && paso === "codigo")
    return (
      <Tarjeta>
        <PasoDelCodigo
          pedido={pedido}
          alPedirOtro={setPedido}
          traido={traido}
          alEntrar={entro}
          alFaltarElNombre={() => ir("nombre")}
          alVolver={(f) => {
            escritoEnLaEntrada.correo = pedido.correo;
            ir("correo", f);
          }}
        />
      </Tarjeta>
    );
  if (conCorreo && pedido && paso === "nombre")
    return (
      <Tarjeta>
        <PasoDelNombre
          correo={pedido.correo}
          alEntrar={entro}
          alVolver={(f) => {
            escritoEnLaEntrada.correo = pedido.correo;
            ir("correo", f);
          }}
        />
      </Tarjeta>
    );

  const vuelta = errorDeVuelta === undefined ? null : claveDelErrorAlEntrar(errorDeVuelta);
  if (!conCorreo)
    return children(
      <>
        <EntradaDesdeOtraApp {...otraApp} />
        <ConGoogle
          regreso={regreso}
          error={vuelta === PIDE_CODIGO ? "talento.entrar.google_no_asegura_sin_correo" : vuelta}
        />
      </>,
    );

  const sinGoogle = esNavegadorDeOtraApp(navigator.userAgent);
  const correo = (
    <PasoDelCorreo
      cifras={conCorreo.cifras}
      pedido={pedido}
      sinGoogle={sinGoogle}
      traido={traido ?? (sinGoogle && vuelta ? { clave: vuelta } : null)}
      conFoco={cambioDePaso || vuelta === PIDE_CODIGO}
      alPedir={(p) => {
        setPedido(p);
        ir("codigo");
      }}
      alTenerUno={(p, f) => {
        setPedido(p);
        ir("codigo", p.muerto === undefined ? f : null);
      }}
    />
  );
  return children(
    sinGoogle ? (
      <>
        {correo}
        <Parrafo tono="suave">{texto("talento.entrar.google_desde_otra_app")}</Parrafo>
      </>
    ) : (
      <>
        <ConGoogle regreso={regreso} error={cambioDePaso ? null : vuelta} />
        <Separador>{texto("talento.entrar.o_con_correo")}</Separador>
        {correo}
      </>
    ),
  );
}

/** El botón de Google, con su error en palabras del dueño (EX-04): el mismo botón deja reintentar. */
function ConGoogle({ regreso, error }: { regreso: Regreso; error: string | null }) {
  const [clave, setClave] = useState(error);
  async function irAGoogle() {
    setClave(null);
    setClave(await entrarConGoogle(regreso));
  }
  return (
    <>
      {clave ? <AvisoDeError>{texto(clave)}</AvisoDeError> : null}
      <BotonDeGoogle alTocar={irAGoogle}>{texto("talento.entrar.boton")}</BotonDeGoogle>
    </>
  );
}

function PasoDelCorreo({
  cifras,
  pedido,
  sinGoogle,
  traido,
  conFoco,
  alPedir,
  alTenerUno,
}: {
  cifras: number;
  pedido: Pedido | null;
  sinGoogle: boolean;
  traido: Fallo | null;
  conFoco: boolean;
  alPedir: (pedido: Pedido) => void;
  /** Ya tiene un código recién enviado a ese correo: no hace falta otro. */
  alTenerUno: (pedido: Pedido, f: Fallo) => void;
}) {
  const [escrito, setEscrito] = useState(escritoEnLaEntrada.correo);
  const [malo, setMalo] = useState<string | null>(null);
  const [fallo, setFallo] = useState(traido);
  const [enviando, setEnviando] = useState(false);
  const enCurso = useRef(false);
  const preguntado = useRef("");
  const sugerencia = useRef<HTMLButtonElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const quiso = correoQueQuiso(escrito);

  function escribir(valor: string) {
    escritoEnLaEntrada.correo = valor;
    setEscrito(valor);
    setMalo(null);
  }

  /**
   * El código que ya salió a ese correo desde este navegador. Si la persona cambió de lado mientras se enviaba, o el
   * correo tardó en responder, esta página no lo sabe, pero el servidor sí.
   */
  async function elQueTiene(correo: string): Promise<Pedido | null> {
    if (pedido?.correo === correo) return pedido;
    const { conCorreo, pendiente } = await preguntarComoSeEntra();
    return conCorreo && pendiente?.correo === correo && pendiente.falta === "codigo"
      ? { ...conCorreo, correo, otroDesde: enSegundos(pendiente.segundos) }
      : null;
  }

  async function enviar() {
    if (enCurso.current) return;
    setFallo(null);
    if (escrito.trim() === "") return setMalo("talento.entrar.correo_vacio");
    const correo = correoCompleto(escrito);
    if (correo === null) return setMalo("identidad.codigo.errores.correo_incompleto");
    // Lo que parece mal escrito se pregunta una sola vez: el segundo toque lo envía como está.
    if (quiso !== null && preguntado.current !== correo) {
      preguntado.current = correo;
      // Con el anillo a la vista aunque se haya tocado con el dedo: si no, parece que el botón no hizo nada.
      sugerencia.current?.focus({ focusVisible: true } as FocusOptions);
      return;
    }
    enCurso.current = true;
    setEnviando(true);
    const r = await pedirCodigo(correo);
    const tiene = !r.ok && r.clave === ESPERA ? await elQueTiene(correo) : null;
    enCurso.current = false;
    setEnviando(false);
    if (r.ok) {
      const { cifras, minutos, segundos } = r.datos;
      return alPedir({ correo, cifras, minutos, otroDesde: enSegundos(segundos) });
    }
    if (tiene) return alTenerUno(tiene, r);
    setFallo(r);
  }

  return (
    <Formulario
      onSubmit={(e) => {
        e.preventDefault();
        void enviar();
      }}
    >
      {/* Arriba del campo y a la vista: quien vuelve del código tiene que leer por qué. */}
      {fallo ? (
        <AvisoDeError aLaVista>{textoDelFallo(paraQuienEs(fallo, sinGoogle))}</AvisoDeError>
      ) : null}
      <CampoDeTexto
        ref={campo}
        name="email"
        type="email"
        etiqueta={texto("talento.entrar.correo")}
        ayuda={texto("talento.entrar.correo_ayuda", { cifras: String(cifras) })}
        error={malo ? texto(malo) : undefined}
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="send"
        maxLength={LARGO_DEL_CORREO}
        autoFocus={conFoco}
        value={escrito}
        onChange={(e) => escribir(e.target.value)}
      />
      {/* Se ve mientras escribe, no al salir del campo: así el botón no se mueve bajo el dedo. */}
      <Anuncio>
        {quiso ? (
          <Boton
            ref={sugerencia}
            intent="enlace"
            onClick={() => {
              escribir(quiso);
              campo.current?.focus();
            }}
          >
            {texto("talento.entrar.quiso_escribir", { correo: quiso })}
          </Boton>
        ) : null}
      </Anuncio>
      <Boton type="submit" intent="principal" ancho="completo" cargando={enviando}>
        {texto(enviando ? "talento.entrar.enviando" : "talento.entrar.enviar_codigo")}
      </Boton>
    </Formulario>
  );
}

const paraQuienEs = (f: Fallo, sinGoogle: boolean): Fallo =>
  sinGoogle ? { ...f, clave: SIN_GOOGLE[f.clave] ?? f.clave } : f;

function PasoDelCodigo({
  pedido,
  alPedirOtro,
  traido,
  alEntrar,
  alFaltarElNombre,
  alVolver,
}: {
  pedido: Pedido;
  alPedirOtro: (pedido: Pedido) => void;
  traido: Fallo | null;
  alEntrar: () => Promise<void>;
  alFaltarElNombre: () => void;
  /** A pedir el correo otra vez, con lo que haya que decir. */
  alVolver: (f: Fallo | null) => void;
}) {
  const { correo, cifras, minutos, otroDesde } = pedido;
  /** El código ya no sirve: lo que toca es pedir otro, y ese pasa a ser el botón. */
  const muerto = pedido.muerto !== undefined;
  const [codigo, setCodigo] = useState("");
  const [malo, setMalo] = useState<string | null>(pedido.muerto ?? null);
  /** Lo que se dice de pedir otro: que salió, que hay que esperar o que no se pudo. */
  const [dicho, setDicho] = useState<string | null>(traido && textoDelFallo(traido));
  const [fallo, setFallo] = useState<string | null>(null);
  const [haciendo, setHaciendo] = useState<"revisar" | "pedir" | null>(null);
  const enCurso = useRef(false);
  /** El último que no valió: escribirlo otra vez no gasta un intento. */
  const rechazado = useRef<{ readonly codigo: string; readonly dice: string } | null>(null);
  const forma = useRef<HTMLFormElement>(null);
  const [vez, setVez] = useState(0);
  const faltan = useLoQueFalta(otroDesde);
  const espera =
    faltan > 0 ? texto("talento.entrar.otro_en", { tiempo: reloj(faltan) }) : undefined;

  // Al sexto número se envía solo, por el mismo camino que el botón: así el error también se lee en voz alta.
  useEffect(() => {
    if (codigo.length === cifras) forma.current?.requestSubmit();
  }, [codigo, cifras]);

  async function comprobar() {
    if (enCurso.current) return;
    if (codigo.length < cifras)
      return setMalo(texto("talento.entrar.codigo_corto", { cifras: String(cifras) }));
    if (rechazado.current?.codigo === codigo) return setMalo(rechazado.current.dice);
    enCurso.current = true;
    setHaciendo("revisar");
    setFallo(null);
    const r = await comprobarCodigo(codigo);
    if (r.ok && r.datos.falta === null) return alEntrar();
    enCurso.current = false;
    setHaciendo(null);
    if (r.ok) return alFaltarElNombre();
    // Sin invitación o suspendida: con este código ya no hay nada que hacer.
    if (r.estado === 403) return alVolver(r);
    const dice = textoDelFallo(r);
    if (r.estado === 400 || r.estado === 410) rechazado.current = { codigo, dice };
    if (r.estado === 410) alPedirOtro({ ...pedido, muerto: dice });
    setMalo(dice);
  }

  async function pedirOtro() {
    if (enCurso.current) return;
    enCurso.current = true;
    setHaciendo("pedir");
    setFallo(null);
    setDicho(null);
    const r = await pedirCodigo(correo);
    enCurso.current = false;
    setHaciendo(null);
    if (r.ok) {
      const { segundos, ...como } = r.datos;
      alPedirOtro({ correo, ...como, otroDesde: enSegundos(segundos) });
      rechazado.current = null;
      setCodigo("");
      setMalo(null);
      setDicho(texto("talento.entrar.otro_enviado"));
      // El campo nace otra vez, vacío y con el foco.
      return setVez((v) => v + 1);
    }
    if (r.clave === ESPERA || r.clave === TOPE)
      alPedirOtro({ ...pedido, otroDesde: enSegundos(Number(r.detalle?.[0] ?? 0)) });
    // Aquí no está el botón de Google: no se manda a tocarlo.
    const dice = textoDelFallo(paraQuienEs(r, true));
    setFallo(dice);
    // No salió, y el anterior ya quedó reemplazado. El enlace que se tocó se va: el foco pasa al campo.
    if (r.clave === NO_SALIO) {
      alPedirOtro({ ...pedido, muerto: "" });
      setVez((v) => v + 1);
    }
  }

  const pidiendo = haciendo === "pedir";
  // El texto sale entero del catálogo: aquí solo se resalta el correo, esté donde esté en la frase.
  const [antesDelCorreo, despuesDelCorreo] = texto("talento.entrar.codigo_texto", {
    cifras: String(cifras),
    correo: AQUI_VA_EL_CORREO,
  }).split(AQUI_VA_EL_CORREO);
  return (
    <>
      <Titulo>{texto("talento.entrar.codigo_titulo")}</Titulo>
      <Parrafo tono="bajada">
        {antesDelCorreo}
        <Resaltado>{correo}</Resaltado>
        {despuesDelCorreo}
      </Parrafo>
      <Anuncio>{dicho ? <Parrafo>{dicho}</Parrafo> : null}</Anuncio>
      <Formulario
        ref={forma}
        onSubmit={(e) => {
          e.preventDefault();
          void comprobar();
        }}
      >
        <CampoDeCodigo
          key={vez}
          etiqueta={texto("talento.entrar.codigo")}
          ayuda={
            muerto ? undefined : texto("talento.entrar.codigo_ayuda", { minutos: String(minutos) })
          }
          error={malo ?? undefined}
          cifras={cifras}
          valor={codigo}
          alCambiar={(v) => {
            // Mientras se revisa, lo escrito es lo que se está revisando.
            if (haciendo === "revisar") return;
            setCodigo(v);
            setMalo(null);
            // Escribe otro, el último que le llegó: vuelve el botón de entrar.
            if (muerto) alPedirOtro({ ...pedido, muerto: undefined });
          }}
          autoFocus
        />
        {fallo ? <AvisoDeError>{fallo}</AvisoDeError> : null}
        {muerto ? (
          <Boton
            intent="principal"
            ancho="completo"
            cargando={pidiendo}
            espera={pidiendo ? undefined : espera}
            onClick={() => void pedirOtro()}
          >
            {texto(pidiendo ? "talento.entrar.enviando" : "talento.entrar.otro_codigo")}
          </Boton>
        ) : (
          <Boton
            type="submit"
            intent="principal"
            ancho="completo"
            cargando={haciendo === "revisar"}
          >
            {texto(haciendo === "revisar" ? "talento.entrar.revisando" : "talento.entrar.entrar")}
          </Boton>
        )}
      </Formulario>
      <FilaDeBotones>
        {muerto ? null : (
          <Boton
            intent="enlace"
            cargando={pidiendo}
            espera={pidiendo ? undefined : espera}
            onClick={() => void pedirOtro()}
          >
            {texto(pidiendo ? "talento.entrar.enviando" : "talento.entrar.otro_codigo")}
          </Boton>
        )}
        <Boton intent="enlace" onClick={() => alVolver(null)}>
          {texto("talento.entrar.otro_correo")}
        </Boton>
      </FilaDeBotones>
    </>
  );
}

function PasoDelNombre({
  correo,
  alEntrar,
  alVolver,
}: {
  correo: string;
  alEntrar: () => Promise<void>;
  alVolver: (f: Fallo | null) => void;
}) {
  const [nombre, setNombre] = useState(escritoEnLaEntrada.nombre);
  const [malo, setMalo] = useState<string | null>(null);
  const [fallo, setFallo] = useState<Fallo | null>(null);
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);

  async function seguir() {
    if (enCurso.current) return;
    setFallo(null);
    if (nombre.trim() === "") return setMalo("identidad.codigo.errores.sin_nombre");
    enCurso.current = true;
    setGuardando(true);
    const r = await decirNombre(nombre);
    if (r.ok) return alEntrar();
    enCurso.current = false;
    setGuardando(false);
    // Pasó el tiempo, o la cuenta ya no puede nacer: se empieza otra vez, y el nombre espera escrito.
    if (r.estado === 410) return alVolver({ clave: PASO_EL_TIEMPO });
    if (r.estado === 403) return alVolver(r);
    if (r.clave === "identidad.codigo.errores.sin_nombre") return setMalo(r.clave);
    setFallo(r);
  }

  return (
    <>
      <Titulo>{texto("talento.entrar.nombre_titulo")}</Titulo>
      <Parrafo tono="bajada">{texto("talento.entrar.nombre_texto")}</Parrafo>
      <Parrafo tono="suave">{texto("talento.entrar.nombre_con", { correo })}</Parrafo>
      <Formulario
        onSubmit={(e) => {
          e.preventDefault();
          void seguir();
        }}
      >
        <CampoDeTexto
          name="name"
          etiqueta={texto("talento.entrar.nombre")}
          error={malo ? texto(malo) : undefined}
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="go"
          maxLength={LARGO_DEL_NOMBRE}
          autoFocus
          value={nombre}
          onChange={(e) => {
            escritoEnLaEntrada.nombre = e.target.value;
            setNombre(e.target.value);
            setMalo(null);
          }}
        />
        {fallo ? <AvisoDeError>{textoDelFallo(fallo)}</AvisoDeError> : null}
        <Boton type="submit" intent="principal" ancho="completo" cargando={guardando}>
          {texto("talento.entrar.seguir")}
        </Boton>
      </Formulario>
      <FilaDeBotones>
        <Boton intent="enlace" onClick={() => alVolver(null)}>
          {texto("talento.entrar.otro_correo")}
        </Boton>
      </FilaDeBotones>
    </>
  );
}
