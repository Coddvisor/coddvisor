// El migrador: lleva a una base real las migraciones nuevas de paquetes/base, y
// nada más (R9, T34; plan de R9, decisión 11; HAB-06).
//
// Nadie ejecuta SQL a mano en una base real (BD-15, CLAUDE.md regla 5): las
// migraciones llegan por aquí, desde la revisión automática de GitHub. Este
// archivo decide QUÉ se aplica y arma el texto de cada transacción; quién habla
// con la base es un «ejecutor» que llega de afuera (postgres.js en
// aplicaciones/servidor/src/migrar-talento.ts, PGlite en las pruebas). Así la
// lógica se prueba entera sin una base real.
//
// Qué hace, en orden:
//   1. Comprueba que cada archivo coincide con su huella en
//      migraciones.candado.json, y que no hay archivos sin sellar ni huellas
//      sin archivo.
//   2. Lee de la base el registro de lo aplicado (control.migracion_aplicada).
//      Toda migración anotada tiene que existir con la misma huella, y lo nuevo
//      va siempre después de lo último aplicado. Una migración anotada que este
//      repositorio no conoce es de otra base (la del sistema): se detiene.
//   3. Aplica en orden solo lo nuevo, cada archivo en su transacción, junto con
//      la fila que lo anota. Si un archivo falla, su transacción se deshace
//      entera y el migrador se detiene: lo siguiente no se aplica.
//   4. Al terminar siembra el país (el Perú: la moneda, los parámetros legales
//      y los medios de cobro). La siembra se puede repetir sin daño: lo nuevo
//      que traiga el paquete del país entra con la corrida siguiente.
//
// La primera vez la base no tiene registro (lo crea una migración). Entonces
// aplica en UNA transacción todo lo anterior al registro y el registro mismo, y
// anota todo junto: si algo falla, la base queda como estaba. Si la base no
// tiene registro pero sí tablas de Coddvisor, alguien la tocó por otro camino:
// el migrador no adivina y se detiene.
//
// Lo que NO hace, a propósito: deshacer una migración (solo agregan, BD-15),
// saltarse una que falló, ni aplicar un archivo que no esté sellado.
//
// El registro de cada corrida es público, como el repositorio. Nada de lo que
// se escribe aquí puede llevar la conexión, una clave ni un dato de un negocio.
import { type Migracion, revisarNombres } from "./aplicar.ts";
import { type Candado, huella } from "./candado.ts";

/** Lo que el migrador necesita de una base: leer y aplicar un guion. Lo trae quien lo corre. */
export interface Ejecutor {
  /** Una consulta, con parámetros si hacen falta. Devuelve las filas como texto. */
  consultar(sql: string, params?: readonly unknown[]): Promise<(string | null)[][]>;
  /** Un guion que trae su propio begin y commit. Si falla, la base deshace la transacción abierta. */
  aplicar(guion: string): Promise<void>;
}

/** Lo que siembra el país: recibe cómo ejecutar una sentencia con parámetros. */
export type Sembrar = (
  ejecutar: (sql: string, params: readonly unknown[]) => Promise<unknown>,
) => Promise<void>;

/** La migración que crea el registro. Lo anterior a ella, y ella, se aplican juntos la primera vez. */
export const MIGRACION_DEL_REGISTRO = "20261231090000_registro_de_migraciones.sql";
export const TABLA_DEL_REGISTRO = "control.migracion_aplicada";
/** Existe en toda base que recibió alguna migración de Coddvisor: la crean los cimientos. */
export const TABLA_DE_LOS_CIMIENTOS = "nucleo.tabla_registrada";

/** Cuánto espera una migración por un candado antes de rendirse, para no dejar encoladas las consultas de la aplicación detrás de ella. */
export const ESPERA_POR_UN_CANDADO = "10s";

const ESPERA = /^[0-9]+(ms|s)$/;
const ROL = /^[a-z_][a-z0-9_]*$/;
const HUELLA = /^[0-9a-f]{64}$/;
const NOMBRE = /^[0-9]{14}_[a-z0-9]+(_[a-z0-9]+)*\.sql$/;

