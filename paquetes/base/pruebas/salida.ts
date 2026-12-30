// Lo que comparten las pruebas de salida de la ola 5 (07, «Cómo se prueba»):
// un recorrido con dos negocios y sus postulantes, cada uno con datos que se
// reconocen («marcas»), y una forma de llamar a cada función que la
// aplicación puede ejecutar, leída del catálogo de la base. Así las pruebas
// crecen solas: una tabla o una puerta nueva entra sin tocar una lista.

import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { assert } from "vitest";
import { comoRol, cuentaDePrueba } from "./apoyo.ts";
import { appEn, sesionQueProbo } from "./app-apoyo.ts";
import { guardarEnMiGente, llamar } from "./mi-gente.ts";
import {
  aceptar,
  avisoVisible,
  conAppQueVale,
  consentimiento,
  direccionVerificada,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  guardarPerfil,
  integrante,
  LLAVE,
  leer,
  miraLaEspera,
  type Negocio,
  negocioNuevo,
  opcionDe,
  PERFIL_COMPLETO,
  postularComo,
  proponer,
  responder,
  resumen,
  rucConsultado,
  sesionConGoogle,
} from "./talento.ts";
import { elMedio, medioDeFabrica, medios, sembrar } from "./tesoreria.ts";

/** Una cadena que no aparece en ningún otro dato de la base. */
export const marca = (que: string) => `${que} ${crypto.randomUUID().slice(0, 8)}`;

/**
 * Un nombre cuya primera palabra ya reconoce a la persona: una puerta que entrega solo el primer nombre (Inicio,
 * RF-TAL-58) se ve igual que una que lo entrega entero.
 */
const nombreConMarca = () =>
  `Nombre${crypto.randomUUID().slice(0, 8)} Apellido${crypto.randomUUID().slice(0, 8)}`;

/** La primera palabra de un nombre, como la recorta empleo.proxima_entrevista_del_negocio. */
export const primerNombre = (nombre: string) => nombre.split(" ")[0] ?? nombre;
/** Lo que sigue a la primera palabra: ninguna puerta lo entrega suelto. */
export const apellido = (nombre: string) => nombre.split(" ").at(-1) ?? nombre;

