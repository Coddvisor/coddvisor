// RNF-PRO-05 y RNF-SEG-05 (R9, T40 y T41; plan de R9, decisiones 9 y 14):
// preparar la base de Talento. Nadie escribe en ella a mano: lo que el equipo
// decide (quién entra, quién administra, quién atiende la cola) y lo que nace al desplegar (las
// claves con que entra el servidor y la llave del portero) va por este flujo
// revisado, como una migración.
//
// Lo que promete:
// - Se niega si la conexión no es la del proyecto de Talento (o, en ensayo, si
//   no es de esta computadora): no toca nada y no repite la conexión.
// - Repetido, no duplica nada: ni las invitaciones, ni a quien administra, ni a
//   quien atiende la cola.
// - Ningún correo, ninguna clave, ninguna dirección con clave y ninguna llave
//   sale en lo que dice: el registro de la corrida es público.
// - Cada paso sobre la base es una sola transacción: sale entero o no sale.
// - Los flujos de GitHub que entran a la base (la carga del padrón y su vigía)
//   tienen su propio rol, con la clave que un administrador guarda como secreto:
//   una clave que solo generara este programa no la podría copiar nadie.
//
// Lo que asume: la base ya está migrada (migrar-talento.ts).
//
// Qué pasa si la base no responde: la corrida falla en su primer paso y se
// repite sin daño. Si es Supabase quien no responde al guardar los secretos
// de las funciones, la base ya tiene las claves nuevas y nadie las conoce: el
// mensaje dice cómo seguir (--rotar-claves), sin ningún valor.
import { spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { type Ejecutor, primeraLineaSinDatos } from "@coddvisor/base";
import {
  abrirConexion,
  conexionDeTalento,
  type Entorno,
  ejecutorDe,
  PUERTO_DEL_MODO_TRANSACCION,
} from "./conexion-de-talento.ts";
import { claveAlAzar, FORMA_SCRAM, verificadorScram } from "./scram.ts";

export type { Ejecutor };

/** Qué hace con las claves: crear solo las que faltan, o poner nuevas. */
export type ModoDeClaves = "crear" | "rotar";
export type Cifrado = "verify-full" | "require";

export interface EntradaDePreparar {
  /** La conexión de quien migra. Nunca se imprime. */
  readonly conexion: string;
  /** Una base de esta computadora: no hay proyecto ni dónde guardar secretos. */
  readonly ensayo: boolean;
  /** La referencia del proyecto de Talento. Vacía solo en ensayo. */
  readonly proyecto: string | undefined;
  /** Los correos que pueden crear su cuenta, en minúsculas y sin repetir. */
  readonly invitadas: readonly string[];
  /** El correo de quien administra el equipo, en minúsculas (RF-TAL-06). */
  readonly administra: string | undefined;
  /** El correo de quien atiende la cola, en minúsculas. */
  readonly cola: string | undefined;
  readonly claves: ModoDeClaves;
  readonly cifrado: Cifrado;
  /**
   * El secreto que comparten la función trabajos y el reloj de la base
   * (TRABAJOS_SECRETO). Lo elige un administrador una sola vez; aquí solo se
   * guarda en las funciones de Supabase, y el guion del reloj lo pone en Vault.
   */
  readonly secretoDeTrabajos: string | undefined;
  /**
   * La llave de Resend de las invitaciones al equipo y la dirección de donde salen
   * (RF-TAL-52). Vacío si falta alguna: ese correo queda apagado, y se invita con el enlace.
   */
  readonly correoDelEquipo: { readonly llave: string; readonly direccion: string } | undefined;
  /** La clave de cada rol de los flujos, sacada de su dirección. Falta la del que no tiene secreto. */
  readonly clavesDeLosFlujos: ClavesDeLosFlujos;
}

const OPCIONES = ["--ensayo", "--rotar-claves"];
const CIFRADOS: readonly Cifrado[] = ["require", "verify-full"];
// Lo bastante estricta para no dejar pasar comillas ni espacios: el correo se
// escribe luego como texto en un guion.
const CORREO = /^[a-z0-9][a-z0-9._%+-]*@[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/;

function leerCorreos(texto: string | undefined, variable: string): string[] {
  const vistos = new Set<string>();
  for (const crudo of (texto ?? "").split(/[,\n;]/)) {
    const correo = crudo.trim().toLowerCase();
    if (correo === "") continue;
    // Nunca se repite el correo mal escrito: puede ser el de una persona.
    if (!CORREO.test(correo))
      throw new Error(
        `Algún correo de ${variable} no tiene la forma de un correo. No se tocó la base.`,
      );
    vistos.add(correo);
  }
  return [...vistos];
}

/** Un secreto que nombra a una sola persona. */
function leerUnCorreo(texto: string | undefined, variable: string, deQuien: string) {
  const correos = leerCorreos(texto, variable);
  if (correos.length > 1)
    throw new Error(`${variable} lleva un solo correo: el de ${deQuien}. No se tocó la base.`);
  return correos[0];
}

const LLAVE_DEL_CORREO = "TALENTO_CORREO_DEL_EQUIPO_LLAVE";
const DIRECCION_DEL_CORREO = "TALENTO_CORREO_DEL_EQUIPO_DIRECCION";

/** Lo del correo de las invitaciones: las dos o ninguna. Una mal escrita se niega, sin repetirla. */
function leerElCorreoDelEquipo(entorno: Entorno): EntradaDePreparar["correoDelEquipo"] {
  const llave = entorno[LLAVE_DEL_CORREO]?.trim() ?? "";
  // Los mismos signos que sabe guardar la CLI de Supabase (guardarConLaCli).
  if (llave !== "" && !/^[A-Za-z0-9._~+/=:@%-]{8,}$/.test(llave))
    throw new Error(
      `${LLAVE_DEL_CORREO} no tiene la forma de una llave: sin espacios ni comillas. No se tocó la base.`,
    );
  const direccion = leerUnCorreo(
    entorno[DIRECCION_DEL_CORREO],
    DIRECCION_DEL_CORREO,
    "donde salen las invitaciones, sin su nombre",
  );
  return llave !== "" && direccion !== undefined ? { llave, direccion } : undefined;
}

/**
 * Lee el entorno y las opciones, y se niega ante lo que no cuadra. Los mensajes
 * dicen qué variable está mal, nunca su valor.
 */
export function leerEntornoDePreparar(
  entorno: Entorno,
  argumentos: readonly string[],
): EntradaDePreparar {
  for (const a of argumentos)
    if (!OPCIONES.includes(a))
      throw new Error(
        `No conozco ${a}. Las opciones son ${OPCIONES.join(" y ")}. No se tocó la base.`,
      );
  const ensayo = argumentos.includes("--ensayo");
  const conexion = conexionDeTalento(entorno, ensayo);

  const proyecto = ensayo ? undefined : entorno.TALENTO_SUPABASE_PROYECTO?.trim();
  // Las direcciones de las funciones salen del servidor de esta conexión: se
  // revisa ahora, antes de que se escriba nada en la base.
  if (proyecto !== undefined) servidorDelRepartidor(conexion);

  const cifrado = (entorno.TALENTO_CIFRADO?.trim() || "require") as Cifrado;
  if (!CIFRADOS.includes(cifrado))
    throw new Error(`TALENTO_CIFRADO es uno de estos: ${CIFRADOS.join(", ")}. No se tocó la base.`);

  // Viaja en un encabezado: solo letras visibles de ASCII, y bastante largo (trabajos.ts).
  const secretoDeTrabajos = entorno.TALENTO_TRABAJOS_SECRETO?.trim() || undefined;
  // Sin comillas, barra, dólar, apóstrofo ni acento grave: el archivo de secretos
  // de la CLI de Supabase los leería distinto de como se escribieron.
  if (secretoDeTrabajos !== undefined && !/^[A-Za-z0-9._~+/=:@%-]{32,}$/.test(secretoDeTrabajos))
    throw new Error(
      "TALENTO_TRABAJOS_SECRETO no sirve: lleva 32 letras, números o estos signos como mínimo: . _ ~ + / = : @ % -  (sin espacios, comillas, barras invertidas ni dólares). No se tocó la base.",
    );

  const clavesDeLosFlujos: ClavesDeLosFlujos = Object.fromEntries(
    ROLES_DE_LOS_FLUJOS.flatMap(({ rol, secreto }) => {
      const direccion = entorno[secreto]?.trim();
      return direccion
        ? [[rol, claveDeLaDireccion(direccion, { secreto, rol, conexion, proyecto })]]
        : [];
    }),
  );
  // Quien saque un secreto de un flujo no debe tener con él nada más.
  const claves = Object.values(clavesDeLosFlujos);
  if (new Set(claves).size !== claves.length || claves.includes(new URL(conexion).password))
    throw new Error(
      `${ROLES_DE_LOS_FLUJOS.map((r) => r.secreto).join(" y ")}: cada dirección lleva una clave distinta, y distinta de la de TALENTO_MIGRAR_CONEXION. No se tocó la base.`,
    );
  return {
    clavesDeLosFlujos,
    conexion,
    ensayo,
    proyecto,
    invitadas: leerCorreos(entorno.TALENTO_CUENTAS_INVITADAS, "TALENTO_CUENTAS_INVITADAS"),
    administra: leerUnCorreo(
      entorno.TALENTO_CORREO_ADMINISTRA,
      "TALENTO_CORREO_ADMINISTRA",
      "quien administra el equipo",
    ),
    cola: leerUnCorreo(entorno.TALENTO_CORREO_COLA, "TALENTO_CORREO_COLA", "quien atiende la cola"),
    claves: argumentos.includes("--rotar-claves") ? "rotar" : "crear",
    cifrado,
    secretoDeTrabajos,
    correoDelEquipo: leerElCorreoDelEquipo(entorno),
  };
}

/**
 * Los roles con que entra el servidor, cada uno con lo único que puede tomar y
 * el secreto de las funciones de Supabase donde se guarda su dirección (los
 * nombres que lee entorno.ts y trabajos.ts). Ninguno es superusuario ni se
 * salta la seguridad por fila (BD-05).
 */
export const ROLES_DE_ENTRADA = [
  { rol: "coddvisor_entrada_servidor", toma: "coddvisor_app", secreto: "BASE_DE_DATOS_URL" },
  {
    rol: "coddvisor_entrada_autenticacion",
    toma: "coddvisor_autenticacion",
    secreto: "BASE_DE_DATOS_URL_AUTENTICACION",
  },
  {
    rol: "coddvisor_entrada_trabajos",
    toma: "coddvisor_trabajos",
    secreto: "BASE_DE_DATOS_URL_TRABAJOS",
  },
] as const;

/**
 * Los roles con que entran los flujos de GitHub (padron-sunat.yml), y el secreto
 * del entorno «talento» con su dirección completa. Son aparte de los del
 * servidor: su clave se rota sin tocar ninguna función publicada.
 */
export const ROLES_DE_LOS_FLUJOS = [
  {
    rol: "coddvisor_entrada_padron",
    toma: "coddvisor_padron",
    secreto: "BASE_DE_DATOS_URL_PADRON",
  },
  {
    rol: "coddvisor_entrada_vigia",
    toma: "coddvisor_trabajos",
    secreto: "BASE_DE_DATOS_URL_TRABAJOS",
  },
] as const;

export type ClavesDeLosFlujos = Readonly<Record<string, string>>;

// El repartidor está en internet: la clave es de 256 bits al azar, como las que
// genera este programa (scram.ts). Así sale `openssl rand -hex 32`.
const CLAVE_DE_UN_FLUJO = /^[0-9a-f]{64}$/;

/**
 * Saca la clave de la dirección que un administrador guardó, después de revisar
 * que lleve a la misma base que la conexión de quien migra y con el usuario del
 * rol. El mensaje dice qué parte está mal, nunca su valor.
 */
function claveDeLaDireccion(
  direccion: string,
  o: { secreto: string; rol: string; conexion: string; proyecto: string | undefined },
): string {
  const mal = (que: string) => new Error(`${o.secreto}: ${que} No se tocó la base.`);
  const usuario = o.proyecto === undefined ? o.rol : `${o.rol}.${o.proyecto}`;
  // Quien conecta (postgres.js) lee distinto que `new URL`: un salto de línea
  // pegado sin querer acabaría dentro del nombre del servidor.
  if (/[\s\p{Cc}]/u.test(direccion)) throw mal("lleva espacios o saltos de línea dentro.");
  let url: URL;
  try {
    url = new URL(direccion);
  } catch {
    throw mal("no tiene la forma de una dirección de PostgreSQL.");
  }
  const base = new URL(o.conexion);
  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:")
    throw mal("no tiene la forma de una dirección de PostgreSQL.");
  if (url.username !== usuario)
    throw mal(
      `su usuario debe ser ${o.rol}${o.proyecto === undefined ? "" : ".<referencia del proyecto>"}.`,
    );
  if (url.hostname !== base.hostname)
    throw mal("su servidor no es el mismo de TALENTO_MIGRAR_CONEXION.");
  const puertos = o.proyecto === undefined ? [base.port] : [base.port, PUERTO_DEL_MODO_TRANSACCION];
  if (!puertos.includes(url.port)) throw mal(`su puerto debe ser ${puertos.join(" o ")}.`);
  if (url.pathname !== base.pathname) throw mal(`debe terminar en ${base.pathname}.`);
  // Nada más: un «host=» o una segunda dirección ahí mandarían la clave a otro lado.
  const sslmode =
    o.proyecto === undefined ? /^(require|verify-full|disable)$/ : /^(require|verify-full)$/;
  if (url.hash !== "" || (url.search !== "" && !sslmode.test(url.search.replace("?sslmode=", ""))))
    throw mal("después de la base solo puede llevar ?sslmode=require o verify-full.");
  if (!CLAVE_DE_UN_FLUJO.test(url.password))
    throw mal("su clave son 64 letras de la «a» a la «f» y números: la de `openssl rand -hex 32`.");
  return url.password;
}

// ---------------------------------------------------------------------------
// T40: las cuentas invitadas y quien atiende la cola. Y quien administra (R44, T18).
// ---------------------------------------------------------------------------

/** El sistema de Talento en las tablas del equipo y de las llaves del portero. */
const SISTEMA_DE_TALENTO = "talento";

/** El rol del equipo que lee la cola. La base dice qué rol ve la parte «cola»: aquí se comprueba. */
export const ROL_DE_LA_COLA = "revisor";
const PARTE_DE_LA_COLA = "cola";
/** El rol de quien administra el equipo, y la parte que lo distingue: ver quiénes lo forman. */
const ROL_QUE_ADMINISTRA = "administrador";
const PARTE_QUE_ADMINISTRA = "quienes";
/** Una corrida a la vez sobre las cuentas: ni duplican una invitación ni cuentan dos veces lo mismo. */
const CANDADO_DE_LAS_CUENTAS = "preparar-talento:cuentas";

export interface ResultadoDeCuentas {
  readonly nuevas: number;
  readonly yaEstaban: number;
  /**
   * - ninguna: no se pidió a nadie.
   * - espera: invitada, pero todavía no entró: no hay cuenta a la que dar el lugar.
   * - no_activa: su cuenta existe pero no está activa: no se le dio lugar.
   * - nombrada: quedó administrando, y en el piso.
   * - ya: ya estaba así.
   */
  readonly administra: "ninguna" | "espera" | "no_activa" | "nombrada" | "ya";
  /**
   * - ninguna: no se pidió a nadie.
   * - espera: invitada, pero todavía no entró: no hay cuenta a la que dar el lugar.
   * - no_activa: su cuenta existe pero no está activa (por ejemplo suspendida): no se le dio lugar.
   * - atendida: quedó como quien lee la cola.
   * - ya: ya lo era.
   * - otro_rol: ya tiene un lugar en el equipo que no lee la cola; no se le cambia.
   */
  readonly cola: "ninguna" | "espera" | "no_activa" | "atendida" | "ya" | "otro_rol";
}

const literal = (texto: string) => `'${texto.replaceAll("'", "''")}'`;
const lista = (textos: readonly string[]) => textos.map(literal).join(", ");

/**
 * Una alta vigente y propia de ese correo: sin fecha de fin. La de una invitación, a un
 * negocio o al equipo, no cuenta: se vacía al cancelarla o al vencer, y la persona se
 * quedaría sin poder entrar aunque esta preparación dijo que podía (R44, 28-dic-2026;
 * antes contaba). Mira la hora real (clock_timestamp), no now(), que es el comienzo de
 * la transacción.
 */
const ALTA_VIGENTE = (correo: string) => `exists (
      select 1 from control.alta_permitida a
       where a.correo = ${literal(correo)} and a.estado = 'activo'
         and a.vigente_desde <= pg_catalog.clock_timestamp()
         and a.vigente_hasta is null)`;

// Un lugar que vale ahora o que valdrá después. Uno que vence mañana también
// cuenta: la base no deja dos lugares de la misma cuenta en el mismo periodo, y
// intentar un segundo tumbaría las invitaciones de todos.
const ACCESO_ABIERTO = `e.sistema = ${literal(SISTEMA_DE_TALENTO)} and e.estado = 'activo' and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp())`;

/**
 * Corre la tarea con un candado de la sesión: otra corrida espera a que termine,
 * desde que se lee lo que hay hasta que queda hecho. Pide una sesión propia, así
 * que no vale por el modo transacción del repartidor (conexion-de-talento.ts).
 */
async function conCandado<T>(
  ejecutor: Ejecutor,
  nombre: string,
  tarea: () => Promise<T>,
): Promise<T> {
  const clave = `pg_catalog.hashtext(${literal(nombre)})`;
  await ejecutor.consultar(`select pg_catalog.pg_advisory_lock(${clave})::text`);
  try {
    return await tarea();
  } finally {
    await ejecutor.consultar(`select pg_catalog.pg_advisory_unlock(${clave})::text`);
  }
}

type Pedido = {
  readonly invitadas: readonly string[];
  readonly administra?: string | undefined;
  readonly cola?: string | undefined;
};

/** La parte del rol rige hoy, y el rol también. Lo mismo que mira el panel al abrir (identidad.equipo_puede). */
const PARTE_VIGENTE = `p.estado = 'activo' and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or p.vigente_hasta > pg_catalog.now())
          and exists (select 1 from control.rol_del_equipo r where r.codigo = p.rol_codigo and r.estado = 'activo'
                       and r.vigente_desde <= pg_catalog.now() and (r.vigente_hasta is null or r.vigente_hasta > pg_catalog.now()))`;

/** El lugar con que debe quedar quien administra: ese rol, en el piso, empezado y sin fecha de fin. */
const LUGAR_QUE_ADMINISTRA = `e.sistema = ${literal(SISTEMA_DE_TALENTO)} and e.estado = 'activo'
         and e.rol_del_equipo = ${literal(ROL_QUE_ADMINISTRA)} and e.origen = 'piso'
         and e.vigente_desde <= pg_catalog.clock_timestamp() and e.vigente_hasta is null`;

/** Cómo está ahora en el equipo la cuenta de quien administra. */
async function lugarQueAdministra(ejecutor: Ejecutor, correo: string) {
  const [fila] = await ejecutor.consultar(
    `select case
        when not exists (select 1 from control.cuenta c where c.correo = ${literal(correo)} and c.estado = 'activo') then 'sin_cuenta'
        when not exists (select 1 from control.cuenta c where c.correo = ${literal(correo)} and c.estado = 'activo' and c.situacion = 'activa') then 'no_activa'
        when exists (select 1 from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
                      where c.correo = ${literal(correo)} and ${LUGAR_QUE_ADMINISTRA}) then 'administra'
        else 'falta' end`,
  );
  return fila?.[0] as "sin_cuenta" | "no_activa" | "administra" | "falta";
}

/**
 * Deja a la persona administrando, en el piso (R44, decisión 10): cierra el lugar
 * que tenga en Talento, abre el de administrar y lo anota en el historial, que no
 * dice que lo hizo una cuenta. Va en un solo bloque para que lo que se anota sea lo
 * que se cambió, aunque la persona entre con Google mientras corre. Los candados,
 * en el orden de las puertas: el de olvidar a la persona, el de su lugar y su cuenta.
 *
 * El correo le llega por un ajuste de la transacción y no va escrito en el bloque:
 * pg_stat_statements guarda tal cual el texto de un «do», y ahí quedaría después de
 * olvidar a la persona. Los valores de un select sí los cambia por «$1».
 */
const nombrarAQuienAdministra = (
  correo: string,
) => `select pg_catalog.set_config('preparar_talento.correo', ${literal(correo)}, true);
do $nombrar$
declare
  v_correo text := pg_catalog.current_setting('preparar_talento.correo');
  v_cuenta uuid;
  v_ahora timestamptz;
  v_antes control.equipo_coddvisor;
  v_nuevo uuid := nucleo.uuid_nuevo();
begin
  select c.id into v_cuenta from control.cuenta c where c.correo = v_correo and c.estado = 'activo';
  if not found then
    return;
  end if;
  perform empleo.trabar_persona(v_cuenta);
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || v_cuenta::text));
  perform 1 from control.cuenta c where c.id = v_cuenta and c.correo = v_correo and c.estado = 'activo' and c.situacion = 'activa' for share;
  if not found or exists (select 1 from control.equipo_coddvisor e where e.cuenta_id = v_cuenta and ${LUGAR_QUE_ADMINISTRA}) then
    return;
  end if;
  -- La hora del reloj, ya con los candados: la del comienzo puede ser anterior a lo que se esperó.
  v_ahora := pg_catalog.clock_timestamp();
  select e.* into v_antes from control.equipo_coddvisor e
   where e.cuenta_id = v_cuenta and e.sistema = ${literal(SISTEMA_DE_TALENTO)} and e.estado = 'activo'
     and e.vigente_desde < v_ahora and (e.vigente_hasta is null or e.vigente_hasta > v_ahora);
  update control.equipo_coddvisor e set vigente_hasta = v_ahora
   where e.cuenta_id = v_cuenta and e.sistema = ${literal(SISTEMA_DE_TALENTO)} and e.estado = 'activo'
     and e.vigente_desde < v_ahora and (e.vigente_hasta is null or e.vigente_hasta > v_ahora);
  -- El que todavía no empezó no se puede cerrar antes de empezar: se desactiva.
  update control.equipo_coddvisor e set estado = 'inactivo'
   where e.cuenta_id = v_cuenta and e.sistema = ${literal(SISTEMA_DE_TALENTO)} and e.estado = 'activo'
     and e.vigente_desde >= v_ahora;
  insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
    values (v_nuevo, v_cuenta, ${literal(ROL_QUE_ADMINISTRA)}, v_ahora, ${literal(SISTEMA_DE_TALENTO)}, 'piso');
  -- Lo que su lugar exigía del segundo paso no se afloja al cambiar de rol.
  if v_antes.id is not null then
    update control.equipo_coddvisor e
       set horas_del_segundo_paso = v_antes.horas_del_segundo_paso,
           intentos_del_segundo_paso = v_antes.intentos_del_segundo_paso,
           minutos_de_bloqueo = v_antes.minutos_de_bloqueo
     where e.id = v_nuevo;
  end if;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, cuenta_id, rol_antes, rol_despues)
    values (nucleo.uuid_nuevo(), ${literal(SISTEMA_DE_TALENTO)}, 'flujo',
            case when v_antes.id is null then 'acceso_dado'
                 -- Ya administraba, pero por otro camino o con fecha de fin.
                 when v_antes.rol_del_equipo = ${literal(ROL_QUE_ADMINISTRA)} then 'acceso_fijado'
                 else 'rol_cambiado' end,
            v_cuenta, v_antes.rol_del_equipo, ${literal(ROL_QUE_ADMINISTRA)});
end
$nombrar$;
select pg_catalog.set_config('preparar_talento.correo', '', true);`;

/**
 * Los candados de las personas que esta corrida mueve, todos al empezar: primero los de
 * olvidarlas y después los de sus lugares, cada grupo en orden. Es el orden del panel
 * (identidad.trabar_a_quien_se_mueve): sin esto, quien administra moviendo a quien atiende
 * la cola a la vez que corre el flujo se trababa con él en círculo (R44, T20).
 */
function trabarA(correos: readonly (string | undefined)[]): string[] {
  const quienes = correos.filter((c) => c !== undefined).map(literal);
  if (quienes.length === 0) return [];
  const cuentas = `select c.id from control.cuenta c where c.correo in (${quienes.join(", ")}) and c.estado = 'activo'`;
  return [
    `select empleo.trabar_persona(p.id) from (${cuentas} order by c.id) p;`,
    `select pg_catalog.pg_advisory_xact_lock(k.clave) from (
  select distinct pg_catalog.hashtext('control.equipo_coddvisor|' || p.id::text) as clave from (${cuentas}) p order by 1) k;`,
  ];
}

/** Si el rol del equipo rige y ve hoy esa parte del panel. La base lo dice, y puede cambiar. */
async function elRolVe(ejecutor: Ejecutor, rol: string, parte: string): Promise<boolean> {
  const [fila] = await ejecutor.consultar(
    `select count(*)::text from control.parte_del_rol_del_equipo p
        where p.rol_codigo = ${literal(rol)} and p.parte = ${literal(parte)} and ${PARTE_VIGENTE}`,
  );
  return fila?.[0] === "1";
}

/** Cómo está ahora en el equipo la cuenta de quien atiende la cola. */
async function lugarEnLaCola(ejecutor: Ejecutor, correo: string) {
  const [fila] = await ejecutor.consultar(
    `select case
        when not exists (select 1 from control.cuenta c where c.correo = ${literal(correo)} and c.estado = 'activo') then 'sin_cuenta'
        when not exists (select 1 from control.cuenta c where c.correo = ${literal(correo)} and c.estado = 'activo' and c.situacion = 'activa') then 'no_activa'
        when exists (select 1 from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
                       join control.parte_del_rol_del_equipo p on p.rol_codigo = e.rol_del_equipo and p.parte = ${literal(PARTE_DE_LA_COLA)}
                       and ${PARTE_VIGENTE}
                      where c.correo = ${literal(correo)} and ${ACCESO_ABIERTO}) then 'con_cola'
        when exists (select 1 from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
                      where c.correo = ${literal(correo)} and ${ACCESO_ABIERTO}) then 'otro_rol'
        else 'sin_lugar' end`,
  );
  return fila?.[0] as "sin_cuenta" | "no_activa" | "sin_lugar" | "con_cola" | "otro_rol";
}

/** Invita a las cuentas y da su lugar a quien administra y a quien atiende la cola, una corrida a la vez. */
export async function prepararCuentas(
  ejecutor: Ejecutor,
  pedido: Pedido,
  informar: (linea: string) => void = console.log,
): Promise<ResultadoDeCuentas> {
  return conCandado(ejecutor, CANDADO_DE_LAS_CUENTAS, () =>
    prepararCuentasConCandado(ejecutor, pedido, informar),
  );
}

async function prepararCuentasConCandado(
  ejecutor: Ejecutor,
  pedido: Pedido,
  informar: (linea: string) => void,
): Promise<ResultadoDeCuentas> {
  const correos = [
    ...new Set([...pedido.invitadas, pedido.administra ?? "", pedido.cola ?? ""].filter(Boolean)),
  ];
  for (const c of correos)
    if (!CORREO.test(c)) throw new Error("Un correo no tiene la forma de un correo.");

  // Lo que ya está, para decir cuántas son nuevas.
  let yaEstaban = 0;
  for (const c of correos) {
    const [fila] = await ejecutor.consultar(`select ${ALTA_VIGENTE(c)}::text`);
    if (fila?.[0] === "true") yaEstaban += 1;
  }

  if (pedido.administra && !(await elRolVe(ejecutor, ROL_QUE_ADMINISTRA, PARTE_QUE_ADMINISTRA)))
    throw new Error(
      `El rol «${ROL_QUE_ADMINISTRA}» ya no ve quiénes forman el equipo en la base. Quien administra se nombra con otro rol: cambie ROL_QUE_ADMINISTRA en una solicitud. No se tocó la base.`,
    );
  if (pedido.cola && !(await elRolVe(ejecutor, ROL_DE_LA_COLA, PARTE_DE_LA_COLA)))
    throw new Error(
      `El rol «${ROL_DE_LA_COLA}» ya no lee la cola en la base. Quien atiende la cola se elige con otro rol: cambie ROL_DE_LA_COLA en una solicitud. No se tocó la base.`,
    );

  const pasos = [
    "begin;",
    ...correos.map(
      (c) => `insert into control.alta_permitida (id, correo, vigente_desde)
  select nucleo.uuid_nuevo(), ${literal(c)}, pg_catalog.now()
   where not ${ALTA_VIGENTE(c)};`,
    ),
    ...trabarA([pedido.administra, pedido.cola]),
    // Antes que la cola: si es la misma persona, su lugar de administrar ya la lee.
    ...(pedido.administra ? [nombrarAQuienAdministra(pedido.administra)] : []),
    ...(pedido.cola
      ? [
          // Con el candado de olvidar a la persona: el insert que sigue ya ve si se olvidó.
          `select empleo.trabar_persona(c.id) from control.cuenta c where c.correo = ${literal(pedido.cola)} and c.estado = 'activo';`,
          `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
  select nucleo.uuid_nuevo(), c.id, ${literal(ROL_DE_LA_COLA)}, pg_catalog.clock_timestamp(), ${literal(SISTEMA_DE_TALENTO)}, 'piso'
    from control.cuenta c
   where c.correo = ${literal(pedido.cola)} and c.estado = 'activo' and c.situacion = 'activa'
     and not exists (select 1 from control.equipo_coddvisor e where e.cuenta_id = c.id and ${ACCESO_ABIERTO});`,
        ]
      : []),
    "commit;",
    "",
  ];

  const administrabaAntes = pedido.administra
    ? await lugarQueAdministra(ejecutor, pedido.administra)
    : undefined;
  const antes = pedido.cola ? await lugarEnLaCola(ejecutor, pedido.cola) : undefined;

  try {
    await ejecutor.aplicar(pasos.join("\n"));
  } catch (error) {
    // Solo la primera línea y sin datos: el detalle de la base puede traer una fila, con un correo.
    throw new Error(
      `No se pudieron preparar las cuentas y su transacción se deshizo entera. Lo que dijo la base: ${primeraLineaSinDatos(error)}`,
      { cause: error },
    );
  }

  const nuevas = correos.length - yaEstaban;
  // Lo que se dice sale de cómo quedó, no de cómo estaba: la persona puede entrar
  // con Google mientras esto corre.
  const administra = pedido.administra
    ? comoQuedoQuienAdministra(
        administrabaAntes,
        await lugarQueAdministra(ejecutor, pedido.administra),
      )
    : "ninguna";
  const despues = pedido.cola ? await lugarEnLaCola(ejecutor, pedido.cola) : undefined;
  const cola: ResultadoDeCuentas["cola"] =
    despues === undefined
      ? "ninguna"
      : despues === "con_cola"
        ? antes === "con_cola"
          ? "ya"
          : "atendida"
        : despues === "no_activa" || despues === "otro_rol"
          ? despues
          : "espera";
  informar(
    `Cuentas que pueden entrar: ${nuevas} nuevas y ${yaEstaban} que ya estaban (de ${correos.length}).`,
  );
  if (administra !== "ninguna") informar(DICHO_DE_QUIEN_ADMINISTRA[administra]);
  if (pedido.administra) {
    // Las del piso solo salen por migración: si el secreto cambió de persona, que no pase en silencio.
    const [otras] = await ejecutor.consultar(
      `select count(*)::text from control.equipo_coddvisor e
         join control.cuenta c on c.id = e.cuenta_id
        where ${LUGAR_QUE_ADMINISTRA} and c.correo <> ${literal(pedido.administra)}`,
    );
    if (Number(otras?.[0] ?? 0) > 0)
      informar(
        `Hay ${otras?.[0]} cuenta(s) más que administran y que desde el panel no se pueden quitar. Esta preparación no retira a nadie: si no deben seguir, retírelas con una migración que apruebe un administrador.`,
      );
  }
  if (cola === "espera")
    informar(
      "Quien atiende la cola todavía no entró con Google: ya puede hacerlo. Cuando haya entrado, corra esto otra vez y quedará como quien lee la cola.",
    );
  else if (cola === "no_activa")
    informar(
      "La cuenta de quien atiende la cola no está activa: no se le dio lugar en el equipo. Cuando esté activa, corra esto otra vez.",
    );
  else if (cola === "atendida") informar("Quien atiende la cola quedó con su lugar en el equipo.");
  else if (cola === "ya") informar("Quien atiende la cola ya tenía su lugar: no cambió nada.");
  else if (cola === "otro_rol")
    informar(
      "Quien atiende la cola ya tiene otro lugar en el equipo, uno que no lee la cola. No se le cambió: eso se hace con una migración que aprueba un administrador.",
    );
  if (pedido.cola) {
    // Otras cuentas con lugar para leer la cola, sin contar a quien administra, que la
    // lee por su rol. Esta preparación no retira a nadie.
    const nombradas = [pedido.cola, ...(pedido.administra ? [pedido.administra] : [])];
    const [otras] = await ejecutor.consultar(
      `select count(*)::text from control.equipo_coddvisor e
         join control.cuenta c on c.id = e.cuenta_id
         join control.parte_del_rol_del_equipo p on p.rol_codigo = e.rol_del_equipo and p.parte = ${literal(PARTE_DE_LA_COLA)}
        where ${ACCESO_ABIERTO} and c.correo not in (${lista(nombradas)})
          and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or p.vigente_hasta > pg_catalog.now())`,
    );
    if (Number(otras?.[0] ?? 0) > 0)
      informar(
        `Hay ${otras?.[0]} cuenta(s) más con lugar para leer la cola. Esta preparación no retira a nadie: si debe atenderla una sola persona, retire las otras con una migración que apruebe un administrador.`,
      );
  }
  return { nuevas, yaEstaban, administra, cola };
}

type QuienAdministra = ResultadoDeCuentas["administra"];

function comoQuedoQuienAdministra(
  antes: Awaited<ReturnType<typeof lugarQueAdministra>> | undefined,
  despues: Awaited<ReturnType<typeof lugarQueAdministra>>,
): QuienAdministra {
  if (despues === "administra") return antes === "administra" ? "ya" : "nombrada";
  return despues === "no_activa" ? "no_activa" : "espera";
}

const DICHO_DE_QUIEN_ADMINISTRA: Record<Exclude<QuienAdministra, "ninguna">, string> = {
  espera:
    "Quien administra el equipo todavía no tiene su lugar: primero entra con Google, que ya puede hacerlo. Cuando haya entrado, corra esto otra vez y quedará administrando.",
  no_activa:
    "La cuenta de quien administra el equipo no está activa: así no entra al panel, y su lugar no se tocó. Cuando esté activa, corra esto otra vez.",
  nombrada:
    "Quien administra el equipo ya tiene su lugar de administrar, y el cambio quedó anotado. Desde el panel no se le puede quitar ni cambiar.",
  ya: "Quien administra el equipo ya tenía su lugar de administrar: no cambió nada.",
};

// ---------------------------------------------------------------------------
// T41: las claves de los roles de entrada y la llave del portero.
// ---------------------------------------------------------------------------

/** El nombre del secreto de las funciones donde va la llave del portero (entorno.ts). */
export const SECRETO_DE_LA_LLAVE = "PORTERO_LLAVE";
const SERVIDOR_DEL_REPARTIDOR = /^aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com$/;

export interface OpcionesDeClaves {
  readonly modo: ModoDeClaves;
  /** La conexión de quien migra. De ella sale el servidor de las direcciones. */
  readonly conexion: string;
  /** Vacío en ensayo: la dirección es la de la base de esta computadora. */
  readonly proyecto: string | undefined;
  readonly cifrado: Cifrado;
  /** Deja los secretos en las funciones de Supabase. Recibe { NOMBRE: valor } y no los repite. */
  readonly guardarSecretos: (secretos: Record<string, string>) => Promise<void>;
  /** Cómo nacen una clave y una llave. Solo las pruebas lo cambian. */
  readonly generar?: { readonly clave: () => string; readonly llave: () => string };
  /** Le pide al registro que tape un texto desde ahí en adelante. */
  readonly enmascarar?: (texto: string) => void;
}

/** En GitHub Actions, «::add-mask::» tapa ese texto en el registro; la línea misma no se muestra. */
export function enmascarar(texto: string, entorno: Entorno = process.env): void {
  if (entorno.GITHUB_ACTIONS === "true" && texto) console.log(`::add-mask::${texto}`);
}

/** El servidor del repartidor de Supabase de esta conexión; si es otro, se niega sin tocar la base. */
function servidorDelRepartidor(conexion: string): string {
  const { hostname } = new URL(conexion);
  if (!SERVIDOR_DEL_REPARTIDOR.test(hostname))
    throw new Error(
      "La conexión para migrar no va por el repartidor compartido de Supabase (aws-…pooler.supabase.com): de su servidor sale la dirección de las funciones. Use la del «Session pooler». No se tocó la base.",
    );
  return hostname;
}

/**
 * La dirección con que entra un rol de entrada. En el proyecto de Talento: el
 * mismo repartidor con que migra la conexión, en modo transacción y con el
 * usuario <rol>.<proyecto>. En ensayo: la misma base de esta computadora.
 */
export function direccionDeLaEntrada(o: {
  readonly conexion: string;
  readonly proyecto: string | undefined;
  readonly rol: string;
  readonly clave: string;
  readonly cifrado: Cifrado;
}): string {
  const url = new URL(o.conexion);
  if (o.proyecto === undefined) {
    url.username = o.rol;
    url.password = o.clave;
    url.search = "?sslmode=disable";
    return url.href;
  }
  servidorDelRepartidor(o.conexion);
  url.username = `${o.rol}.${o.proyecto}`;
  url.password = o.clave;
  url.port = PUERTO_DEL_MODO_TRANSACCION;
  url.search = `?sslmode=${o.cifrado}`;
  return url.href;
}

/**
 * Revisa los roles que ya existen: ninguno puede tener más de lo que esta
 * preparación da. Devuelve cuáles existen. Cada parte revisa solo los suyos:
 * quien tenga la clave de un flujo puede cambiar su propio rol, y eso no debe
 * frenar la rotación de las claves del servidor.
 */
async function revisarLosRoles(
  ejecutor: Ejecutor,
  todos: readonly { readonly rol: string; readonly toma: string }[],
): Promise<Set<string>> {
  const tomados = todos.map((r) => r.toma);
  const [{ length: hay } = []] = [
    await ejecutor.consultar(
      `select rolname from pg_catalog.pg_roles where rolname in (${lista(tomados)})`,
    ),
  ];
  if (hay !== new Set(tomados).size)
    throw new Error(
      "Falta alguno de los roles que toman los roles de entrada: primero se migra la base (migraciones-talento.yml). No se tocó la base.",
    );
  const filas = await ejecutor.consultar(
    `select r.rolname, r.rolcanlogin::text, r.rolsuper::text, r.rolbypassrls::text, r.rolcreatedb::text,
            r.rolcreaterole::text, r.rolreplication::text,
            (select coalesce(string_agg(g.rolname, ',' order by g.rolname), '')
               from pg_catalog.pg_auth_members m join pg_catalog.pg_roles g on g.oid = m.roleid
              where m.member = r.oid),
            r.rolinherit::text,
            (select count(*)::text from pg_catalog.pg_auth_members m
              where (m.member = r.oid and m.admin_option) or m.grantor = r.oid
                 -- Que alguien más tome este rol; quien lo creó lo toma siempre (con administración, desde PostgreSQL 16).
                 or (m.roleid = r.oid and m.member <> (select oid from pg_catalog.pg_roles where rolname = current_user))),
            -- Dueño de algo, o con un permiso dado directo sobre algo de esta base: 'o' y 'a'.
            (select count(*)::text from pg_catalog.pg_shdepend d
              where d.refclassid = 'pg_catalog.pg_authid'::regclass and d.refobjid = r.oid
                and d.deptype in ('o', 'a')
                and d.dbid in (0, (select oid from pg_catalog.pg_database where datname = pg_catalog.current_database()))),
            (select count(*)::text from pg_catalog.pg_db_role_setting s where s.setrole = r.oid)
       from pg_catalog.pg_roles r where r.rolname in (${lista(todos.map((r) => r.rol))})`,
  );
  const existen = new Set<string>();
  for (const [
    nombre,
    entra,
    superusuario,
    salta,
    creaBases,
    creaRoles,
    replica,
    miembro,
    hereda,
    membresiasDeMas,
    objetosPropios,
    ajustesPropios,
  ] of filas) {
    const rol = todos.find((r) => r.rol === nombre);
    if (!rol) continue;
    existen.add(rol.rol);
    const comoSeDeja =
      entra === "true" &&
      [superusuario, salta, creaBases, creaRoles, replica].every((v) => v === "false") &&
      miembro === rol.toma &&
      // Hereda lo que toma, no reparte ese rol ni es de nadie más, no es dueño de
      // nada ni tiene permisos propios, y ningún ajuste de sesión propio (por
      // ejemplo, session_replication_role) lo cambia.
      hereda === "true" &&
      membresiasDeMas === "0" &&
      objetosPropios === "0" &&
      ajustesPropios === "0";
    if (!comoSeDeja)
      throw new Error(
        `El rol ${rol.rol} ya existe con permisos de más o de menos: debe iniciar sesión, sin superusuario, sin saltarse la seguridad por fila, sin crear roles ni bases, sin replicar, sin ser dueño de nada, sin permisos propios ni ajustes propios, y solo tomar ${rol.toma} sin poder repartirlo. Alguien lo tocó por otro camino: no se cambió ninguna clave hasta entender qué pasó.`,
      );
  }
  return existen;
}

export interface ResultadoDeClaves {
  readonly creados: readonly string[];
  readonly conClaveNueva: readonly string[];
  readonly sinCambios: readonly string[];
  readonly llave: "nueva" | "ya";
  /** Los nombres (nunca los valores) de lo que se guardó en las funciones de Supabase. */
  readonly guardados: readonly string[];
}

/** Una corrida a la vez sobre las claves: dos a la vez pondrían dos llaves y una no la conocería nadie. */
const CANDADO_DE_LAS_CLAVES = "preparar-talento:claves";

export async function prepararClaves(
  ejecutor: Ejecutor,
  o: OpcionesDeClaves,
  informar: (linea: string) => void = console.log,
): Promise<ResultadoDeClaves> {
  // El candado cubre desde leer lo que hay hasta guardar los secretos.
  return conCandado(ejecutor, CANDADO_DE_LAS_CLAVES, () =>
    prepararClavesConCandado(ejecutor, o, informar),
  );
}

async function prepararClavesConCandado(
  ejecutor: Ejecutor,
  o: OpcionesDeClaves,
  informar: (linea: string) => void,
): Promise<ResultadoDeClaves> {
  const tapar = o.enmascarar ?? ((t: string) => enmascarar(t));
  const generar = o.generar ?? { clave: claveAlAzar, llave: () => randomBytes(32).toString("hex") };

  // 1. Lo que se puede revisar sin tocar la base, antes de generar nada.
  const existen = await revisarLosRoles(ejecutor, ROLES_DE_ENTRADA);
  const [llaves] = await ejecutor.consultar(
    `select count(*)::text from control.llave_del_portero
      where estado = 'activo' and sistema_codigo = ${literal(SISTEMA_DE_TALENTO)}
        and vigente_desde <= pg_catalog.now() and (vigente_hasta is null or vigente_hasta > pg_catalog.now())`,
  );
  const hayLlave = Number(llaves?.[0] ?? 0) > 0;

  // 2. Qué se hace con cada cosa. Lo que ya está y no se pidió cambiar, no se toca.
  const secretos: Record<string, string> = {};
  const todos: string[] = [];
  const guion = ["begin;"];
  const creados: string[] = [];
  const conClaveNueva: string[] = [];
  const sinCambios: string[] = [];
  for (const { rol, toma, secreto } of ROLES_DE_ENTRADA) {
    const existe = existen.has(rol);
    if (existe && o.modo === "crear") {
      sinCambios.push(rol);
      continue;
    }
    // La clave se tapa antes de cualquier cosa que pueda escribir.
    const clave = generar.clave();
    tapar(clave);
    todos.push(clave);
    const verificador = verificadorScram(clave);
    tapar(verificador);
    // Si la base repitiera la orden en un error, tampoco debe verse el verificador.
    todos.push(verificador);
    if (!FORMA_SCRAM.test(verificador))
      throw new Error("La forma SCRAM de la clave no salió bien.");
    // La dirección se arma antes de tocar la base: si la conexión no sirve para
    // armarla, no se cambia nada.
    const direccion = direccionDeLaEntrada({
      conexion: o.conexion,
      proyecto: o.proyecto,
      rol,
      clave,
      cifrado: o.cifrado,
    });
    tapar(direccion);
    todos.push(direccion);
    secretos[secreto] = direccion;
    // El rol y lo que toma salen de la lista de arriba y la forma SCRAM se revisó:
    // no llevan comillas.
    if (existe) {
      guion.push(`alter role ${rol} with password ${literal(verificador)};`);
      conClaveNueva.push(rol);
    } else {
      guion.push(...crearRol(rol, toma, verificador));
      creados.push(rol);
    }
  }
  const llaveNueva = o.modo === "rotar" || !hayLlave;
  if (llaveNueva) {
    const llave = generar.llave();
    tapar(llave);
    todos.push(llave);
    secretos[SECRETO_DE_LA_LLAVE] = llave;
    // El portero guarda solo el resumen; la llave vive en las funciones.
    const resumen = createHash("sha256").update(llave).digest("hex");
    todos.push(resumen);
    guion.push(`select portero.poner_llave(${literal(resumen)});`);
  }
  guion.push("commit;", "");

  // 3. La base primero, entera o nada. Si Supabase fallara después, la base ya
  // tiene las claves nuevas y nadie las conoce: eso se dice abajo.
  const sinNada = Object.keys(secretos).length === 0;
  if (!sinNada) {
    try {
      await ejecutor.aplicar(guion.join("\n"));
    } catch (error) {
      throw new Error(
        `No se pudieron poner las claves y su transacción se deshizo entera. Lo que dijo la base: ${taparValores(primeraLineaSinDatos(error), todos)}`,
        { cause: error },
      );
    }
  }
  informar(
    `Roles de entrada: ${creados.length} creados, ${conClaveNueva.length} con clave nueva y ${sinCambios.length} sin cambios.`,
  );
  informar(
    llaveNueva
      ? `Llave del portero: ${hayLlave ? "se sumó una nueva; la que servía sigue valiendo hasta que se retire" : "puesta por primera vez"}.`
      : "Llave del portero: ya había una vigente, no cambió.",
  );
  if (sinNada) return { creados, conClaveNueva, sinCambios, llave: "ya", guardados: [] };

  // 4. Supabase. Los nombres sí se dicen; los valores nunca.
  try {
    await o.guardarSecretos(secretos);
  } catch (error) {
    throw new Error(
      `La base ya tiene las claves nuevas, pero no se pudieron guardar en las funciones de Supabase (${Object.keys(secretos).join(", ")}): ${taparValores(primeraLineaSinDatos(error), todos)}\n` +
        "Nadie conoce esas claves. Revise el acceso a Supabase y corra otra vez la preparación con --rotar-claves una sola vez: pone otras y las guarda.",
      { cause: error },
    );
  }
  const guardados = Object.keys(secretos);
  informar(
    o.proyecto === undefined
      ? "Ensayo: las claves no se guardan en ninguna parte."
      : `Guardados en las funciones de Supabase: ${guardados.join(", ")}.`,
  );
  return { creados, conClaveNueva, sinCambios, llave: llaveNueva ? "nueva" : "ya", guardados };
}

const crearRol = (rol: string, toma: string, verificador: string) => [
  `create role ${rol} login nosuperuser nobypassrls nocreatedb nocreaterole noreplication inherit password ${literal(verificador)};`,
  `grant ${toma} to ${rol};`,
];

/**
 * Crea los roles de los flujos, o les vuelve a poner la clave de su secreto: la
 * verdad es el secreto, así que cambiarlo y correr esto es rotar. El que no
 * tiene secreto no se toca.
 */
export async function prepararRolesDeLosFlujos(
  ejecutor: Ejecutor,
  claves: ClavesDeLosFlujos,
  informar: (linea: string) => void = console.log,
): Promise<void> {
  const faltan = ROLES_DE_LOS_FLUJOS.filter((r) => claves[r.rol] === undefined).map(
    (r) => r.secreto,
  );
  if (faltan.length > 0)
    informar(
      `Faltan estos secretos en el entorno «talento»: ${faltan.join(", ")}. Sus roles no se tocaron. Escríbalos y corra esto otra vez: sin ellos no se carga el padrón.`,
    );
  if (faltan.length === ROLES_DE_LOS_FLUJOS.length) return;
  await conCandado(ejecutor, CANDADO_DE_LAS_CLAVES, async () => {
    const existen = await revisarLosRoles(ejecutor, ROLES_DE_LOS_FLUJOS);
    const guion = ["begin;"];
    const todos: string[] = [];
    const creados: string[] = [];
    const puestos: string[] = [];
    for (const { rol, toma } of ROLES_DE_LOS_FLUJOS) {
      const clave = claves[rol];
      if (clave === undefined) continue;
      enmascarar(clave);
      // La sal sale del rol y de la clave: repetir deja exactamente lo mismo, y
      // el repartidor no ve cambiar nada. Con 256 bits al azar no quita fuerza.
      const sal = createHash("sha256").update(`${rol}:${clave}`).digest().subarray(0, 16);
      const verificador = verificadorScram(clave, sal);
      enmascarar(verificador);
      todos.push(clave, verificador);
      if (!FORMA_SCRAM.test(verificador))
        throw new Error("La forma SCRAM de la clave no salió bien.");
      if (existen.has(rol)) {
        guion.push(`alter role ${rol} with password ${literal(verificador)};`);
        puestos.push(rol);
      } else {
        guion.push(...crearRol(rol, toma, verificador));
        creados.push(rol);
      }
    }
    if (creados.length + puestos.length > 0) {
      guion.push("commit;", "");
      try {
        await ejecutor.aplicar(guion.join("\n"));
      } catch (error) {
        throw new Error(
          `No se pudieron preparar los roles de los flujos y su transacción se deshizo entera. Lo que dijo la base: ${taparValores(primeraLineaSinDatos(error), todos)}`,
          { cause: error },
        );
      }
    }
    informar(
      `Roles de los flujos de GitHub: ${creados.length} creados y ${puestos.length} con la clave de su secreto.`,
    );
  });
}

/** Cambia por «…» cualquier valor secreto que se haya colado en un texto. */
function taparValores(texto: string, valores: readonly string[]): string {
  return valores.reduce((t, v) => (v ? t.replaceAll(v, "…") : t), texto);
}

const ENTORNO_DE_LA_CLI = [
  "PATH",
  "HOME",
  "TMPDIR",
  "LANG",
  "SUPABASE_ACCESS_TOKEN",
  "HTTPS_PROXY",
  "HTTP_PROXY",
  "NO_PROXY",
  "SSL_CERT_FILE",
] as const;

/**
 * Guarda los secretos con la CLI de Supabase, por un archivo temporal que solo
 * este programa puede leer: el valor nunca va en la línea de órdenes ni en la
 * salida.
 */
export function guardarConLaCli(proyecto: string, heredado: Entorno = process.env) {
  return async (secretos: Record<string, string>): Promise<void> => {
    const carpeta = await mkdtemp(path.join(tmpdir(), "coddvisor-talento-"));
    const archivo = path.join(carpeta, "secretos.env");
    try {
      // Un valor con comillas, barra, dólar o apóstrofo se leería distinto: se niega.
      for (const valor of Object.values(secretos))
        if (!/^[A-Za-z0-9._~+/=:@%?&#-]+$/.test(valor))
          throw new Error("Un secreto lleva signos que el archivo de la CLI leería distinto.");
      const lineas = Object.entries(secretos).map(([nombre, valor]) => `${nombre}="${valor}"`);
      await writeFile(archivo, `${lineas.join("\n")}\n`, { mode: 0o600 });
      // La CLI es un programa instalado por una acción de terceros: ve solo lo que
      // necesita para correr y entrar a Supabase, ni la conexión de quien migra
      // ni los correos ni el secreto de los trabajos.
      const entorno = Object.fromEntries(
        ENTORNO_DE_LA_CLI.filter((k) => heredado[k] !== undefined).map((k) => [k, heredado[k]]),
      ) as Record<string, string>;
      const r = spawnSync(
        "supabase",
        ["secrets", "set", "--project-ref", proyecto, "--env-file", archivo],
        { env: entorno, encoding: "utf8" },
      );
      if ((r.error as NodeJS.ErrnoException | undefined)?.code === "ENOENT")
        throw new Error("No se encontró la CLI de Supabase (supabase).");
      if (r.error) throw r.error;
      if (r.status !== 0) throw new Error(`supabase terminó con el código ${String(r.status)}`);
    } finally {
      await rm(carpeta, { recursive: true, force: true });
    }
  };
}

/**
 * Deja en las funciones de Supabase lo que enciende el correo de las invitaciones al
 * equipo (RF-TAL-52), con los nombres que leen entorno.ts y trabajos.ts. Sin las dos
 * cosas no guarda nada, y lo que ya estaba guardado sigue.
 */
export async function guardarElCorreoDelEquipo(
  { correoDelEquipo, proyecto }: Pick<EntradaDePreparar, "correoDelEquipo" | "proyecto">,
  guardar: (secretos: Record<string, string>) => Promise<void>,
  informar: (linea: string) => void = console.log,
): Promise<void> {
  if (correoDelEquipo === undefined) {
    informar(
      `Falta ${LLAVE_DEL_CORREO} o ${DIRECCION_DEL_CORREO} en el entorno «talento»: no se cambió nada del correo de las invitaciones al equipo.`,
    );
    return;
  }
  enmascarar(correoDelEquipo.llave);
  await guardar({
    CORREO_DEL_EQUIPO_LLAVE: correoDelEquipo.llave,
    CORREO_DEL_EQUIPO_DIRECCION: correoDelEquipo.direccion,
  });
  if (proyecto !== undefined)
    informar(
      "Guardados en las funciones de Supabase: CORREO_DEL_EQUIPO_LLAVE y CORREO_DEL_EQUIPO_DIRECCION.",
    );
}

/** Prepara la base de Talento: las cuentas (T40) y las claves (T41). */
export async function prepararTalento(
  entrada: EntradaDePreparar,
  informar: (linea: string) => void = console.log,
): Promise<void> {
  const sql = await abrirConexion(entrada);
  try {
    const ejecutor = ejecutorDe(sql);
    await prepararCuentas(
      ejecutor,
      { invitadas: entrada.invitadas, administra: entrada.administra, cola: entrada.cola },
      informar,
    );
    const guardar =
      entrada.proyecto === undefined ? async () => {} : guardarConLaCli(entrada.proyecto);
    await prepararClaves(
      ejecutor,
      {
        modo: entrada.claves,
        conexion: entrada.conexion,
        proyecto: entrada.proyecto,
        cifrado: entrada.cifrado,
        guardarSecretos: guardar,
      },
      informar,
    );
    if (entrada.secretoDeTrabajos) {
      enmascarar(entrada.secretoDeTrabajos);
      await guardar({ TRABAJOS_SECRETO: entrada.secretoDeTrabajos });
      if (entrada.proyecto !== undefined)
        informar("Guardado en las funciones de Supabase: TRABAJOS_SECRETO.");
    }
    await guardarElCorreoDelEquipo(entrada, guardar, informar);
    // Al final: si algo de los flujos está mal, lo del servidor ya quedó entero.
    await prepararRolesDeLosFlujos(ejecutor, entrada.clavesDeLosFlujos, informar);
  } finally {
    await sql.end();
  }
}

if (import.meta.main) {
  try {
    await prepararTalento(leerEntornoDePreparar(process.env, process.argv.slice(2)));
  } catch (error) {
    // Solo el mensaje: la traza de un error de conexión puede traer la dirección.
    console.error(`✘ ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