export class FaltaDelMigrador extends Error {
  readonly faltas: readonly string[];
  constructor(faltas: readonly string[]) {
    super(
      ["El migrador se detuvo sin tocar la base:", ...faltas.map((f) => `  - ${f}`)].join("\n"),
    );
    this.name = "FaltaDelMigrador";
    this.faltas = faltas;
  }
}

export interface Aplicada {
  readonly nombre: string;
  readonly huella: string;
}

export interface EstadoDeLaBase {
  readonly hayRegistro: boolean;
  readonly hayCimientos: boolean;
  readonly aplicadas: readonly Aplicada[];
  readonly version: string;
}

/** Lee de la base qué hay. Las consultas son textos fijos: no llevan nada que venga de afuera. */
export async function leerEstado(ejecutor: Ejecutor): Promise<EstadoDeLaBase> {
  const [fila] = await ejecutor.consultar(
    `select case when to_regclass('${TABLA_DEL_REGISTRO}') is null then 'no' else 'si' end,
            case when to_regclass('${TABLA_DE_LOS_CIMIENTOS}') is null then 'no' else 'si' end,
            pg_catalog.current_setting('server_version')`,
  );
  const hayRegistro = fila?.[0] === "si";
  const aplicadas = hayRegistro
    ? (
        await ejecutor.consultar(
          `select nombre, pg_catalog.encode(huella, 'hex') from ${TABLA_DEL_REGISTRO} order by nombre`,
        )
      ).map(([nombre, h]) => ({ nombre: nombre ?? "", huella: h ?? "" }))
    : [];
  return { hayRegistro, hayCimientos: fila?.[1] === "si", aplicadas, version: fila?.[2] ?? "" };
}

const enOrden = (a: Migracion, b: Migracion) =>
  a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0;

export interface EntradaDelPlan {
  readonly migraciones: readonly Migracion[];
  readonly candado: Candado;
  readonly aplicadas: readonly Aplicada[];
  readonly hayRegistro: boolean;
  readonly hayCimientos: boolean;
  /** Solo las pruebas con un conjunto pequeño la cambian. */
  readonly migracionDelRegistro?: string;
}

export interface Plan {
  readonly faltas: string[];
  /** La primera vez: lo anterior al registro y el registro, que van en una sola transacción. */
  readonly inicio: Migracion[];
  /** Lo demás, cada archivo en su transacción. */
  readonly pendientes: Migracion[];
}

/**
 * Decide qué se aplica. Junta todas las faltas antes de detenerse, para que
 * quien lee el registro de la corrida las vea todas de una vez.
 */
export function planear(e: EntradaDelPlan): Plan {
  const delRegistro = e.migracionDelRegistro ?? MIGRACION_DEL_REGISTRO;
  const faltas: string[] = [...revisarNombres(e.migraciones)];
  const porNombre = new Map(e.migraciones.map((m) => [m.nombre, m]));
  const ordenadas = [...e.migraciones].sort(enOrden);

  for (const m of ordenadas) {
    const sellada = e.candado[m.nombre];
    if (!sellada) faltas.push(`${m.nombre} no está sellada en migraciones.candado.json.`);
    else if (sellada !== huella(m.sql))
      faltas.push(
        `${m.nombre} no coincide con su huella en migraciones.candado.json: cambió después de sellarse.`,
      );
  }
  for (const nombre of Object.keys(e.candado)) {
    if (!porNombre.has(nombre))
      faltas.push(`${nombre} está en migraciones.candado.json pero el archivo no existe.`);
  }

  for (const a of e.aplicadas) {
    const m = porNombre.get(a.nombre);
    if (!m) {
      faltas.push(
        `La base tiene aplicada ${a.nombre}, que no está en el repositorio. Puede ser la de otra base (la del sistema): este migrador solo lleva las migraciones de Talento y no la toca.`,
      );
    } else if (huella(m.sql) !== a.huella) {
      faltas.push(
        `${a.nombre} se aplicó con otra huella: el archivo de hoy no es el que llegó a la base.`,
      );
    }
  }

  const aplicadas = new Set(e.aplicadas.map((a) => a.nombre));
  const ultima = [...aplicadas].sort().at(-1);
  const nuevas = ordenadas.filter((m) => !aplicadas.has(m.nombre));
  for (const m of nuevas) {
    if (ultima && m.nombre < ultima)
      faltas.push(
        `${m.nombre} es nueva pero va antes de ${ultima}, que ya está aplicada. Las migraciones nuevas van al final.`,
      );
  }

  let inicio: Migracion[] = [];
  let pendientes = nuevas;
  if (!e.hayRegistro) {
    if (e.hayCimientos) {
      faltas.push(
        `La base tiene tablas de Coddvisor (${TABLA_DE_LOS_CIMIENTOS}) pero no el registro de migraciones (${TABLA_DEL_REGISTRO}). Se tocó por otro camino: hay que revisarla antes de seguir, no adivinar qué tiene.`,
      );
    }
    if (!porNombre.has(delRegistro))
      faltas.push(`Falta la migración que crea el registro (${delRegistro}).`);
    inicio = nuevas.filter((m) => m.nombre <= delRegistro);
    pendientes = nuevas.filter((m) => m.nombre > delRegistro);
  }
  return { faltas, inicio, pendientes };
}

