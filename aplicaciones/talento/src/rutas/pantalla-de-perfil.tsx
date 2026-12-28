// La pantalla de Mi perfil (RF-TAL-08): lo que ven los negocios cuando la persona postula.
// Con el armado de la maqueta (R12, T57): una tarjeta por sección y, al lado
// en la computadora y debajo en el teléfono, «Así le ven los negocios», lo que
// falta para postular y «Guardar». Lo de al lado sale de lo que la persona
// escribe, sin guardar: todo lo que va en la copia que lee el negocio
// (RF-TAL-10), y nunca su fecha de nacimiento ni su celular, que no van en
// ella. Lo demás de la maqueta (estudios, horarios, documentos, el CV)
// necesita datos que el servidor no guarda: queda fuera.
// Se guarda a medias; postular lo pide completo (nombre, fecha de nacimiento,
// distrito y celular). Lleva la versión que se vio: si cambió por otro lado, no
// la pisa; relee, deja lo escrito sobre lo último y pide guardar otra vez
// (perfil-escrito.ts). Si llegó desde un aviso, al completarlo vuelve a él.
// Lo escrito es de una cuenta: si en otra pestaña entró otra, no se guarda en
// su perfil ni se le muestra.
// Lo escrito no se pierde al salir y volver (EX-12): queda un borrador en la
// memoria de la página mientras dure, nunca en el navegador (son datos
// personales). Se borra al guardar, al salir de la cuenta y al olvidarla
// (mi-perfil.ts). Baja aparte: la ruta y lo que carga están en perfil.tsx
// (RF-TAL-27).
import type {
  MiPerfil,
  Perfil,
  PerfilGuardado,
  PerfilParaGuardar,
} from "@coddvisor/empleo/contratos";
import { CELULAR, LIMITES_DEL_PERFIL } from "@coddvisor/empleo/contratos/valores";
import { texto } from "@coddvisor/textos";
import {
  Anuncio,
  AreaDeTexto,
  AvisoDeError,
  AvisoFijo,
  Boton,
  CampoDeTexto,
  DosColumnas,
  Encabezado,
  Formulario,
  GrupoDeCasillas,
  Iniciales,
  ListaDeDatos,
  Parrafo,
  Tarjeta,
} from "@coddvisor/ui-web";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { Fragment, useEffect, useState } from "react";
import { alVolverALaPestana } from "../al-volver.ts";
import { operar, pedir } from "../cliente.ts";
import { EnlaceALaPagina } from "../enlaces.ts";
import { lista } from "../formato.ts";
import {
  CAMPOS,
  type EnElServidor,
  elBorrador,
  type Formulado,
  guardarBorrador,
  miPerfil,
  olvidarBorrador,
  PARA_POSTULAR,
  quienEntro,
} from "../mi-perfil.ts";
import { sinGuardar, sobreLoUltimo } from "../perfil-escrito.ts";
import { conAviso } from "../regreso.ts";

const ruta = getRouteApi("/perfil");

/** Cómo se nombra al lado cada dato que postular pide, cuando falta. */
const CLAVE_DE_LO_QUE_FALTA = {
  nombre: "talento.perfil.falta_nombre",
  fechaNacimiento: "talento.perfil.falta_fecha_nacimiento",
  distrito: "talento.perfil.falta_distrito",
  celular: "talento.perfil.falta_celular",
} as const satisfies Record<(typeof PARA_POSTULAR)[number], string>;

/** El celular como lo escribe la persona («987 654 321», «+51-987…»), solo con números. */
const celular = (v: string) => v.replace(/[\s\-().]/g, "");
const vacioANull = (v: string) => (v.trim() === "" ? null : v.trim());

function leerFormulario(form: HTMLFormElement, version: number | null): Formulado {
  const f = new FormData(form);
  const valores = Object.fromEntries(CAMPOS.map((c) => [c, String(f.get(c) ?? "")])) as Record<
    (typeof CAMPOS)[number],
    string
  >;
  return { version, valores, oficios: f.getAll("oficios").map(String) };
}

