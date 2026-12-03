// Lo que comparten las pruebas de la comunidad y el modo de prueba local: la
// base en memoria con la llave del portero de prueba, la comunidad del Perú
// abierta para leer y escribir, y gente que publica, responde y marca por las
// mismas puertas que usará el servicio, cada puerta en su propia transacción.

import { randomBytes, randomUUID } from "node:crypto";
import type { Transaccion } from "#nucleo";
import { campoTexto, campoTextoOpcional, campoUuid, campoUuidOpcional, type Firmador } from "#modulos/identidad";
import { crearBase, llaveDelPortero, nuevaCuenta, registrar, ROL_DE_ENTRADA, transaccionDe, uuid7, type Base } from "../../identidad/pruebas/apoyo.ts";
// @ts-expect-error: las ayudas de las pruebas de la base son JavaScript y no declaran tipos.
import { anexarApertura as anexarAperturaSinTipos, esperarQueLaHoraPase as esperarQueLaHoraPaseSinTipos } from "../../../base-de-datos/pruebas/apoyo.mjs";

export { uuid7, type Base };

export const PAIS = "PE";

export interface Persona {
  readonly cuenta: string;
  readonly perfil: string;
  readonly nombre: string;
}

export interface DatosDelPerfil {
  readonly rol?: string | null;
  readonly rubro?: string | null;
  readonly region?: string | null;
  readonly tamano?: string | null;
}

/** Lo que permite una fila de la apertura de un país. */
export interface Apertura {
  readonly leer: boolean;
  readonly escribir: boolean;
}

export interface Comunidad {
  readonly db: Base;
  readonly firmar: Firmador;
  /** La base como la ve la aplicación, para leer como lo hace el servicio. */
  comoLaAplicacion<R>(accion: (t: Transaccion) => Promise<R>): Promise<R>;
  /** Hace algo como quien migra: preparar lo que la aplicación no puede. */
  comoQuienMigra<R>(accion: (t: Transaccion) => Promise<R>): Promise<R>;
  persona(nombre: string, datos?: DatosDelPerfil): Promise<Persona>;
  publicar(p: Persona, opciones?: { readonly tipo?: "pregunta" | "corto"; readonly espacio?: string; readonly segundo?: string | null; readonly texto?: string }): Promise<string>;
  responder(p: Persona, padre: string, texto?: string): Promise<string>;
  marcar(p: Persona, aporte: string, marcada?: boolean): Promise<void>;
  elegir(p: Persona, pregunta: string, respuesta: string | null): Promise<void>;
  retirar(p: Persona, aporte: string): Promise<void>;
  /** Abre o cierra la comunidad del país desde ahora: una fila nueva de la apertura, que solo se anexa. */
  anexarApertura(apertura: Apertura): Promise<void>;
  /**
   * Espera a que la hora de la base pase la de un aporte. La base en memoria la
   * mide en milésimas: sin esperar, dos respuestas seguidas pueden caer en la
   * misma y salir en cualquier orden entre sí. En Postgres, que la mide en
   * millonésimas, la segunda llega siempre después.
   */
  esperarQueLaHoraPase(aporte: string): Promise<void>;
  /** Publica sin firma y lo saca en su tanda. Devuelve su id público. */
  publicadoSinFirma(p: Persona, opciones?: { readonly texto?: string; readonly caso?: DatosDelPerfil }): Promise<string>;
  /** Pone una publicación más vieja, como si hubiera salido hace `horas`. */
  envejecer(aporte: string, horas: number): Promise<void>;
  cerrar(): Promise<void>;
}

const PREGUNTA = "¿Cómo cuadro la caja cuando un cliente me paga con Yape?";
const RESPUESTA = "Yo anoto cada pago de Yape en el cuaderno y lo cruzo al cerrar.";
const SIN_FIRMA = "Me llegó una multa de SUNAT y no sé si la puedo fraccionar.";

/**
 * La base en memoria mide la hora en milésimas: antes de escribir algo que se
 * ordena o se identifica por su hora, se espera a que pase la anterior
 * (base-de-datos/pruebas/apoyo.mjs).
 */
const anexarLaApertura = anexarAperturaSinTipos as (db: Base, pais: string, apertura: Apertura) => Promise<void>;
const esperarLaHora = esperarQueLaHoraPaseSinTipos as (db: Base, instante: string, parametros: readonly unknown[]) => Promise<void>;