// La segunda defensa, por si un commit o un rollback escondido pasara la
// revisión del texto: al empezar se guarda el número de la transacción, y antes
// de anotar se comprueba que sigue siendo la misma. Si un archivo la cerró, el
// guion se corta ahí y nada se anota como aplicado.
const AJUSTE_DE_LA_TRANSACCION = "coddvisor.transaccion_del_migrador";
export const SE_CERRO_LA_TRANSACCION = "se_cerro_la_transaccion_del_migrador";

export interface Archivo {
  readonly nombre: string;
  readonly sql: string;
  readonly huella: string;
}

// Lo que hace la base al cerrar la transacción de un archivo, hecho a mano entre
// dos archivos de la misma transacción: comprobar lo que las restricciones
// diferidas dejaron pendiente. Se hace por nombre, solo con las que ya existen
// y nacieron diferidas, y vuelven a quedar diferidas: «set constraints all»
// dejaría inmediatas también las que el archivo siguiente va a crear, y ese
// archivo cuenta con que nazcan diferidas (por ejemplo, un rol del equipo que
// se inserta antes que sus partes). Un nombre que comparte con una restricción
// que no nació diferida no se toca.
const ENTRE_ARCHIVOS = `do $migrador$
declare lista text;
begin
  select pg_catalog.string_agg(pg_catalog.format('%I.%I', nspname, conname), ', ')
    into lista
    from (select n.nspname, c.conname
            from pg_catalog.pg_constraint c
            join pg_catalog.pg_namespace n on n.oid = c.connamespace
           group by n.nspname, c.conname
          having pg_catalog.bool_and(c.condeferrable and c.condeferred)) d;
  if lista is not null then
    execute 'set constraints ' || lista || ' immediate';
    execute 'set constraints ' || lista || ' deferred';
  end if;
end
$migrador$;`;

export interface OpcionesDelGuion {
  /** El rol con que corre cada archivo. Sin él, el de la conexión (el «postgres» de Supabase). */
  readonly rol?: string;
  readonly esperaPorUnCandado?: string;
}