function desdeElPerfil(p: Perfil | null): EnElServidor {
  return {
    id: p?.id ?? null,
    version: p?.version ?? null,
    valores: {
      nombre: p?.nombre ?? "",
      fechaNacimiento: p?.fechaNacimiento ?? "",
      distrito: p?.distrito ?? "",
      celular: p?.celular ?? "",
      presentacion: p?.presentacion ?? "",
      experiencia: p?.experiencia ?? "",
    },
    oficios: p?.oficios ?? [],
  };
}

const conNombre = (de: Formulado, nombre: string): Formulado => ({
  ...de,
  valores: { ...de.valores, nombre: nombre.slice(0, LIMITES_DEL_PERFIL.nombre) },
});

/** Cada cuenta, su formulario: al entrar otra, nada de la anterior queda en la pantalla. */
export function PerfilDeLaCuenta() {
  const { cuenta } = ruta.useLoaderData();
  const [primera] = useState(cuenta);
  return <PaginaDelPerfil key={cuenta} cuenta={cuenta} entroOtra={cuenta !== primera} />;
}

function PaginaDelPerfil({ cuenta, entroOtra }: { cuenta: string; entroOtra: boolean }) {
  const { perfil, seLlama, cat } = ruta.useLoaderData();
  const { aviso } = ruta.useSearch();
  const router = useRouter();
  // Lo guardado sobre lo que se escribe: lleva la versión que se vio. Con un
  // borrador, la de cuando se escribió: si cambió, guardar lo dice.
  const [sobre, setSobre] = useState(() => elBorrador()?.sobre ?? desdeElPerfil(perfil));
  // Con qué se armó el formulario: el borrador si quedó uno, o lo guardado; un perfil nuevo
  // llega con el nombre que dijo al entrar, todavía sin guardar. Sus campos no se
  // controlan, así que `vez` los vuelve a armar.
  const [armado, setArmado] = useState(() => ({
    con: elBorrador()?.escrito ?? (perfil === null && seLlama ? conNombre(sobre, seLlama) : sobre),
    vez: 0,
  }));
  // Lo que se ve al lado: lo escrito, aunque todavía no se guarde.
  const [vista, setVista] = useState<Formulado>(armado.con);
  const [faltan, setFaltan] = useState<ReadonlySet<string>>(new Set());
  const [celularMalo, setCelularMalo] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    entroOtra ? texto("talento.errores.cuenta_cambio") : null,
  );
  const [guardado, setGuardado] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const enfocarError = (form: HTMLFormElement) =>
    requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  function armar(con: Formulado, nuevo: EnElServidor) {
    setSobre(nuevo);
    setArmado((a) => ({ con, vez: a.vez + 1 }));
    setVista(con);
  }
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
  if (!elBorrador() && masNuevo && masNuevo.version > (sobre.version ?? 0)) {
    const ultimo = desdeElPerfil(masNuevo);
    armar(ultimo, ultimo);
  }

  /**
   * Cambió por otro lado: lo escrito queda sobre lo último, y el siguiente guardado ya vale.
   * Devuelve false si lo leído ya no es de esta cuenta: entró otra mientras el guardado iba y venía.
   */
  async function releer(form: HTMLFormElement): Promise<boolean> {
    const leido = await miPerfil();
    // Se pregunta después de leer: si la sesión sigue siendo esta, lo leído es suyo.
    const quien = await quienEntro();
    if (!quien.ok) throw new Error(quien.clave);
    if (quien.datos.id !== cuenta) return false;
    const ultimo = desdeElPerfil(leido);
    const junto = sobreLoUltimo(sobre, leerFormulario(form, sobre.version), ultimo);
    guardarBorrador({ cuenta, escrito: junto, sobre: ultimo });
    armar(junto, ultimo);
    return true;
  }

  async function guardar(form: HTMLFormElement) {
    const f = new FormData(form);
    const valor = (n: string) => String(f.get(n) ?? "");
    const datos: Omit<PerfilParaGuardar, "opId" | "version"> = {
      nombre: vacioANull(valor("nombre")),
      fechaNacimiento: vacioANull(valor("fechaNacimiento")),
      distrito: vacioANull(valor("distrito")),
      celular: vacioANull(celular(valor("celular"))),
      presentacion: vacioANull(valor("presentacion")),
      oficios: f.getAll("oficios").map(String),
      experiencia: vacioANull(valor("experiencia")),
    };
    setError(null);
    setGuardado(false);
    setFaltan(new Set());
    const malo = datos.celular !== null && !CELULAR.forma.test(datos.celular);
    setCelularMalo(malo);
    if (malo) return enfocarError(form);

    setGuardando(true);
    const enviado = leerFormulario(form, sobre.version);
    const quien = await quienEntro();
    // En otra pestaña entró otra cuenta: esto no va a su perfil. Se relee y la pantalla pasa a ser la suya.
    if (quien.ok && quien.datos.id !== cuenta) return router.invalidate();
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
        const escrito = elBorrador();
        if (escrito) guardarBorrador({ ...escrito, sobre: conEnvio });
      }
      let clave = r.clave;
      if (clave === "talento.errores.perfil_cambio") {
        try {
          // Lo leído era de otra cuenta: nada de él queda aquí; la pantalla pasa a ser de esa cuenta.
          if (!(await releer(form))) return router.invalidate();
        } catch (e) {
          // miPerfil: sin sesión redirige; lo demás llega como error con su clave.
          if (!(e instanceof Error))
            return router.navigate({ to: "/entrar", search: conAviso(aviso) });
          clave = e.message;
        }
      }
      setGuardando(false);
      setError(texto(clave));
      return enfocarError(form);
    }
    setGuardando(false);
    setSobre({ ...enviado, id: r.datos.id, version: r.datos.version });
    olvidarBorrador();
    // Si vino a postular y ya está completo, vuelve al aviso, con la hoja abierta (R30); si no, marca lo que falta.
    const falta = new Set(PARA_POSTULAR.filter((c) => datos[c] === null));
    if (aviso && falta.size === 0)
      return router.navigate({
        to: "/trabajos/$id",
        params: { id: aviso },
        search: { postular: 1 },
      });
    setGuardado(true);
    if (aviso) {
      setFaltan(falta);
      enfocarError(form);
    }
  }

  const falta = (campo: string) =>
    faltan.has(campo) ? texto("talento.perfil.falta_para_postular") : undefined;
  const faltaEnLaVista = PARA_POSTULAR.filter((c) => vista.valores[c].trim() === "");
  const nombresDeOficios = cat.oficios
    .filter((o) => vista.oficios.includes(o.codigo))
    .map((o) => texto(o.clave));

  const lado = (
    <>
      <Tarjeta titulo={texto("talento.perfil.asi_le_ven")}>
        <Iniciales nombre={vista.valores.nombre} />
        <ListaDeDatos
          datos={[
            { etiqueta: texto("talento.perfil.nombre"), valor: vista.valores.nombre.trim() },
            { etiqueta: texto("talento.perfil.distrito"), valor: vista.valores.distrito.trim() },
            { etiqueta: texto("talento.perfil.oficios"), valor: lista(nombresDeOficios) },
            {
              etiqueta: texto("talento.perfil.sobre_usted"),
              valor: vista.valores.presentacion.trim(),
            },
            {
              etiqueta: texto("talento.perfil.experiencia"),
              valor: vista.valores.experiencia.trim(),
            },
          ]}
        />
        {sinGuardar(vista, sobre) ? <Parrafo>{texto("talento.perfil.sin_guardar")}</Parrafo> : null}
      </Tarjeta>
      {faltaEnLaVista.length > 0 ? (
        <AvisoFijo tono="aviso">
          <Parrafo>{texto("talento.perfil.falta_para_postular_lado")}</Parrafo>
          <Parrafo>{lista(faltaEnLaVista.map((c) => texto(CLAVE_DE_LO_QUE_FALTA[c])))}</Parrafo>
        </AvisoFijo>
      ) : (
        <AvisoFijo tono="correcto">{texto("talento.perfil.listo_para_postular")}</AvisoFijo>
      )}
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {/* Guardó bien: no es un error. Lo que falta lo marca cada campo, y el foco va al primero. */}
      {faltan.size > 0 ? <Parrafo>{texto("talento.perfil.faltan")}</Parrafo> : null}
      <Anuncio>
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
    </>
  );

  return (
    <>
      <Encabezado titulo={texto("talento.menu.mi_perfil")} bajada={texto("talento.perfil.texto")} />
      <Formulario
        onChange={(e) => {
          const escrito = leerFormulario(e.currentTarget, sobre.version);
          guardarBorrador({ cuenta, escrito, sobre });
          setVista(escrito);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          void guardar(e.currentTarget);
        }}
      >
        <DosColumnas lado={lado} nombreDelLado={texto("talento.perfil.asi_le_ven")}>
          <Fragment key={armado.vez}>
            <Tarjeta titulo={texto("talento.perfil.sus_datos")}>
              <CampoDeTexto
                name="nombre"
                etiqueta={texto("talento.perfil.nombre")}
                autoComplete="name"
                defaultValue={armado.con.valores.nombre}
                maxLength={LIMITES_DEL_PERFIL.nombre}
                error={falta("nombre")}
              />
              <CampoDeTexto
                name="fechaNacimiento"
                type="date"
                etiqueta={texto("talento.perfil.fecha_nacimiento")}
                ayuda={texto("talento.perfil.fecha_nacimiento_ayuda")}
                autoComplete="bday"
                defaultValue={armado.con.valores.fechaNacimiento}
                error={falta("fechaNacimiento")}
              />
              <CampoDeTexto
                name="distrito"
                etiqueta={texto("talento.perfil.distrito")}
                ayuda={texto("talento.perfil.distrito_ayuda")}
                defaultValue={armado.con.valores.distrito}
                maxLength={LIMITES_DEL_PERFIL.distrito}
                error={falta("distrito")}
              />
              <CampoDeTexto
                name="celular"
                type="tel"
                inputMode="tel"
                etiqueta={texto("talento.perfil.celular")}
                ayuda={texto("talento.perfil.celular_ayuda")}
                autoComplete="tel"
                defaultValue={armado.con.valores.celular}
                maxLength={CELULAR.largoAlEscribir}
                error={celularMalo ? texto("talento.perfil.celular_no_vale") : falta("celular")}
              />
            </Tarjeta>
            <Tarjeta titulo={texto("talento.perfil.lo_que_sabe")}>
              <GrupoDeCasillas
                leyenda={texto("talento.perfil.oficios")}
                forma="fichas"
                name="oficios"
                opciones={cat.oficios.map((o) => ({ valor: o.codigo, texto: texto(o.clave) }))}
                elegidas={armado.con.oficios}
              />
            </Tarjeta>
            <Tarjeta titulo={texto("talento.perfil.sobre_usted")}>
              <AreaDeTexto
                name="presentacion"
                etiqueta={texto("talento.perfil.presentacion")}
                ayuda={texto("talento.perfil.presentacion_ayuda")}
                defaultValue={armado.con.valores.presentacion}
                maxLength={LIMITES_DEL_PERFIL.presentacion}
              />
              <AreaDeTexto
                name="experiencia"
                etiqueta={texto("talento.perfil.experiencia")}
                ayuda={texto("talento.perfil.experiencia_ayuda")}
                defaultValue={armado.con.valores.experiencia}
                maxLength={LIMITES_DEL_PERFIL.experiencia}
              />
            </Tarjeta>
          </Fragment>
        </DosColumnas>
      </Formulario>
    </>
  );
}