/** La comunidad sobre la base en memoria, abierta en el Perú. */
export async function crearComunidad(): Promise<Comunidad> {
  const db = await crearBase();
  const { firmar } = await llaveDelPortero(db);
  // Más nueva que la fila de cualquier migración que abra el Perú, porque rige la más reciente.
  await anexarLaApertura(db, PAIS, { leer: true, escribir: true });

  // Una puerta a la vez, cada una en su transacción, como el servicio.
  let enCurso: Promise<unknown> = Promise.resolve();
  async function enFila<R>(accion: () => Promise<R>): Promise<R> {
    const turno = enCurso.then(accion, accion);
    enCurso = turno.catch(() => undefined);
    return await turno;
  }
  async function enTransaccion<R>(rol: string | null, accion: (t: Transaccion) => Promise<R>): Promise<R> {
    return await enFila(async () => {
      await db.exec("begin");
      try {
        if (rol !== null) await db.exec(`set local role ${rol}`);
        const r = await accion(transaccionDe(db));
        await db.exec("commit");
        return r;
      } catch (error) {
        await db.exec("rollback");
        throw error;
      }
    });
  }
  const comoLaAplicacion = async <R>(accion: (t: Transaccion) => Promise<R>): Promise<R> => await enTransaccion(ROL_DE_ENTRADA, accion);
  const comoQuienMigra = async <R>(accion: (t: Transaccion) => Promise<R>): Promise<R> => await enTransaccion(null, accion);

  async function puerta(texto: string, proposito: string, campos: readonly Uint8Array[], valores: readonly unknown[]): Promise<void> {
    await comoLaAplicacion(async (t) => {
      const f = await firmar(proposito, campos);
      await t.consultar(texto, [...valores, f.venceS, f.numero, f.firma] as never);
    });
  }

  const comunidad: Comunidad = {
    db,
    firmar,
    comoLaAplicacion,
    comoQuienMigra,
    async persona(nombre, datos = {}) {
      const cuenta = nuevaCuenta(nombre);
      await enFila(async () => { await registrar(db, firmar, cuenta); });
      const perfil = uuid7();
      const rol = datos.rol === undefined ? "duena" : datos.rol;
      const rubro = datos.rubro === undefined ? "bodega" : datos.rubro;
      const region = datos.region === undefined ? "arequipa" : datos.region;
      const tamano = datos.tamano === undefined ? "2-5" : datos.tamano;
      await puerta(
        "select comunidad.crear_perfil($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
        "comunidad_crear_perfil",
        [campoUuid(perfil), campoUuid(cuenta.id), campoTexto(nombre), campoTextoOpcional(rol), campoTextoOpcional(rubro),
          campoTextoOpcional(region), campoTextoOpcional(tamano), campoTexto(PAIS)],
        [perfil, cuenta.id, nombre, rol, rubro, region, tamano, PAIS],
      );
      return { cuenta: cuenta.id, perfil, nombre };
    },
    async publicar(p, { tipo = "pregunta", espacio = "caja", segundo = null, texto = PREGUNTA } = {}) {
      const id = uuid7();
      await puerta(
        "select comunidad.publicar($1, $2, $3, $4, $5, $6, $7, $8, $9)",
        "comunidad_publicar",
        [campoUuid(id), campoUuid(p.cuenta), campoTexto(tipo), campoTexto(espacio), campoTextoOpcional(segundo), campoTexto(texto)],
        [id, p.cuenta, tipo, espacio, segundo, texto],
      );
      return id;
    },
    async responder(p, padre, texto = RESPUESTA) {
      const id = uuid7();
      await puerta(
        "select comunidad.responder($1, $2, $3, $4, $5, $6, $7)",
        "comunidad_responder",
        [campoUuid(id), campoUuid(p.cuenta), campoUuid(padre), campoTexto(texto)],
        [id, p.cuenta, padre, texto],
      );
      return id;
    },
    async marcar(p, aporte, marcada = true) {
      await puerta(
        "select comunidad.marcar($1, $2, $3, $4, $5, $6)",
        "comunidad_marcar",
        [campoUuid(p.cuenta), campoUuid(aporte), campoTexto(marcada ? "si" : "no")],
        [p.cuenta, aporte, marcada],
      );
    },
    async elegir(p, pregunta, respuesta) {
      await puerta(
        "select comunidad.elegir($1, $2, $3, $4, $5, $6)",
        "comunidad_elegir",
        [campoUuid(p.cuenta), campoUuid(pregunta), campoUuidOpcional(respuesta)],
        [p.cuenta, pregunta, respuesta],
      );
    },
    async retirar(p, aporte) {
      await puerta("select comunidad.retirar($1, $2, $3, $4, $5)", "comunidad_retirar", [campoUuid(p.cuenta), campoUuid(aporte)], [p.cuenta, aporte]);
    },
    // Fuera de toda transacción, como quien migra: cada vuelta de la espera es la suya, y en ellas now() avanza.
    async anexarApertura(apertura) {
      await enFila(async () => { await anexarLaApertura(db, PAIS, apertura); });
    },
    async esperarQueLaHoraPase(aporte) {
      await enFila(async () => { await esperarLaHora(db, "select publicado_en from comunidad.aporte where id = $1", [aporte]); });
    },
    async publicadoSinFirma(p, { texto = SIN_FIRMA, caso = {} } = {}) {
      const id = randomUUID();
      const huella = new Uint8Array(await crypto.subtle.digest("SHA-256", randomBytes(32)));
      const rubro = caso.rubro ?? null;
      const region = caso.region ?? null;
      const tamano = caso.tamano ?? null;
      await puerta(
        "select comunidad.publicar_sin_firma($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)",
        "comunidad_publicar_sin_firma",
        [campoUuid(id), campoUuid(p.cuenta), campoTexto("pregunta"), campoTexto("sunat"), huella,
          campoTextoOpcional(rubro), campoTextoOpcional(region), campoTextoOpcional(tamano), campoTexto(texto)],
        [id, p.cuenta, "pregunta", "sunat", huella, rubro, region, tamano, texto],
      );
      // La tanda llega: quien migra pone en el pasado la hora de esta, y se saca.
      await comoQuienMigra(async (t) => {
        await t.consultar(`update comunidad.sin_firma set tanda_en = date_trunc('minute', now()) - interval '30 minutes' where id = $1`, [id]);
      });
      for (;;) {
        const hizo = await comoLaAplicacion(async (t) => {
          const f = await firmar("comunidad_sacar_la_tanda", []);
          const [fila] = await t.consultar("select comunidad.sacar_la_tanda($1, $2, $3) as hizo", [f.venceS, f.numero, f.firma]);
          return fila?.["hizo"] === 1;
        });
        if (!hizo) break;
      }
      const [fila] = await comoQuienMigra(async (t) => await t.consultar("select aporte_id::text as aporte_id from comunidad.sin_firma where id = $1", [id]));
      const publico = fila?.["aporte_id"];
      if (typeof publico !== "string") throw new Error("Lo sin firma no salió en su tanda.");
      return publico;
    },
    async envejecer(aporte, horas) {
      await comoQuienMigra(async (t) => {
        await t.consultar(`update comunidad.aporte set publicado_en = publicado_en - make_interval(hours => $2) where id = $1`, [aporte, horas]);
        // Las listas y su puntaje salen de los aportes: se rehacen, como lo haría quien migra.
        await t.consultar("select comunidad.reconstruir_hilos()", []);
      });
    },
    async cerrar() {
      await db.close();
    },
  };
  // Lo que cargaron las migraciones ya es de antes, como en una base real.
  await esperarQueLoCargadoQuedeAtras(db, PAIS);
  return comunidad;
}