/** El texto de una transacción: sus archivos, en orden, y las filas que los anotan. */
export function guionDeTransaccion(
  archivos: readonly Archivo[],
  opciones: OpcionesDelGuion = {},
): string {
  if (archivos.length === 0)
    throw new Error("Una transacción sin archivos no tiene nada que aplicar.");
  const espera = opciones.esperaPorUnCandado ?? ESPERA_POR_UN_CANDADO;
  if (!ESPERA.test(espera))
    throw new Error("La espera por un candado no tiene la forma 10s o 500ms.");
  if (opciones.rol !== undefined && !ROL.test(opciones.rol))
    throw new Error("El rol que migra no tiene la forma de un nombre de rol.");
  const partes = ["begin;", `set local lock_timeout = '${espera}';`];
  if (opciones.rol) partes.push(`set local role ${opciones.rol};`);
  partes.push(
    `select pg_catalog.set_config('${AJUSTE_DE_LA_TRANSACCION}', pg_catalog.txid_current()::text, true);`,
  );
  for (const [i, a] of archivos.entries()) {
    // El nombre y la huella van escritos en el texto: los dos ya pasaron por su
    // forma exacta.
    if (!NOMBRE.test(a.nombre) || !HUELLA.test(a.huella))
      throw new Error(`${a.nombre}: nombre o huella sin la forma esperada.`);
    // Cada archivo corría en su propia transacción y, al cerrarla, la base
    // comprobaba lo que sus restricciones diferidas dejaban pendiente. Juntos
    // en una (la primera vez), esa comprobación se hace entre archivo y
    // archivo: sin ella, el siguiente no puede alterar una tabla con
    // comprobaciones pendientes («pending trigger events»).
    if (i > 0) partes.push(ENTRE_ARCHIVOS);
    partes.push(`-- ${a.nombre}`, a.sql, ";");
  }
  const filas = archivos.map((a) => `  ('${a.nombre}', pg_catalog.decode('${a.huella}', 'hex'))`);
  partes.push(
    "do $migrador$ begin",
    `  if pg_catalog.current_setting('${AJUSTE_DE_LA_TRANSACCION}', true) is distinct from pg_catalog.txid_current()::text then`,
    `    raise exception '${SE_CERRO_LA_TRANSACCION}';`,
    "  end if;",
    "end $migrador$;",
    `insert into ${TABLA_DEL_REGISTRO} (nombre, huella) values\n${filas.join(",\n")};`,
    "commit;",
    "",
  );
  return partes.join("\n");
}

export interface OpcionesDeMigrar {
  readonly migraciones: readonly Migracion[];
  readonly candado: Candado;
  readonly ejecutor: Ejecutor;
  /** Dice qué aplicaría y no toca la base: tampoco siembra. */
  readonly soloMirar?: boolean;
  /** Se corre al terminar, también cuando no había nada nuevo. Lo trae el paquete del país. */
  readonly sembrar?: Sembrar;
  /** El rol con que corre cada archivo (las pruebas); en una base real, el de la conexión. */
  readonly rol?: string;
  /** Solo las pruebas con un conjunto pequeño la cambian. */
  readonly migracionDelRegistro?: string;
  readonly informar?: (linea: string) => void;
}

const segundos = (inicio: number) => `${Math.round((Date.now() - inicio) / 100) / 10} s`;

const conHuella = (m: Migracion): Archivo => ({
  nombre: m.nombre,
  sql: m.sql,
  huella: huella(m.sql),
});

/**
 * Corre todo. Devuelve los nombres aplicados. Lanza un error si algo no cuadra
 * o si un archivo falla: lo aplicado antes de ese archivo queda, lo demás no.
 */
