// El registro del negocio (RF-TAL-02), en dos grupos (R36, EX-08): su empresa, con
// el RUC primero, porque lo tiene a la mano, y su primer local, con su dirección
// y su distrito por nombre. Al lado, y en el teléfono antes del botón, cómo lo
// verá quien busca trabajo, que cambia al escribir. La zona horaria no se
// pregunta: es la del país, y solo se elige si el país tiene varias. Si la
// respuesta se pierde, no se sabe si quedó registrado y así se dice. Al tocar
// otra vez, o al volver a la pestaña, si el negocio ya quedó guardado pasa a su
// cuenta, que lo muestra como se guardó. Lo escrito es de una cuenta: si en otra
// pestaña entró otra, no se registra en la suya, y se le dice arriba mientras
// esté en la página. Aquí va también corregir su RUC: lo hace la misma persona,
// casi siempre recién registrada.
import type { AbrirNegocio, CuentaActual, MiNegocio } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/negocio";
import {
  Anuncio,
  Apartado,
  AvisoDeError,
  AvisoFijo,
  Boton,
  CampoDeTexto,
  DosColumnas,
  FilaDeBotones,
  Formulario,
  IconoCandado,
  IconoPin,
  IconoTienda,
  IconoVolver,
  Parrafo,
  Pila,
  Selector,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { operar, pedir, quedoSinSaberse, type Respuesta, SIN_RED } from "../cliente.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { esElMismoRuc, esRucDePersona, paisDelCatalogo, prefijoDeEmpresa, zonas } from "../pais.ts";

const CAMPOS = [
  "ruc",
  "razonSocial",
  "localNombre",
  "direccion",
  "distrito",
  "zonaHoraria",
] as const;
type Campo = (typeof CAMPOS)[number];
type PorCampo = Partial<Record<Campo, string>>;
const OBLIGATORIO = "talento.abrir.errores.obligatorio";
/** Lo que hay que cambiar es el número escrito, no lo demás. */
const RUC_CON_OTRO_NEGOCIO = "identidad.errores.identificador_con_otro_negocio";

/**
 * Lo que se está escribiendo, como lo dirá el aviso (RF-TAL-07): el RUC de una persona no muestra su nombre. En la
 * tarjeta va solo lo que se verá; su rótulo y lo que la explica, fuera.
 */
function VistaPrevia({ ruc = "", razonSocial, distrito }: PorCampo) {
  const persona = texto("talento.publico.negocio_persona");
  const prefijo = prefijoDeEmpresa();
  const seVe = esRucDePersona(ruc, prefijo) ? persona : razonSocial;
  return (
    <>
      <Parrafo tono="rotulo">{texto("talento.abrir.vista")}</Parrafo>
      <Tarjeta>
        <Parrafo tono={seVe ? "destacado" : "porEscribir"}>
          {seVe || texto("talento.abrir.vista_nombre")}
        </Parrafo>
        <Parrafo tono="suave" icono={<IconoPin />}>
          {distrito || texto("talento.abrir.vista_distrito")}
        </Parrafo>
      </Tarjeta>
      <Parrafo tono="suave" icono={<IconoCandado />}>
        {texto("talento.abrir.texto")}
      </Parrafo>
      {prefijo ? (
        <Parrafo tono="suave">{texto("talento.abrir.vista_persona", { prefijo, persona })}</Parrafo>
      ) : null}
    </>
  );
}

/** El negocio en que está su sesión, y si es el de ese RUC: entonces ya quedó registrado en un intento anterior. */
async function suNegocio(ruc: string) {
  const r = await pedir<MiNegocio>("/api/negocio", { sinCache: true });
  const esEse = r.ok && esElMismoRuc(ruc, r.datos?.empresa?.identificadorTributario ?? "");
  return { r, esEse };
}

/** Cada cuenta, su formulario, como en Mi perfil: si en otra pestaña entró otra, nada de la anterior queda en la pantalla. */
export function Registro({ cuenta }: { readonly cuenta: CuentaActual }) {
  const [primera] = useState(cuenta.id);
  return <SuRegistro key={cuenta.id} cuenta={cuenta} entroOtra={cuenta.id !== primera} />;
}

function SuRegistro({ cuenta, entroOtra }: { cuenta: CuentaActual; entroOtra: boolean }) {
  const router = useRouter();
  const { elegida, opciones } = useMemo(zonas, []);
  // El error de cada campo sale junto a él, también el que el servidor da para el RUC (R29); el resto, abajo.
  const [errores, setErrores] = useState<PorCampo>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [escrito, setEscrito] = useState<PorCampo>({});
  // El RUC de lo que se envió y no quedó registrado, o no se sabe, y en qué negocio estaba su sesión.
  const [enviado, setEnviado] = useState<{ ruc: string; negocio: string | null } | null>(null);
  const { negocioActivo } = cuenta;
  // Al volver a la pestaña su sesión está en otro negocio: si es el que se envió, sí se había registrado.
  useEffect(() => {
    if (!enviado || enviado.negocio === negocioActivo) return;
    let sigue = true;
    void suNegocio(enviado.ruc).then(({ esEse }) => {
      if (esEse && sigue) void router.navigate({ to: "/cuenta" });
    });
    return () => {
      sigue = false;
    };
  }, [enviado, negocioActivo, router]);

  /** La vista previa sigue lo escrito, y lo que se corrige deja de decirse: el error de su campo y el de abajo. */
  function alEscribir(e: FormEvent<HTMLFormElement>) {
    const { name, value } = e.target as HTMLInputElement;
    setEscrito((antes) => ({ ...antes, [name]: value.trim() }));
    setErrores((antes) => ({ ...antes, [name]: undefined }));
    setError(null);
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    // Con una sola zona en el país, no hay qué elegir: va la del país.
    const valor = (c: Campo) =>
      c === "zonaHoraria" && opciones.length <= 1 ? elegida : String(datos.get(c) ?? "").trim();
    const vacios = CAMPOS.filter((c) => valor(c) === "");
    // Lo que falta o no pasa se marca en su campo, y Formulario lleva el foco al primero: a 375 px queda
    // fuera de la vista.
    setErrores(Object.fromEntries(vacios.map((c) => [c, OBLIGATORIO])));
    setError(null);
    if (vacios.length > 0) return;
    const cuerpo: Omit<AbrirNegocio, "opId"> = {
      nombre: valor("razonSocial"),
      empresa: { identificadorTributario: valor("ruc"), paisCodigo: paisDelCatalogo() },
      local: {
        nombre: valor("localNombre"),
        direccion: valor("direccion"),
        distrito: valor("distrito"),
        zonaHoraria: valor("zonaHoraria"),
      },
    };
    setEnviando(true);
    setEnviado(null);
    const quien = await pedir<CuentaActual>("/api/cuenta", { sinCache: true });
    const quienEs = quien.ok ? quien.datos?.id : undefined;
    // En otra pestaña entró otra cuenta: esto no se registra en la suya. Se lee otra vez, sin nada de lo leído para la
    // primera (como en al-volver.ts), y la pantalla pasa a ser de esa cuenta y lo dice.
    if (quienEs && quienEs !== cuenta.id) {
      router.clearCache();
      await router.invalidate({ sync: true });
      return setEnviando(false);
    }
    // Sin saber quién mira no se envía nada: ni sin conexión, ni si contestó otra cosa, como un wifi que pide entrar.
    const noSeEnvio = quien.ok ? ({ ok: false, estado: 0, clave: SIN_RED } as const) : quien;
    let r: Respuesta<unknown> = quienEs
      ? await operar("abrir-negocio", "/api/negocios", { cuerpo })
      : noSeEnvio;
    // Un 409 no dice de quién es el negocio que frena, y puede ser el suyo: se guardó en un intento anterior y no
    // le llegó la respuesta. Si lo es, ya está registrado. Si lo frena el RUC y no se pudo preguntar, dice eso y no
    // que es de otro. Solo se sabe el RUC del negocio en que está: lo que falta para los demás está en las
    // «Aclaraciones» de R36.
    if (!r.ok && r.estado === 409) {
      const suyo = await suNegocio(valor("ruc"));
      const noSeSabe = !suyo.r.ok && suyo.r.estado !== 404 && r.clave === RUC_CON_OTRO_NEGOCIO;
      if (suyo.esEse || noSeSabe) r = suyo.r;
    }
    if (r.ok) {
      // La sesión pasó al nuevo: si ya tenía otro negocio, lo leído de ese no vuelve a la vista (como en al-volver.ts).
      router.clearCache();
      await router.invalidate();
      await router.navigate({ to: "/cuenta" });
      return;
    }
    setEnviando(false);
    setEnviado({ ruc: valor("ruc"), negocio: negocioActivo });
    if (r.estado === 401) await router.navigate({ to: "/entrar" });
    // El servidor revisó el RUC y no pasó: el error va junto al campo, para que la persona lo corrija sin buscar.
    else if (r.estado === 422 && r.detalle?.includes("ruc")) setErrores({ ruc: r.clave });
    else setError(quedoSinSaberse(r) ? "talento.abrir.errores.sin_red" : r.clave);
  }

  /** Lo que todo campo lleva: su rótulo, su ayuda y su error. */
  const comunes = (name: Campo, etiqueta: string, ayuda: string) => ({
    name,
    etiqueta: texto(etiqueta),
    ayuda: texto(ayuda),
    error: errores[name] && texto(errores[name]),
  });
  const campos = (
    <>
      {/* No es un error que se corrige escribiendo: quien no lo lee registra su negocio en la cuenta de otra persona.
          Por eso no se borra, y recibe el foco, que se quedó sin el campo donde estaba. */}
      {entroOtra ? (
        <Anuncio conFoco>
          <AvisoFijo tono="aviso">{texto("talento.abrir.errores.otra_cuenta")}</AvisoFijo>
        </Anuncio>
      ) : null}
      <Parrafo icono={<IconoTienda />}>{texto("talento.abrir.un_local")}</Parrafo>
      <Apartado titulo={texto("talento.abrir.su_empresa")}>
        <Pila espacio="grande">
          <CampoDeTexto
            {...comunes("ruc", "talento.abrir.ruc", "talento.abrir.ruc_ayuda")}
            medida="identificador"
            inputMode="numeric"
            autoComplete="off"
            maxLength={40}
          />
          <CampoDeTexto
            {...comunes(
              "razonSocial",
              "talento.abrir.razon_social",
              "talento.abrir.razon_social_ayuda",
            )}
            autoComplete="organization"
            maxLength={200}
          />
        </Pila>
      </Apartado>
      <Apartado titulo={texto("talento.abrir.su_primer_local")}>
        <Pila espacio="grande">
          <CampoDeTexto
            {...comunes(
              "localNombre",
              "talento.abrir.local_nombre",
              "talento.abrir.local_nombre_ayuda",
            )}
            defaultValue={texto("talento.abrir.local_nombre_sugerido")}
            maxLength={200}
          />
          <CampoDeTexto
            {...comunes("direccion", "talento.abrir.direccion", "talento.abrir.direccion_ayuda")}
            autoComplete="street-address"
            maxLength={200}
          />
          <CampoDeTexto
            {...comunes("distrito", "talento.abrir.distrito", "talento.abrir.distrito_ayuda")}
            autoComplete="address-level3"
            maxLength={200}
          />
          {opciones.length > 1 ? (
            <Selector
              {...comunes(
                "zonaHoraria",
                "talento.abrir.zona_horaria",
                "talento.abrir.zona_horaria_ayuda",
              )}
              opciones={opciones}
              defaultValue={elegida}
            />
          ) : null}
        </Pila>
      </Apartado>
    </>
  );

  return (
    <Formulario onSubmit={enviar} onChange={alEscribir}>
      <DosColumnas
        espacio="grande"
        arriba={campos}
        lado={<VistaPrevia {...escrito} />}
        nombreDelLado={texto("talento.abrir.vista")}
      >
        {Object.values(errores).includes(OBLIGATORIO) ? (
          <AvisoDeError>{texto("talento.abrir.errores.faltan")}</AvisoDeError>
        ) : null}
        {error ? <AvisoDeError>{texto(error)}</AvisoDeError> : null}
        <FilaDeBotones>
          <Boton type="submit" intent="principal" cargando={enviando}>
            {texto(enviando ? "talento.abrir.enviando" : "talento.abrir.enviar")}
          </Boton>
        </FilaDeBotones>
      </DosColumnas>
    </Formulario>
  );
}

/**
 * Corregir mi RUC (R29): un campo, con el RUC de hoy a la vista. El error del RUC sale junto a él, como al registrar,
 * también si ya tiene otro negocio.
 */
export function Corregir({ actual }: { readonly actual: string }) {
  const router = useRouter();
  const [falta, setFalta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorDelRuc, setErrorDelRuc] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ruc = String(new FormData(e.currentTarget).get("ruc") ?? "").trim();
    // Al campo marcado lo enfoca Formulario.
    setFalta(ruc === "");
    setError(null);
    setErrorDelRuc(null);
    if (ruc === "") return;
    setEnviando(true);
    const r = await operar("corregir-ruc", "/api/negocio/identificador", {
      cuerpo: { visto: actual, identificadorTributario: ruc },
    });
    if (r.ok) {
      await router.invalidate();
      await router.navigate({ to: "/negocio" });
      return;
    }
    setEnviando(false);
    if (r.estado === 401) await router.navigate({ to: "/entrar" });
    else if (r.detalle?.includes("ruc") || r.clave === RUC_CON_OTRO_NEGOCIO)
      setErrorDelRuc(r.clave);
    // Igual que al registrar: si la respuesta se perdió, no se sabe si se cambió.
    else setError(quedoSinSaberse(r) ? "talento.corregir_ruc.sin_red" : r.clave);
  }

  return (
    <Tarjeta>
      <Titulo>{texto("talento.corregir_ruc.titulo")}</Titulo>
      <Parrafo>{texto("talento.corregir_ruc.texto", { ruc: actual })}</Parrafo>
      <Formulario onSubmit={enviar}>
        <CampoDeTexto
          name="ruc"
          etiqueta={texto("talento.corregir_ruc.campo")}
          ayuda={texto("talento.abrir.ruc_ayuda")}
          error={
            falta
              ? texto("talento.abrir.errores.obligatorio")
              : errorDelRuc
                ? texto(errorDelRuc)
                : undefined
          }
          inputMode="numeric"
          autoComplete="off"
          medida="identificador"
          maxLength={40}
          onChange={() => {
            setFalta(false);
            setErrorDelRuc(null);
          }}
        />
        {error ? <AvisoDeError>{texto(error)}</AvisoDeError> : null}
        <Boton type="submit" intent="principal" ancho="completo" cargando={enviando}>
          {texto(enviando ? "talento.corregir_ruc.guardando" : "talento.corregir_ruc.guardar")}
        </Boton>
      </Formulario>
      <BotonALaPagina to="/cuenta" intent="discreto" icono={<IconoVolver />}>
        {texto("talento.abrir.volver")}
      </BotonALaPagina>
    </Tarjeta>
  );
}