/**
 * Espera a que lo que se publique desde ahora sea más nuevo, para «Lo que más
 * sirvió», que todo lo que ya está en las listas del país. En una base real, lo
 * que cargan las migraciones (el contenido del equipo y las guías) se cargó
 * días antes. Aquí se cargó recién, y el puntaje mide la novedad en pasos de
 * una fracción de segundo: una pregunta de una prueba puede caer en el mismo
 * paso, empatar con las decenas de preguntas del equipo y, desempatada por su
 * id, quedar fuera de la primera página. Cada vuelta es su propia transacción,
 * para que now() avance.
 */
async function esperarQueLoCargadoQuedeAtras(db: Base, pais: string): Promise<void> {
  for (let intento = 0; intento < 1000; intento += 1) {
    const { rows } = await db.query(`
      select coalesce(comunidad.puntaje(0, now(), d.dias)
                      > comunidad.puntaje(0, (select max(h.publicado_en) from comunidad.hilo h where h.pais_codigo = $1), d.dias), true) as paso
      from (select comunidad.ajuste_vigente($1, 'dias_por_decena_de_puntaje') as dias) d`, [pais]);
    if (rows[0]?.["paso"] === true) return;
    await new Promise((listo) => { setTimeout(listo, 1); });
  }
  throw new Error("Lo que se publique ahora no queda más nuevo que lo que cargaron las migraciones.");
}