export async function migrar(o: OpcionesDeMigrar): Promise<string[]> {
  const informar = o.informar ?? console.log;
  const estado = await leerEstado(o.ejecutor);
  const { faltas, inicio, pendientes } = planear({
    migraciones: o.migraciones,
    candado: o.candado,
    aplicadas: estado.aplicadas,
    hayRegistro: estado.hayRegistro,
    hayCimientos: estado.hayCimientos,
    ...(o.migracionDelRegistro ? { migracionDelRegistro: o.migracionDelRegistro } : {}),
  });
  if (faltas.length > 0) throw new FaltaDelMigrador(faltas);

  informar(
    `La base es PostgreSQL ${estado.version || "(sin versión)"} y tiene ${estado.aplicadas.length} migraciones anotadas.`,
  );
  const aplicadas: string[] = [];
  if (inicio.length === 0 && pendientes.length === 0) {
    informar("No hay migraciones nuevas. La base ya está al día.");
  } else {
    if (inicio.length > 0)
      informar(
        `Primera vez: ${inicio.length} migraciones van juntas, en una sola transacción, con la que crea el registro.`,
      );
    for (const m of [...inicio, ...pendientes])
      informar(`  ${o.soloMirar ? "se aplicaría" : "por aplicar"}: ${m.nombre}`);
  }
  if (o.soloMirar) {
    informar("Solo se miró: la base no cambió.");
    return [];
  }

  const opciones: OpcionesDelGuion = o.rol ? { rol: o.rol } : {};
  const pasos = [...(inicio.length > 0 ? [inicio] : []), ...pendientes.map((m) => [m])];
  for (const archivos of pasos) {
    const juntas = archivos.length > 1;
    const nombre = juntas
      ? `el primer paso, con ${archivos.length} migraciones juntas`
      : (archivos[0]?.nombre ?? "");
    const comienzo = Date.now();
    try {
      await o.ejecutor.aplicar(guionDeTransaccion(archivos.map(conHuella), opciones));
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : String(error);
      const antes =
        aplicadas.length > 0
          ? ` Quedaron aplicadas y anotadas ${aplicadas.length}: ${aplicadas.join(", ")}.`
          : " No quedó ninguna aplicada en esta corrida.";
      if (mensaje.includes(SE_CERRO_LA_TRANSACCION)) {
        throw new Error(
          `Falló ${nombre}: un archivo cerró por su cuenta la transacción del migrador (un commit o un rollback que la revisión no vio). No se anotó como aplicado, pero lo que hizo antes de cerrarla pudo quedar en la base. No corra otra vez hasta revisar la base y corregir el archivo.${antes}`,
          { cause: error },
        );
      }
      // Solo la primera línea de lo que dijo la base: el detalle de un error de
      // Postgres puede traer el valor de una fila, y este registro es público.
      const primera = mensaje.split("\n")[0] ?? "";
      throw new Error(
        `Falló ${nombre} y su transacción se deshizo entera. Lo que seguía no se aplicó.${antes}\nLo que dijo la base: ${primera}`,
        { cause: error },
      );
    }
    aplicadas.push(...archivos.map((m) => m.nombre));
    informar(`✔ ${nombre} (${segundos(comienzo)})`);
  }
  informar(`Listo: ${aplicadas.length} migraciones aplicadas y anotadas.`);

  if (o.sembrar) {
    await o.sembrar((sql, params) => o.ejecutor.consultar(sql, params));
    informar("Sembrado el país: lo que ya estaba, no cambió.");
  }
  return aplicadas;
}

const REFERENCIA = /^[a-z0-9]{20}$/;

/**
 * La marca de la base: este migrador y la preparación de Talento solo hablan
 * con el proyecto de Talento. La conexión dice de qué proyecto es: el usuario
 * del repartidor de Supabase es «postgres.<referencia>» y la conexión directa
 * va a «db.<referencia>.supabase.co». Sin una de las dos, o con otra
 * referencia, se niega sin tocar nada, para que un secreto copiado de un
 * entorno a otro no migre la base equivocada (plan de R9, decisión 11).
 *
 * El error nunca repite la conexión: el registro de la corrida es público.
 */
export function confirmarProyecto(conexion: string, referencia: string): void {
  if (!REFERENCIA.test(referencia))
    throw new Error(
      "La referencia del proyecto de Talento no tiene la forma de una referencia de Supabase (20 letras minúsculas o números).",
    );
  let url: URL;
  try {
    url = new URL(conexion);
  } catch {
    throw new Error(
      "La conexión no es una cadena de conexión (postgresql://usuario:clave@servidor:puerto/base).",
    );
  }
  const usuario = decodeURIComponent(url.username);
  const servidor = url.hostname.replace(/^\[(.*)\]$/, "$1");
  const delRepartidor = usuario === `postgres.${referencia}`;
  const directa = servidor === `db.${referencia}.supabase.co`;
  if (!delRepartidor && !directa)
    throw new Error(
      "La conexión no es la del proyecto de Talento: ni su usuario es «postgres.<referencia>» ni su servidor es «db.<referencia>.supabase.co». No se tocó la base.",
    );
}