/** Un celular de nueve cifras que no se repite entre corridas. */
const celularNuevo = () => `9${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;

/** Una persona con su perfil, cuyos datos se reconocen por sus marcas. */
export interface Postulante {
  cuenta: string;
  correo: string;
  nombre: string;
  presentacion: string;
  experiencia: string;
  celular: string;
}

/** Una persona nueva con su perfil completo y datos propios. */
export async function postulante(db: PGlite): Promise<Postulante> {
  const correo = `${crypto.randomUUID()}@example.com`;
  const cuenta = await cuentaDePrueba(db, correo);
  const p: Postulante = {
    cuenta,
    correo,
    nombre: nombreConMarca(),
    presentacion: marca("Presentacion"),
    experiencia: marca("Experiencia"),
    celular: celularNuevo(),
  };
  await enPersona(db, cuenta, () =>
    guardarPerfil(db, {
      ...PERFIL_COMPLETO,
      nombre: p.nombre,
      presentacion: p.presentacion,
      experiencia: p.experiencia,
      celular: p.celular,
    }),
  );
  return p;
}

/** Lo que reconoce a la persona en cualquier salida: su cuenta, su correo y lo que escribió. */
export const marcasDe = (p: Postulante, ...mas: string[]) => [
  p.cuenta,
  p.correo,
  p.nombre,
  primerNombre(p.nombre),
  apellido(p.nombre),
  p.presentacion,
  p.experiencia,
  p.celular,
  ...mas,
];

/** El negocio pasa a un plan que deja invitar. */
export async function conPlan(db: PGlite, g: Negocio, plan = "contrata_seguido"): Promise<void> {
  await db.query(
    "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), $2, now() - interval '1 minute')",
    [g.negocio, plan],
  );
}

/** Una sesión de la cuenta con su app de códigos, que ya vale, y su segundo paso dado y vigente. */
export async function sesionConSegundoPaso(db: PGlite, cuenta: string): Promise<string> {
  const sesion = await sesionConGoogle(db, cuenta);
  await db.query(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [cuenta, sesion],
  );
  await conAppQueVale(db, cuenta);
  return sesion;
}

/** El dueño invita un correo como vendedor del local; devuelve el id de la invitación y el token de su enlace. */
export async function invitarConEnlace(
  db: PGlite,
  g: Negocio,
  correo: string,
): Promise<{ id: string; token: string }> {
  const sesion = await sesionConSegundoPaso(db, g.cuenta);
  const r = await enNegocio(db, g, () =>
    db.query<{ id: string; token: string }>(
      "select id, token from identidad.invitar(gen_random_uuid(), $1, $2, 'vendedor', $3)",
      [sesion, correo, g.local],
    ),
  );
  return r.rows[0] as { id: string; token: string };
}

/** El dueño invita un correo como vendedor del local; devuelve el id de la invitación. */
export async function invitar(db: PGlite, g: Negocio, correo: string): Promise<string> {
  return (await invitarConEnlace(db, g, correo)).id;
}

/** Una postulación leída con Me interesa, la entrevista aceptada y un mensaje de la persona. */
export async function hastaLaEntrevista(
  db: PGlite,
  g: Negocio,
  aviso: string,
  p: Postulante,
  modalidad: "en_local" | "por_llamada" = "por_llamada",
): Promise<{ id: string; entrevista: string; mensaje: string }> {
  const id = await postularComo(db, p.cuenta, aviso);
  const entrevista = await enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, "me_interesa");
    return proponer(db, id, enDias(1), "10:00", crypto.randomUUID(), modalidad);
  });
  const mensaje = marca("Mensaje");
  await enPersona(db, p.cuenta, async () => {
    await aceptar(db, entrevista);
    await db.query("select empleo.escribir_mi_mensaje(gen_random_uuid(), $1, $2)", [id, mensaje]);
  });
  return { id, entrevista, mensaje };
}

/** Dos negocios con sus postulantes, y una persona que no le postuló a nadie. */
export interface DosNegocios {
  a: Negocio;
  b: Negocio;
  avisoA: string;
  avisoB: string;
  /** Postuló a A y nadie la leyó. */
  sinLeer: { p: Postulante; id: string };
  /** Postuló a A, la leyeron, la primera entrevista es en el local verificado de A, está aceptada y escribió un mensaje. */
  conEntrevista: { p: Postulante; id: string; entrevista: string; mensaje: string };
  /** Postuló solo a B, con todo lo que B puede ver de ella. */
  deB: { p: Postulante; id: string; entrevista: string; mensaje: string };
  /** Postuló a A, la leyeron, le propusieron una entrevista que todavía no acepta y A la invitó a su equipo. */
  propuesta: { p: Postulante; id: string; entrevista: string };
  /** Tiene perfil y no postuló a nadie. */
  sinPostular: Postulante;
  /** Las cuentas de B y de las personas que A no debe ver: lo suyo no cambia con A abierto. */
  cuentasDeB: string[];
  /** Cómo llamar a cada puerta por su camino feliz, con cada id del recorrido. */
  camino: Camino;
  /** El caso de la cola del equipo que abrió el reporte del aviso de B. */
  caso: string;
  /** Lo que la persona de B le escribió a Coddvisor (R39): solo lo lee el equipo. Vacío en una base de antes. */
  mensajeACoddvisor: { id: string; texto: string } | null;
  /** Lo propio de B: lo que A nunca debe ver. */
  marcasDeB: string[];
  /** Lo de B que está a la vista de todos en el aviso público. */
  publicasDeB: string[];
  /**
   * La dirección del local de B, que es persona natural (R15): ni el equipo ni
   * nadie fuera de B la recibe, tampoco en el caso de su primer aviso.
   */
  direccionDeB: string;
}

/**
 * Los dos negocios con sus medios de cobro, y B con uno de un nombre suyo. Una
 * base detenida antes de tesorería (puerta-del-negocio-migracion) no los tiene;
 * en la de hoy, la prueba de las tablas falla si a B le faltan sus filas.
 */
async function conMediosDeCobro(
  db: PGlite,
  a: Negocio,
  b: Negocio,
): Promise<{ idsDeA: string[]; idsDeB: string[]; marcasDeB: string[] }> {
  const hay = await db.query<{ hay: boolean }>(
    "select to_regclass('tesoreria.medio_de_cobro') is not null as hay",
  );
  if (!hay.rows[0]?.hay) return { idsDeA: [], idsDeB: [], marcasDeB: [] };
  await medioDeFabrica(db);
  const idsDeA = await enNegocio(db, a, async () => {
    await sembrar(db);
    return (await medios(db)).map((m) => m.id);
  });
  const nombre = marca("Medio de B");
  const deB = await enNegocio(db, b, async () => {
    const version = await sembrar(db);
    await db.query("select * from tesoreria.agregar_medio(gen_random_uuid(), $1, $2, 'caja')", [
      version,
      nombre,
    ]);
    return (await elMedio(db, nombre)).id;
  });
  // Ya se usó: la puerta que cobra llega con las ventas y los gastos.
  await db.query(
    "insert into tesoreria.uso_de_medio (tenant_id, id, medio_id) values ($1, gen_random_uuid(), $2)",
    [b.negocio, deB],
  );
  return { idsDeA, idsDeB: [deB], marcasDeB: [deB, nombre] };
}

/** Si la base ya tiene los módulos: una prueba corre el recorrido sobre una base migrada solo hasta antes de R11. */
const conModulos = async (db: PGlite) =>
  (
    await db.query<{ si: boolean }>(
      "select to_regclass('configuracion.modulo_del_negocio') is not null as si",
    )
  ).rows[0]?.si === true;

/** Si la base ya tiene la primera entrevista por llamada (R15): una base de antes, para probar una migración, no. */
const conPrimeraEntrevista = async (db: PGlite) =>
  (
    await db.query<{ si: boolean }>(
      "select to_regprocedure('empleo.verificar_direccion_del_local(uuid, uuid, boolean, text)') is not null as si",
    )
  ).rows[0]?.si === true;

/** Si la base ya tiene Mi gente (R57): algunas pruebas migran solo hasta antes. */
const conMiGente = async (db: PGlite) =>
  (await db.query<{ si: boolean }>("select to_regclass('empleo.mi_gente') is not null as si"))
    .rows[0]?.si === true;

/** Si la base ya tiene los términos de Talento (R21, RF-TAL-34). */
const conTerminos = async (db: PGlite) =>
  (
    await db.query<{ si: boolean }>(
      "select to_regclass('empleo.terminos_version') is not null as si",
    )
  ).rows[0]?.si === true;

/** Si la base ya tiene los tiempos de la sesión de cada negocio (RF-NEG-13). */
const conTiemposDeSesion = async (db: PGlite) =>
  (
    await db.query<{ si: boolean }>(
      "select to_regclass('identidad.sesion_del_negocio') is not null as si",
    )
  ).rows[0]?.si === true;

/** Lo que una persona le escribe a Coddvisor, si la base ya lo tiene (R39). */
async function mensajeA(db: PGlite, cuenta: string): Promise<{ id: string; texto: string } | null> {
  const hay = await db.query<{ hay: boolean }>(
    "select to_regclass('control.mensaje_a_coddvisor') is not null as hay",
  );
  if (!hay.rows[0]?.hay) return null;
  const texto = marca("Le escribe a Coddvisor");
  await enPersona(db, cuenta, () =>
    db.query("select empleo.escribir_a_coddvisor(gen_random_uuid(), 'XA', 'una_consulta', $1)", [
      texto,
    ]),
  );
  const r = await db.query<{ id: string }>(
    "select id from control.mensaje_a_coddvisor where cuenta_id = $1",
    [cuenta],
  );
  return { id: r.rows[0]?.id as string, texto };
}

/** Cada dueña vio las novedades de su negocio (RF-TAL-63). Una base de antes no lo guarda. */
async function novedadesVistas(db: PGlite, negocios: readonly Negocio[]): Promise<void> {
  const r = await db.query<{ hay: boolean }>(
    "select to_regclass('empleo.novedades_vistas') is not null as hay",
  );
  if (!r.rows[0]?.hay) return;
  for (const g of negocios)
    await enNegocio(db, g, () => db.query("select empleo.marcar_novedades_vistas(now())"));
}

/**
 * Cada negocio guarda su ficha, y el nombre y la frase nuevos quedan esperando al
 * equipo (R46), si la base ya los tiene. Devuelve el cambio que espera.
 */
async function fichaEnEspera(
  db: PGlite,
  g: Negocio,
): Promise<{ id: string; nombre: string; frase: string } | null> {
  const hay = await db.query<{ hay: boolean }>(
    "select to_regclass('empleo.ficha_del_negocio') is not null as hay",
  );
  if (!hay.rows[0]?.hay) return null;
  const nombre = marca("Nombre en espera");
  // Con letras y no con cifras: siete seguidas serían un teléfono.
  const frase = marca("Frase en espera").replace(/\d/g, (n) => "abcdefghij"[Number(n)] ?? "");
  await enNegocio(db, g, () =>
    db.query(
      "select empleo.guardar_ficha(gen_random_uuid(), 0, $1, 'bodega', 2014, 'de_uno_a_tres', $2)",
      [nombre, frase],
    ),
  );
  const r = await db.query<{ id: string }>(
    "select id from control.cambio_de_ficha where negocio_id = $1 and situacion = 'pendiente'",
    [g.negocio],
  );
  assert.isDefined(r.rows[0], "la ficha no dejó un cambio en espera");
  return { id: r.rows[0]?.id as string, nombre, frase };
}

export async function dosNegocios(db: PGlite, t: Equipo): Promise<DosNegocios> {
  const datosDeA = { nombre: marca("Negocio A"), ruc: marca("RUC A"), direccion: marca("Calle A") };
  const datosDeB = { nombre: marca("Negocio B"), ruc: marca("RUC B"), direccion: marca("Calle B") };
  const a = await negocioNuevo(db, datosDeA);
  const b = await negocioNuevo(db, datosDeB);
  // A tiene lugar en su equipo para un integrante, una invitación y una más.
  await conPlan(db, a, "varias_sedes");
  await conPlan(db, b);
  // Los dos tienen sus módulos, y A apagó el que se puede apagar: encenderlo
  // en el barrido escribe de verdad.
  if (await conModulos(db)) {
    for (const g of [a, b])
      await enNegocio(db, g, () => db.query("select configuracion.sembrar_modulos()"));
    await enNegocio(db, a, () =>
      db.query(
        "select identidad.encender_modulo(gen_random_uuid(), m.codigo, false, m.version) from configuracion.modulos_del_negocio() m where m.se_puede_apagar",
      ),
    );
  }
  // Los dos tienen los tiempos de la sesión de cada rol.
  if (await conTiemposDeSesion(db))
    for (const g of [a, b])
      await enNegocio(db, g, () => db.query("select identidad.sembrar_tiempos_de_sesion()"));
  // Los términos rigen en el país de los dos: B y su dueña ya los aceptaron, y
  // A no, así aceptar los escribe de verdad en el barrido.
  if (await conTerminos(db)) {
    await db.exec(
      `insert into empleo.terminos_version (id, parte, pais_codigo, numero, vigente_desde, es_de_fondo, huella)
         select nucleo.uuid_nuevo(), p.parte, 'XA', 1, now() - interval '1 day', true, repeat('a', 64)
           from unnest(array['persona', 'negocio']) as p(parte)
          where not exists (select 1 from empleo.terminos_version v where v.parte = p.parte and v.pais_codigo = 'XA')`,
    );
    await enNegocio(db, b, () =>
      db.query("select empleo.aceptar_terminos_del_negocio(gen_random_uuid(), 'XA', 1)"),
    );
    await enPersona(db, b.cuenta, () =>
      db.query("select empleo.aceptar_terminos_de_persona(gen_random_uuid(), 'XA', 1)"),
    );
  }
  const avisoA = await avisoVisible(db, a, t);
  const avisoB = await avisoVisible(db, b, t);
  const r15 = await conPrimeraEntrevista(db);
  const primerosAvisos: string[] = [];
  if (r15) {
    // A es persona jurídica (lo anotó avisoVisible) y el equipo verificó la
    // dirección de su local: su primera entrevista puede ser en el local (R15).
    await direccionVerificada(db, a, t);
    // Los casos del primer aviso de cada uno: el de A trae la dirección de su
    // local (leer_caso, direccionDelLocal); el de B, persona natural, nunca.
    primerosAvisos.push(
      ...(
        await db.query<{ id: string }>(
          "select id from control.revision_del_equipo where motivo_de_entrada = 'primer_aviso' and negocio_id = any($1::uuid[]) order by negocio_id = $2 desc",
          [[a.negocio, b.negocio], a.negocio],
        )
      ).rows.map((f) => f.id),
    );
    assert.lengthOf(primerosAvisos, 2, "falta el caso del primer aviso de A o de B");
  }
  await novedadesVistas(db, [a, b]);
  const fichaDeA = await fichaEnEspera(db, a);
  const fichaDeB = await fichaEnEspera(db, b);
  const revisorDeB = await integrante(db, b, "encargado");
  // El equipo de B se reconoce por su nombre, no solo por sus ids.
  const duenaDeB = marca("Duena de B");
  const encargadoDeB = marca("Encargado de B");
  await db.query("update control.cuenta set nombre = $2 where id = $1", [b.cuenta, duenaDeB]);
  await db.query("update control.cuenta set nombre = $2 where id = $1", [revisorDeB, encargadoDeB]);

  const pSinLeer = await postulante(db);
  const sinLeer = { p: pSinLeer, id: await postularComo(db, pSinLeer.cuenta, avisoA) };
  const pConEntrevista = await postulante(db);
  const conEntrevista = {
    p: pConEntrevista,
    ...(await hastaLaEntrevista(db, a, avisoA, pConEntrevista, "en_local")),
  };
  // A tiene una postulación en cada paso: leída sin responder, con Me
  // interesa sin entrevista y con una entrevista propuesta sin aceptar.
  const pLeida = await postulante(db);
  const leida = await postularComo(db, pLeida.cuenta, avisoA);
  const pMeInteresa = await postulante(db);
  const meInteresa = await postularComo(db, pMeInteresa.cuenta, avisoA);
  const pPropuesta = await postulante(db);
  const conPropuesta = await postularComo(db, pPropuesta.cuenta, avisoA);
  const entrevistaPropuesta = await enNegocio(db, a, async () => {
    await leer(db, [leida, meInteresa, conPropuesta]);
    await responder(db, meInteresa, "me_interesa");
    await responder(db, conPropuesta, "me_interesa");
    return proponer(db, conPropuesta, enDias(2));
  });
  const propuesta = { p: pPropuesta, id: conPropuesta, entrevista: entrevistaPropuesta };
  const pDeB = await postulante(db);
  const deB = { p: pDeB, ...(await hastaLaEntrevista(db, b, avisoB, pDeB)) };
  const sinPostular = await postulante(db);

  // B ve todo lo de su postulante: el celular y la conversación, y escribe.
  const mensajeDeB = marca("Mensaje de B");
  await enNegocio(db, b, async () => {
    await db.query("select empleo.contacto_de_postulacion(gen_random_uuid(), $1)", [deB.id]);
    await db.query("select empleo.escribir_mensaje_del_negocio(gen_random_uuid(), $1, $2)", [
      deB.id,
      mensajeDeB,
    ]);
    await db.query("select * from empleo.mensajes_del_negocio($1, null, 50)", [deB.id]);
  });
  // B invita a alguien a su equipo, y su postulante reporta el aviso.
  const invitada = `invitada-${crypto.randomUUID()}@example.com`;
  const invitacion = await invitar(db, b, invitada);
  await enPersona(db, pDeB.cuenta, () =>
    db.query(
      "select empleo.reportar_desde_postulacion(gen_random_uuid(), $1, 'no_es_un_trabajo')",
      [deB.id],
    ),
  );
  // Otra persona postula a B y lo bloquea.
  const bloquea = await postulante(db);
  const deQuienBloquea = await postularComo(db, bloquea.cuenta, avisoB);
  await enPersona(db, bloquea.cuenta, () =>
    db.query("select empleo.bloquear_negocio(gen_random_uuid(), $1)", [deQuienBloquea]),
  );
  // B tiene a su postulante en Mi gente, y la llamó a su aviso.
  const genteDeB: string[] = [];
  if (await conMiGente(db)) {
    const suya = await guardarEnMiGente(db, { g: b, id: deB.id }, pDeB.nombre);
    genteDeB.push(suya, await llamar(db, suya, avisoB));
  }
  const caso = (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
      [avisoB],
    )
  ).rows[0]?.id as string;
  assert.isString(caso, "el reporte no abrió un caso");

  // Lo que A hace con su equipo: un integrante que puede cambiar, una
  // invitación con su enlace, su sesión con el segundo paso y su app de
  // códigos (y la del equipo de Coddvisor), anotada sin confirmar.
  const integranteDeA = await integrante(db, a, "encargado");
  const membresiaDeA = (
    await db.query<{ id: string }>(
      "select id from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
      [a.negocio, integranteDeA],
    )
  ).rows[0]?.id as string;
  const enlaceDeA = await invitarConEnlace(db, a, pPropuesta.correo);
  const sesionDeA = await sesionConSegundoPaso(db, a.cuenta);
  // En una base migrada solo hasta antes de «Estrenar el segundo paso» no hay apps
  // en espera ni pruebas de quién es: la dueña también tiene una app pendiente, y
  // esos dos ids no son de nada.
  const conEspera = await miraLaEspera(db);
  // El equipo, con una app pendiente: así responden anotar otra y dar su primer código.
  if (conEspera)
    await db.query(
      "update control.segundo_paso set estado = 'eliminado', secreto_cifrado = null, quitada_en = now(), quitada_como = 'administrador' where cuenta_id = $1 and estado = 'activo'",
      [t.cuenta],
    );
  for (const cuenta of conEspera ? [t.cuenta] : [a.cuenta, t.cuenta])
    await db.query(
      "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado) values (gen_random_uuid(), $1, 'secreto cifrado de prueba')",
      [cuenta],
    );
  // Una persona con su app en espera, que puede quitar, y otra que acaba de probar quién es.
  const appDePersona = conEspera
    ? await appEn(db, pConEntrevista.cuenta, "sin_fecha")
    : crypto.randomUUID();
  const sesionProbada = conEspera
    ? await sesionQueProbo(db, pPropuesta.cuenta)
    : crypto.randomUUID();
  const opcionDeA = (await opcionDe(db, avisoA)).opcion;
  const opcionDeB = (await opcionDe(db, avisoB)).opcion;

  const cobro = await conMediosDeCobro(db, a, b);
  // B pasa a persona natural: la última consulta de su RUC lo dice.
  if (r15) await rucConsultado(db, b, true);

  const marcasDeB = [
    b.negocio,
    b.cuenta,
    b.local,
    datosDeB.nombre,
    datosDeB.ruc,
    datosDeB.direccion,
    duenaDeB,
    encargadoDeB,
    revisorDeB,
    invitada,
    invitacion,
    deB.id,
    deB.entrevista,
    mensajeDeB,
    ...cobro.marcasDeB,
    ...marcasDe(pDeB, deB.mensaje),
    ...marcasDe(sinPostular),
    deQuienBloquea,
    ...marcasDe(bloquea),
    ...(fichaDeB ? [fichaDeB.id, fichaDeB.nombre, fichaDeB.frase] : []),
    ...genteDeB,
  ];
  const mensajeACoddvisor = await mensajeA(db, pDeB.cuenta);
  const ids = [
    a.negocio,
    a.cuenta,
    a.local,
    avisoA,
    opcionDeA,
    sinLeer.id,
    conEntrevista.id,
    conEntrevista.entrevista,
    leida,
    meInteresa,
    propuesta.id,
    propuesta.entrevista,
    membresiaDeA,
    enlaceDeA.id,
    sesionDeA,
    t.sesion,
    appDePersona,
    sesionProbada,
    ...cobro.idsDeA.slice(-1),
    pSinLeer.cuenta,
    pConEntrevista.cuenta,
    b.negocio,
    b.cuenta,
    b.local,
    avisoB,
    opcionDeB,
    revisorDeB,
    invitacion,
    deB.id,
    deB.entrevista,
    pDeB.cuenta,
    sinPostular.cuenta,
    deQuienBloquea,
    bloquea.cuenta,
    caso,
    ...primerosAvisos,
    ...cobro.idsDeB,
    ...(mensajeACoddvisor ? [mensajeACoddvisor.id] : []),
    ...(fichaDeA ? [fichaDeA.id] : []),
    ...(fichaDeB ? [fichaDeB.id] : []),
    ...genteDeB,
    crypto.randomUUID(),
  ];
  return {
    a,
    b,
    avisoA,
    avisoB,
    sinLeer,
    conEntrevista,
    propuesta,
    deB,
    sinPostular,
    caso,
    mensajeACoddvisor,
    marcasDeB: mensajeACoddvisor
      ? [...marcasDeB, mensajeACoddvisor.id, mensajeACoddvisor.texto]
      : marcasDeB,
    // El nombre del negocio sale en su aviso público: lo ve todo el mundo.
    // Desde R46, al saberse que su RUC es de una persona, sus avisos dejan de decir su nombre
    // y lo que esperaba al equipo se vacía (RF-TAL-04). En una base de antes, el nombre sigue.
    publicasDeB: fichaDeB ? [] : [datosDeB.nombre],
    direccionDeB: datosDeB.direccion,
    cuentasDeB: [b.cuenta, revisorDeB, pDeB.cuenta, sinPostular.cuenta, bloquea.cuenta],
    camino: {
      ids,
      consentimiento: await consentimiento(db),
      textos: await textosDelCamino(db, a, {
        p_correo: `nueva-${crypto.randomUUID()}@example.com`,
        p_token_resumen: resumen(enlaceDeA.token),
        "empleo.anotar_verificacion.p_identificador": datosDeA.ruc,
      }),
      fijos: { p_sesion: [sesionDeA], p_local: [a.local], p_establecimiento: [a.local] },
      // Ordenar los medios pide nombrarlos todos, no uno solo.
      listas: { "tesoreria.ordenar_medios.p_ids": cobro.idsDeA },
      jsonb: {
        p_datos: JSON.stringify(PERFIL_COMPLETO),
        p_opciones: JSON.stringify([
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ]),
      },
    },
  };
}

/**
 * Los textos que llevan cada puerta por su camino feliz. Lo que tiene
 * catálogo sale de él (el oficio, el motivo de un reporte, el derecho del
 * plan, el parámetro legal del país) y lo del local, del local de A; lo que
 * escribe la persona es un texto cualquiera.
 */
async function textosDelCamino(
  db: PGlite,
  a: Negocio,
  delRecorrido: Record<string, string>,
): Promise<Record<string, string | null>> {
  const uno = async (sql: string, params: unknown[] = []) =>
    (await db.query<{ v: string }>(sql, params)).rows[0]?.v as string;
  const local = (
    await db.query<{ pais: string; zona: string; division: string; distrito: string }>(
      `select e.pais_codigo as pais, l.zona_horaria as zona, l.division_territorial as division, l.distrito
         from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id
        where l.tenant_id = $1 and l.id = $2`,
      [a.negocio, a.local],
    )
  ).rows[0] as { pais: string; zona: string; division: string; distrito: string };
  const plan = await uno(
    "select plan_codigo as v from configuracion.plan_del_negocio where tenant_id = $1 order by vigente_desde desc limit 1",
    [a.negocio],
  );
  return {
    p_pais_codigo: local.pais,
    p_pais: local.pais,
    p_zona_horaria: local.zona,
    p_division_territorial: local.division,
    p_distrito: local.distrito,
    p_oficio: await uno("select codigo as v from empleo.oficio order by orden limit 1"),
    p_motivo: await uno("select codigo as v from empleo.motivo_de_reporte order by orden limit 1"),
    // Me interesa no lleva motivo, ni aprobar un caso.
    "empleo.responder.p_motivo": null,
    "empleo.resolver_revision.p_motivo": null,
    "empleo.resolver_cambio_de_ficha.p_motivo": null,
    "identidad.no_fui_yo.p_motivo": "no_fui_yo",
    "configuracion.derecho_del_negocio.p_clave": await uno(
      "select clave as v from configuracion.derecho where plan_codigo = $1 order by clave limit 1",
      [plan],
    ),
    "identidad.encender_modulo.p_modulo": (await conModulos(db))
      ? await uno(
          "select codigo as v from configuracion.modulo where permite_apagarse order by codigo limit 1",
        )
      : null,
    "nucleo.parametro_vigente.p_clave": await uno(
      "select clave as v from nucleo.parametro_legal where pais_codigo = $1 order by clave limit 1",
      [local.pais],
    ),
    "empleo.anotar_verificacion.p_situacion": "activo_y_habido",
    // El equipo verifica la dirección del local de A que vio en su caso.
    "empleo.verificar_direccion_del_local.p_huella": (await conPrimeraEntrevista(db))
      ? await uno(
          "select empleo.huella_de_la_direccion(l.direccion, l.distrito, l.division_territorial) as v from nucleo.establecimiento l where l.tenant_id = $1 and l.id = $2",
          [a.negocio, a.local],
        )
      : null,
    // Las cifras del equipo, por día (R13).
    "empleo.cifras_de_talento.p_unidad": "dia",
    // La lista de negocios del panel, desde su primera página (R13).
    "empleo.negocios_del_equipo.p_cursor": null,
    // Publicar desde lo que vio la persona: el aviso del recorrido está a la vista.
    "empleo.publicar_aviso.p_desde": "publicado",
    // Cerrar con un motivo de su lista, desde lo que vio el negocio (R8).
    "empleo.cerrar_aviso.p_motivo": "termino",
    "empleo.cerrar_aviso.p_desde": "publicado",
    // Retirar desde lo que vio la persona (R8): si ya cambió, responde cómo está.
    "empleo.retirar_postulacion.p_desde": "enviada",
    // Escribirle a Coddvisor: un asunto de su lista y un texto del largo que pide (R39).
    "empleo.escribir_a_coddvisor.p_asunto": "una_consulta",
    "empleo.escribir_a_coddvisor.p_texto": "Una consulta de prueba",
    p_toque: "me_interesa",
    p_modalidad: "por_llamada",
    p_permiso: "talento.revisar_postulantes",
    p_hacia: "suspendida",
    p_rol: "vendedor",
    p_texto: "Hola",
    p_destino: "caja",
    p_nombre: "Nombre de prueba",
    p_local_nombre: "Local de prueba",
    p_direccion: "Calle de prueba",
    p_local_direccion: "Calle de prueba",
    p_identificador_tributario: "Identificador de prueba",
    p_puesto: "Puesto de prueba",
    p_tareas: "Tareas de prueba",
    p_fuente: "prueba",
    p_secreto_cifrado: "secreto cifrado de prueba",
    ...delRecorrido,
  };
}

/** Las marcas que aparecen en un texto. */
export const halladas = (texto: string, marcas: readonly string[]) =>
  marcas.filter((m) => texto.includes(m));

/**
 * Las marcas que una llamada no llevaba: lo que la misma llamada pasó (el id
 * con que se la llamó) vuelve en su respuesta sin ser fuga, como el id de un
 * aviso nuevo que se crea con él.
 */
export const queNoLlevaba = (params: readonly unknown[], marcas: readonly string[]) => {
  const llevaba = JSON.stringify(params);
  return marcas.filter((m) => !llevaba.includes(m));
};

// ---------------------------------------------------------------------------
// Cada función que la aplicación puede ejecutar
// ---------------------------------------------------------------------------

/**
 * Las funciones que no se llaman, con su motivo. El portero abre un negocio o
 * una persona con la llave del servidor: quien la tiene ya puede abrir
 * cualquiera, y la llave nunca sale del servidor (RNF-SEG-02).
 */
export const NO_SE_LLAMAN: Readonly<Record<string, string>> = {
  portero: "abre un contexto con la llave del servidor, que nunca sale de él",
};

export interface Firma {
  funcion: string;
  params: { nombre: string; tipo: string }[];
  /** No devuelve nada: lo que se revisa es que no cambie lo ajeno. */
  sinRespuesta: boolean;
}

/** Cada función que coddvisor_app puede ejecutar, devuelva algo o no, leída del catálogo. */
export async function funcionesDeLaApp(db: PGlite): Promise<Firma[]> {
  const r = await db.query<{
    esquema: string;
    nombre: string;
    nombres: string[] | null;
    modos: string[] | null;
    tipos: string[];
    sin_respuesta: boolean;
  }>(
    `select n.nspname as esquema, p.proname as nombre, p.proargnames as nombres, p.proargmodes::text[] as modos,
            array(select pg_catalog.format_type(x, null) from unnest(p.proargtypes) x) as tipos,
            p.prorettype = 'void'::regtype as sin_respuesta
       from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
      where p.prokind = 'f'
        and n.nspname not in ('pg_catalog', 'information_schema')
        and has_schema_privilege('coddvisor_app', n.oid, 'USAGE')
        and has_function_privilege('coddvisor_app', p.oid, 'EXECUTE')
      order by 1, 2`,
  );
  return r.rows
    .filter((f) => !(f.esquema in NO_SE_LLAMAN))
    .map((f) => {
      // Los nombres de los argumentos de entrada, en el orden de sus tipos.
      const entrada = (f.nombres ?? []).filter(
        (_, i) => f.modos === null || ["i", "b", "v"].includes(f.modos[i] ?? ""),
      );
      return {
        funcion: `${f.esquema}.${f.nombre}`,
        params: f.tipos.map((tipo, i) => ({ nombre: entrada[i] ?? "", tipo })),
        sinRespuesta: f.sin_respuesta,
      };
    });
}

/** R44: mover la lista del equipo. Todas son del plano de control. */
const ES_DE_LA_LISTA = (quien: string, donde: string) =>
  `RF-TAL-52 (R44): ${quien} Su camino feliz y sus rechazos los prueba ${donde}; lo que podría decir de más, equipo-fugas.test.ts. No lee ni escribe nada de un negocio: es del plano de control.`;
const PIDE_SUMAR = (donde: string) =>
  ES_DE_LA_LISTA(
    "la responde quien tiene la parte «sumar_al_equipo», que nace sin ningún rol, y con un código nuevo de su app.",
    donde,
  );
const PIDE_QUIENES = (donde: string) =>
  ES_DE_LA_LISTA(
    "la responde quien administra el equipo (la parte «quienes»); el barrido lo abre con un revisor, que no la ve.",
    donde,
  );
const PIDE_UNA_INVITACION = ES_DE_LA_LISTA(
  "responde al enlace de una invitación al equipo, y el barrido no arma ninguna: invitar nace apagado.",
  "equipo-aceptar.test.ts",
);

/**
 * Las funciones que no responden sin error en ningún contexto del barrido,
 * cada una con su motivo. Una función nueva que no responde no pasa hasta que
 * se le busque el camino feliz o se diga aquí por qué no lo tiene.
 */
export const NO_RESPONDEN: Readonly<Record<string, string>> = {
  "empleo.corregir_identificador_tributario":
    "RF-TAL-02 (R29): solo la responde el negocio que no envió ningún aviso, y los dos del recorrido ya enviaron el suyo (CV114). Su camino feliz, su rechazo por cuenta y su repetición los prueban corregir-el-ruc.test.ts y carreras/corregir-el-ruc.test.ts del servidor. No devuelve nada: escribe solo en el negocio abierto.",
  "empleo.equipo_ve":
    "RF-TAL-25 y la decisión 6 de R13: responde nada solo a la persona del equipo abierta en Talento con un rol que ve la parte que se le pasa; el barrido no le pasa una parte. Su camino feliz y su rechazo los prueban panel-del-equipo-fugas.test.ts y panel-del-equipo.test.ts del servidor. No lee ni escribe nada: es del plano de control.",
  "empleo.leer_aviso_de_borrado":
    "pide la regla de una cuenta para cada lado, que nace apagada (RF-TAL-60); responde y devuelve solo la fecha de quien la llama en una-cuenta-por-lado.test.ts",
  "empleo.lo_anotado":
    "RF-TAL-25: la lee quien administra el equipo de Talento (la parte «quienes»); el barrido abre al equipo con un revisor, que no la ve. Su camino feliz, su rechazo y su cursor los prueba panel-del-equipo.test.ts. No lee nada de un negocio: lo anotado es del plano de control y solo dice el id del caso.",
  "empleo.quienes_ven_el_panel":
    "RF-TAL-25: la lee quien administra el equipo de Talento (la parte «quienes»); el barrido abre al equipo con un revisor, que no la ve. Su camino feliz y su rechazo los prueban panel-del-equipo.test.ts y roles-del-equipo.test.ts. No lee nada de un negocio: es del plano de control.",
  "identidad.olvidar_locales":
    "RF-TAL-16 (R21): solo la responde la única persona del negocio que ya pidió que la olviden, y el recorrido no olvida a sus dueñas: el resto del barrido las necesita. Su camino feliz, su rechazo a quien no es la única, su repetición y que no toca los locales de otro negocio los prueban olvidar-locales.test.ts y olvidar-locales-sin-rastro.test.ts. Devuelve solo cuántos locales olvidó en el negocio abierto.",
  "identidad.responder_pedido":
    "RF-NEG-12: la responde la persona del equipo a quien se le pidió el acceso, con un pedido que el destino ya aceptó y, si ya usa su app de códigos, su código en la sesión; el barrido no arma ese pedido. Su camino feliz, su rechazo por contexto y su idempotencia los prueba responder-pedido.test.ts. Escribe el acceso de esa persona y su pedido, ambos del plano de control: no toca nada de un negocio.",
  "identidad.decidir_pedido":
    "RF-NEG-12: la decide quien administra el equipo, abierto en un sistema con la llave de ese sistema (portero.abrir_equipo_de), y sobre un pedido de ese sistema; el barrido abre al equipo en Talento con un revisor, que no administra accesos. Su camino feliz, su rechazo por contexto y su idempotencia los prueba decidir-pedido.test.ts. No lee nada de un negocio: es del plano de control.",
  "identidad.pedir_acceso":
    "RF-NEG-12: la pide quien administra el equipo, abierto en un sistema con la llave de ese sistema (portero.abrir_equipo_de), y una persona del equipo con su acceso en ese sistema; el barrido abre al equipo en Talento con un revisor, que no administra accesos. Su camino feliz y su aislamiento los prueba pedir-acceso.test.ts. No lee nada de un negocio: es del plano de control.",
  "identidad.invitar_al_equipo": PIDE_SUMAR("equipo-invitar.test.ts"),
  "identidad.enviar_otra_vez_al_equipo": PIDE_SUMAR("equipo-invitar.test.ts"),
  "identidad.cambiar_rol_del_equipo": PIDE_SUMAR("equipo-administrar.test.ts"),
  "identidad.devolver_al_equipo": PIDE_SUMAR("equipo-administrar.test.ts"),
  "identidad.cancelar_invitacion_al_equipo": PIDE_QUIENES("equipo-invitar.test.ts"),
  "identidad.quitar_del_equipo": PIDE_QUIENES("equipo-administrar.test.ts"),
  "identidad.corregir_nombre_del_equipo": PIDE_QUIENES("equipo-administrar.test.ts"),
  "identidad.personas_del_equipo": PIDE_QUIENES("equipo-listas.test.ts"),
  "identidad.invitaciones_al_equipo": PIDE_QUIENES("equipo-listas.test.ts"),
  "identidad.roles_que_se_dan_al_invitar": PIDE_QUIENES("equipo-listas.test.ts"),
  "identidad.numeros_del_equipo": PIDE_QUIENES("equipo-listas.test.ts"),
  "identidad.ya_hizo_en_el_equipo": PIDE_SUMAR("equipo-listas.test.ts"),
  "identidad.historial_del_equipo": PIDE_QUIENES("equipo-listas.test.ts"),
  "identidad.ver_invitacion_al_equipo": PIDE_UNA_INVITACION,
  "identidad.aceptar_invitacion_al_equipo": PIDE_UNA_INVITACION,
};

/** Lo que llama a cada puerta por su camino feliz, sacado del recorrido y de los catálogos. */
export interface Camino {
  /** Cada id del recorrido, de los dos negocios: cada uno pasa por cada parámetro uuid. */
  ids: string[];
  /** Los valores de texto, por «esquema.funcion.parametro» o, si no, por «parametro». */
  textos: Readonly<Record<string, string | null>>;
  /** Lo que lleva un parámetro uuid cuando el id del barrido va en otro (la sesión, el local). */
  fijos: Readonly<Record<string, readonly string[]>>;
  /** Una lista de ids que se prueba además de cada id solo, por «esquema.funcion.parametro». */
  listas: Readonly<Record<string, readonly string[]>>;
  /** Los valores jsonb, por nombre del parámetro. */
  jsonb: Readonly<Record<string, string>>;
  /** La versión del consentimiento que rige: con otra, nadie postula. */
  consentimiento: number;
}

const esCursor = (nombre: string) => /despues|cursor/.test(nombre);
const esId = (p: { nombre: string; tipo: string }) =>
  (p.tipo === "uuid" || p.tipo === "uuid[]") && p.nombre !== "p_op_id" && !esCursor(p.nombre);

/** El paso de 30 segundos de ahora: el que el servidor anota tras revisar un código. */
const pasoDeAhora = () => Math.floor(Date.now() / 30_000);

function valor(
  f: Firma,
  p: { nombre: string; tipo: string },
  uuid: string,
  conCursor: boolean,
  version: number,
  c: Camino,
): unknown {
  const { nombre, tipo } = p;
  if (tipo === "uuid") {
    if (nombre === "p_op_id") return crypto.randomUUID();
    if (esCursor(nombre)) return conCursor ? uuid : null;
    return uuid;
  }
  if (tipo === "uuid[]") return [uuid];
  if (tipo === "bigint" && /paso/.test(nombre)) return pasoDeAhora();
  // Los minutos sin uso de la sesión: uno de la lista corta del rol del barrido (RF-NEG-13).
  if (f.funcion === "identidad.cambiar_tiempo_de_sesion" && nombre === "p_minutos") return 60;
  if (nombre === "p_consentimiento") return c.consentimiento;
  // Desde qué año trabaja el negocio: uno que ya llegó (R46).
  if (nombre === "p_desde_anio") return 2014;
  if (["integer", "bigint", "smallint"].includes(tipo))
    return /version/.test(nombre) ? version : /limite/.test(nombre) ? 50 : 1;
  if (tipo === "boolean") return true;
  if (tipo === "text") {
    const clave = `${f.funcion}.${nombre}`;
    return clave in c.textos ? c.textos[clave] : (c.textos[nombre] ?? null);
  }
  if (tipo === "jsonb") return c.jsonb[nombre] ?? "{}";
  if (tipo === "date") return enDias(1);
  if (tipo.startsWith("time without")) return "10:00";
  if (tipo.startsWith("timestamp")) return esCursor(nombre) && !conCursor ? null : new Date();
  return null;
}

/**
 * El tiempo de un caso que barre: miles de llamadas en PGlite, que con los
 * demás archivos corriendo a la vez pasan de los 30 s de vitest. Solos tardan
 * hasta 115 s en una máquina cargada, y con «pnpm verificar» entero pasaban de
 * 180 s sin que nada estuviera roto. El tope solo corta un caso colgado.
 */
export const BARRIDO = 600_000;

/** Las versiones que se prueban: la de una fila nueva y la de una que ya cambió una vez. */
const VERSIONES = [1, 2];

export interface Llamada {
  funcion: string;
  sinRespuesta: boolean;
  sql: string;
  params: unknown[];
}

/** Todas las combinaciones de una lista de opciones por posición. */
const combinar = (opciones: unknown[][]): unknown[][] =>
  opciones.reduce<unknown[][]>((hechas, o) => hechas.flatMap((h) => o.map((v) => [...h, v])), [[]]);

/**
 * Cada forma de llamar a cada función: cada id del recorrido en cada
 * parámetro uuid (los demás con su valor fijo, si lo tienen), sin cursor y
 * con cursor, y con cada versión.
 */
export function llamadas(firmas: readonly Firma[], c: Camino): Llamada[] {
  const todas: Llamada[] = [];
  for (const f of firmas) {
    const args = f.params.map((p, i) => `$${i + 1}::${p.tipo}`).join(", ");
    const sql = f.sinRespuesta
      ? `select coalesce((select ${f.funcion}(${args}))::text, '') as salida`
      : `select coalesce(json_agg(r)::text, '') as salida from (select * from ${f.funcion}(${args})) r`;
    const posiciones = f.params.flatMap((p, i) => (esId(p) ? [i] : []));
    const conCursor = f.params.some((p) => esCursor(p.nombre));
    const conVersion = f.params.some((p) => /version/.test(p.nombre));
    const vistas = new Set<string>();
    for (const id of posiciones.length > 0 ? c.ids : [""])
      for (const j of posiciones.length > 0 ? posiciones : [-1])
        for (const cursor of conCursor ? [false, true] : [false])
          for (const version of conVersion ? VERSIONES : [1]) {
            const opciones = f.params.map((p, i) => {
              if (esId(p) && i !== j) {
                const fijos = c.fijos[p.nombre];
                if (fijos) return [...fijos];
              }
              const lista = p.tipo === "uuid[]" && c.listas[`${f.funcion}.${p.nombre}`];
              const uno = valor(f, p, id, cursor, version, c);
              return lista ? [uno, [...lista]] : [uno];
            });
            for (const params of combinar(opciones)) {
              // El op_id es nuevo en cada una: no cuenta para repetir.
              const clave = JSON.stringify(
                params.map((v, i) => (f.params[i]?.nombre === "p_op_id" ? "" : v)),
              );
              if (vistas.has(clave)) continue;
              vistas.add(clave);
              todas.push({ funcion: f.funcion, sinRespuesta: f.sinRespuesta, sql, params });
            }
          }
  }
  return todas;
}

/** El texto de un error de la base: su mensaje, su detalle y su pista, que también salen. */
const textoDelError = (e: unknown) => {
  const x = e as { message?: unknown; detail?: unknown; hint?: unknown };
  return [x.message, x.detail, x.hint].filter((t) => typeof t === "string").join("\n");
};

/**
 * Corre cada llamada en su punto de guardado y la deshace: ninguna cambia lo
 * que ve la siguiente. revisar mira lo que sale: si respondió, su salida,
 * antes de deshacer y con lo que la llamada dejó escrito; si dio un error, el
 * texto del error (mensaje, detalle y pista), ya deshecha. Devuelve las
 * funciones que respondieron sin error.
 */
export async function enCadaLlamada(
  db: PGlite,
  todas: readonly Llamada[],
  revisar: (l: Llamada, salida: string, conError: boolean) => Promise<void>,
): Promise<Set<string>> {
  const respondieron = new Set<string>();
  for (const l of todas) {
    let error: string | null = null;
    await db.exec("savepoint llamada");
    try {
      let salida = "";
      try {
        salida = (await db.query<{ salida: string }>(l.sql, l.params)).rows[0]?.salida ?? "";
      } catch (e) {
        if (typeof (e as { code?: unknown }).code !== "string") throw e;
        error = textoDelError(e);
      }
      if (error === null) {
        respondieron.add(l.funcion);
        await revisar(l, salida, false);
      }
    } finally {
      await db.exec("rollback to savepoint llamada");
    }
    if (error !== null) await revisar(l, error, true);
  }
  return respondieron;
}

/** Corre fn como la aplicación con el negocio abierto por el portero, y lo deshace todo. */
export async function comoNegocio<T>(db: PGlite, g: Negocio, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, g.cuenta, g.negocio]);
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

/** Corre fn como la aplicación con la persona abierta por el portero (sin negocio), y lo deshace todo. */
export async function comoPersona<T>(db: PGlite, cuenta: string, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

/** Corre fn como la aplicación con la persona del equipo abierta, y lo deshace todo. */
export async function comoEquipo<T>(db: PGlite, t: Equipo, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

/** Un contexto en que el barrido llama a todo: un negocio, una persona o el equipo. */
export type Contexto =
  | { tipo: "negocio"; g: Negocio }
  | { tipo: "persona"; cuenta: string }
  | { tipo: "equipo"; t: Equipo };

/** Corre fn como la aplicación en el contexto, y lo deshace todo. */
export function enContextoDelBarrido<T>(db: PGlite, c: Contexto, fn: () => Promise<T>): Promise<T> {
  if (c.tipo === "negocio") return comoNegocio(db, c.g, fn);
  if (c.tipo === "persona") return comoPersona(db, c.cuenta, fn);
  return comoEquipo(db, c.t, fn);
}

/**
 * Las personas que el barrido abre: la que tiene la entrevista aceptada y la
 * conversación, y la que tiene una entrevista propuesta y la invitación de A.
 * Ninguna tiene nada con B. Son dos y no todas: cada barrido suma errores, y
 * PGlite 0.4.6 deja de responder pasados unos 12 400 errores por base
 * («ERRORDATA_STACK_SIZE exceeded»). Por eso cada una y el equipo corren en la suya.
 */
export const personasDeA = (r: DosNegocios): string[] => [
  r.conEntrevista.p.cuenta,
  r.propuesta.p.cuenta,
];

/**
 * Cada contexto que barren las pruebas de salida con sus revisiones: el
 * negocio A y las personas de A (salida-aislamiento: nada de B) y el equipo
 * (salida-vista-anotada: nada de ninguna persona).
 */
export const contextosDelBarrido = (r: DosNegocios, t: Equipo): Contexto[] => [
  { tipo: "negocio", g: r.a },
  ...personasDeA(r).map((cuenta) => ({ tipo: "persona" as const, cuenta })),
  { tipo: "equipo", t },
];

/**
 * Una huella de todo lo de B: cada fila de cada tabla con su negocio en
 * tenant_id o negocio_id, y cada fila de cada tabla con cuenta_id de una
 * persona de B. Se lee como el dueño de la base, sin seguridad por fila, en
 * un punto de guardado que se deshace.
 */
export async function huellaDeB(db: PGlite, r: DosNegocios): Promise<string> {
  await db.exec("savepoint huella");
  try {
    await db.exec("reset role");
    if (!sqlDeLaHuella) {
      const cols = await db.query<{ tabla: string; columna: string }>(
        `select format('%I.%I', n.nspname, c.relname) as tabla, a.attname as columna
           from pg_catalog.pg_attribute a
           join pg_catalog.pg_class c on c.oid = a.attrelid
           join pg_catalog.pg_namespace n on n.oid = c.relnamespace
          where c.relkind in ('r', 'p') and a.attnum > 0 and not a.attisdropped
            and n.nspname not in ('pg_catalog', 'information_schema')
            and a.attname in ('tenant_id', 'negocio_id', 'cuenta_id')
          order by 1, 2`,
      );
      sqlDeLaHuella = `select concat_ws('|', ${cols.rows
        .map(
          ({ tabla, columna }) =>
            `(select md5(coalesce(string_agg(x::text, ',' order by x::text), '')) from ${tabla} x where x.${columna} = ${columna === "cuenta_id" ? "any($2::uuid[])" : "$1"})`,
        )
        .join(", ")}) as h`;
    }
    const q = await db.query<{ h: string }>(sqlDeLaHuella, [r.b.negocio, r.cuentasDeB]);
    return q.rows[0]?.h ?? "";
  } finally {
    await db.exec("rollback to savepoint huella");
  }
}
let sqlDeLaHuella: string | null = null;

/** Lo que A nunca debe ver: lo de B que no está en su aviso público. */
export const privadasDeB = (r: DosNegocios) =>
  r.marcasDeB.filter((m) => !r.publicasDeB.includes(m));

/**
 * Las funciones que sí escriben algo sobre B desde otro contexto, con su
 * motivo. Lo que escriben no se le muestra a quien llama.
 */
export const ESCRIBEN_SOBRE_B: Readonly<Record<string, string>> = {
  "empleo.postular":
    "la persona postula a cualquier aviso a la vista, también al de B: desde R11 la postulación y su primer paso guardan el negocio dueño del aviso, que las recibe, y a quien postula solo le responde lo suyo (RF-TAL-08)",
  "empleo.reportar_aviso":
    "cualquiera reporta un aviso a la vista, con su cuenta o sin ella: el reporte entra al caso de ese aviso en la cola del equipo y responde solo «recibido» (RF-TAL-17)",
};

/**
 * El barrido de RNF-SEG-01 en un contexto que no es de B (el negocio A o una
 * persona de A): cada llamada con cada id. Es fuga lo que sale con algo
 * privado de B, en la respuesta o en el texto del error (salvo lo que la
 * misma llamada llevaba: el id que se le pasó), y toda llamada que cambia lo
 * de B (huellaDeB antes y después, dentro del punto de guardado), también la
 * de una función que no devuelve nada, salvo las de ESCRIBEN_SOBRE_B.
 */
export async function fugasDeB(
  db: PGlite,
  r: DosNegocios,
  c: Contexto,
  firmas: readonly Firma[],
): Promise<{ fugas: string[]; respondieron: Set<string> }> {
  const privadas = privadasDeB(r);
  const fugas: string[] = [];
  const respondieron = await enContextoDelBarrido(db, c, async () => {
    const antes = await huellaDeB(db, r);
    return enCadaLlamada(db, llamadas(firmas, r.camino), async (l, salida, conError) => {
      const llamada = `${l.funcion}(${JSON.stringify(l.params)})`;
      for (const m of halladas(salida, queNoLlevaba(l.params, privadas)))
        fugas.push(`${llamada}${conError ? " en su error" : ""}: ${m}`);
      if (!conError && !(l.funcion in ESCRIBEN_SOBRE_B) && (await huellaDeB(db, r)) !== antes)
        fugas.push(`${llamada} cambió lo de B`);
    });
  });
  return { fugas, respondieron };
}

// ---------------------------------------------------------------------------
// Lo que queda de una persona olvidada (RF-TAL-16)
// ---------------------------------------------------------------------------

/**
 * Las columnas que siguen guardando la cuenta olvidada, cada una con su
 * motivo (02, clase persona; RF-TAL-16). Nada más puede guardarla.
 */
export const GUARDAN_LA_CUENTA: Readonly<Record<string, string>> = {
  "control.cuenta.id":
    "la fila de la cuenta queda, vacía y eliminada, para que nada que la cite falle: su id no cambia y solo se vacía (02, clase persona)",
  "control.cuenta.actualizado_por":
    "el sello de la propia fila de la cuenta, que ella misma cambió; no dice nada de nadie más",
  "control.proveedor_cuenta.cuenta_id":
    "la fila de su proveedor queda con el identificador de Google cambiado por «olvidado:…», para que no vuelva a entrar con él",
  "control.sesion.cuenta_id": "sus sesiones quedan cerradas y sin el navegador",
  "control.cuenta.correo":
    "el correo no admite vacío y es único: queda «olvidado:<id>», con el id de la propia fila, que ya queda",
  "control.direccion_verificada.verificada_por":
    "quien fue del equipo de Coddvisor y marcó la dirección de un local sigue en la marca, como en lo anotado por el equipo (control.lectura_del_equipo.cuenta_id y control.revision_del_equipo.resuelto_por), hasta que el trabajo anonimizar_vencidos la vacía pasados los años de talento.anios_con_nombre_en_lo_anotado; antes de ese plazo la base no deja vaciarla (R13, RF-TAL-25)",
};

/** Quita lo que una columna de GUARDAN_LA_CUENTA guarda de la cuenta: eso tiene su motivo. */
export const sinExcepciones = (hallados: string[], cuenta: string) =>
  hallados.filter((h) => {
    const [columna, valor] = h.split(": ");
    return !(valor === cuenta && (columna ?? "") in GUARDAN_LA_CUENTA);
  });

/**
 * Las columnas que guardan el resumen de la cuenta olvidada, con su motivo.
 * Guardan exactamente sha256(cuenta), nada más: el resumen no es la cuenta y
 * no se vuelve atrás, pero cualquier otro valor en esa columna es un resto.
 */
export const GUARDAN_SU_RESUMEN: Readonly<Record<string, string>> = {
  "control.olvido.resumen":
    "el resumen de la cuenta olvidada, para volver a olvidarla después de restaurar una copia (RF-TAL-16, RNF-SEG-04). Es [personal] desde la decisión 12 del plan de R21: una integrante olvidada conserva su cuenta con su nombre y su correo, y con el id de la cuenta cualquiera calcula este resumen. Se queda igual: sin él, una copia restaurada la devolvería",
};

/** Cada columna de cada tabla, con su tipo y si su comentario la marca personal o sensible. */
export async function columnas(db: PGlite) {
  return (
    await db.query<{ tabla: string; columna: string; tipo: string; marcada: boolean }>(
      `select format('%I.%I', n.nspname, c.relname) as tabla, a.attname as columna,
              pg_catalog.format_type(a.atttypid, null) as tipo,
              coalesce(pg_catalog.col_description(c.oid, a.attnum) ~ '^\\[(personal|sensible)\\]', false) as marcada
         from pg_catalog.pg_attribute a
         join pg_catalog.pg_class c on c.oid = a.attrelid
         join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind in ('r', 'p') and a.attnum > 0 and not a.attisdropped
          and n.nspname not in ('pg_catalog', 'information_schema')
        order by 1, 2`,
    )
  ).rows;
}
export type Columna = Awaited<ReturnType<typeof columnas>>[number];

/** Dónde aparece cada valor, en las columnas dadas, leyéndolas como texto. */
export async function dondeAparece(
  db: PGlite,
  cols: readonly { tabla: string; columna: string }[],
  valores: readonly string[],
): Promise<string[]> {
  const hallados: string[] = [];
  for (const { tabla, columna } of cols) {
    const q = await db.query<{ v: string }>(
      `select v from unnest($1::text[]) v
        where exists (select 1 from ${tabla} x where strpos(x."${columna}"::text, v) > 0)`,
      [valores],
    );
    for (const { v } of q.rows) hallados.push(`${tabla}.${columna}: ${v}`);
  }
  return hallados;
}

/**
 * Los restos en columnas marcadas [personal] o [sensible]: sus datos y el
 * resumen de su cuenta. El resumen en una columna de GUARDAN_SU_RESUMEN, que
 * es [personal] y lo guarda a propósito, no es resto; que no guarde nada más
 * lo revisa restosDeTexto.
 */
export async function restosMarcados(
  db: PGlite,
  todas: readonly Columna[],
  cuenta: string,
  marcas: readonly string[],
): Promise<string[]> {
  const resumen = sha256(cuenta);
  return sinExcepciones(
    await dondeAparece(
      db,
      todas.filter((c) => c.marcada),
      [...marcas, resumen],
    ),
    cuenta,
  ).filter((h) => {
    const [columna, valor] = h.split(": ");
    return !(valor === resumen && (columna ?? "") in GUARDAN_SU_RESUMEN);
  });
}

/**
 * Los restos en cualquier columna de texto. En una columna de
 * GUARDAN_SU_RESUMEN, el resumen de la cuenta no es resto solo si la fila lo
 * guarda exactamente; cualquier otro valor que la nombre, sí.
 */
export async function restosDeTexto(
  db: PGlite,
  todas: readonly Columna[],
  cuenta: string,
  marcas: readonly string[],
): Promise<string[]> {
  const deTexto = todas.filter((c) =>
    ["text", "jsonb", "json", "text[]", "character varying"].includes(c.tipo),
  );
  const resumen = sha256(cuenta);
  const hallados = sinExcepciones(
    await dondeAparece(db, deTexto, [...marcas, cuenta, resumen]),
    cuenta,
  );
  const restos: string[] = [];
  for (const h of hallados) {
    const [columna, valor] = h.split(": ");
    if (valor === resumen && (columna ?? "") in GUARDAN_SU_RESUMEN) {
      const punto = (columna ?? "").lastIndexOf(".");
      const otras = await db.query<{ n: number }>(
        `select count(*)::int as n from ${(columna ?? "").slice(0, punto)} x
          where strpos(x."${(columna ?? "").slice(punto + 1)}"::text, $1) > 0
            and x."${(columna ?? "").slice(punto + 1)}"::text <> $1`,
        [resumen],
      );
      if ((otras.rows[0]?.n ?? 0) === 0) continue;
    }
    restos.push(h);
  }
  return restos;
}

/** Las columnas uuid que guardan la cuenta sin un motivo en GUARDAN_LA_CUENTA. */
export async function restosDeLaCuenta(
  db: PGlite,
  todas: readonly Columna[],
  cuenta: string,
): Promise<string[]> {
  const uuids = todas.filter((c) => c.tipo === "uuid" || c.tipo === "uuid[]");
  return (await dondeAparece(db, uuids, [cuenta]))
    .map((h) => h.split(":")[0] ?? "")
    .filter((h) => !(h in GUARDAN_LA_CUENTA));
}

/** Las tres revisiones de olvidar juntas: todo resto que cualquiera de ellas halla. */
export async function restosDe(
  db: PGlite,
  cuenta: string,
  marcas: readonly string[],
): Promise<string[]> {
  const todas = await columnas(db);
  return [
    ...(await restosMarcados(db, todas, cuenta, marcas)),
    ...(await restosDeTexto(db, todas, cuenta, marcas)),
    ...(await restosDeLaCuenta(db, todas, cuenta)),
  ];
}

/** La huella firmada con que identidad guarda una invitación pendiente (con el correo). */
export async function huellaDeInvitacion(db: PGlite, correo: string, g: Negocio): Promise<string> {
  const q = await db.query<{ h: string }>(
    "select identidad.huella(jsonb_build_object('correo', lower(btrim($1::text)), 'rol', 'vendedor', 'local', $2::uuid)) as h",
    [correo, g.local],
  );
  return q.rows[0]?.h as string;
}

/** El SHA-256 en hexadecimal: la forma en que una huella podría guardar un dato. */
export const sha256 = (t: string) => createHash("sha256").update(t).digest("hex");
