// RNF-PRO-05 y RNF-SEG-05 (R9, T40 y T41; plan de R9, decisiones 9 y 14):
// preparar la base de Talento. Nadie escribe en ella a mano: lo que el equipo
// decide (quién entra, quién atiende la cola) y lo que nace al desplegar (las
// claves con que entra el servidor y la llave del portero) va por este flujo
// revisado, como una migración.
//
// Lo que promete:
// - Se niega si la conexión no es la del proyecto de Talento (o, en ensayo, si
//   no es de esta computadora): no toca nada y no repite la conexión.
// - Repetido, no duplica nada: ni las invitaciones ni a quien atiende la cola.
// - Ningún correo, ninguna clave, ninguna dirección con clave y ninguna llave
//   sale en lo que dice: el registro de la corrida es público.
// - Cada paso sobre la base es una sola transacción: sale entero o no sale.
//
// Lo que asume: la base ya está migrada (migrar-talento.ts).
//
// Qué pasa si la base no responde: la corrida falla en su primer paso y se
// repite sin daño. Si es Supabase quien no responde al guardar los secretos
// de las funciones, la base ya tiene las claves nuevas y nadie las conoce: el
// mensaje dice cómo seguir (--rotar-claves), sin ningún valor.
import type { Ejecutor, Sembrar } from "@coddvisor/base";
import { conexionDeTalento, type Entorno } from "./conexion-de-talento.ts";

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
  /** El correo de quien atiende la cola, en minúsculas. */
  readonly cola: string | undefined;
  readonly claves: ModoDeClaves;
  readonly cifrado: Cifrado;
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

  const cifrado = (entorno.TALENTO_CIFRADO?.trim() || "require") as Cifrado;
  if (!CIFRADOS.includes(cifrado))
    throw new Error(`TALENTO_CIFRADO es uno de estos: ${CIFRADOS.join(", ")}. No se tocó la base.`);

  const cola = leerCorreos(entorno.TALENTO_CORREO_COLA, "TALENTO_CORREO_COLA");
  if (cola.length > 1)
    throw new Error("TALENTO_CORREO_COLA lleva un solo correo: el de quien atiende la cola.");
  return {
    conexion,
    ensayo,
    proyecto: ensayo ? undefined : entorno.TALENTO_SUPABASE_PROYECTO?.trim(),
    invitadas: leerCorreos(entorno.TALENTO_CUENTAS_INVITADAS, "TALENTO_CUENTAS_INVITADAS"),
    cola: cola[0],
    claves: argumentos.includes("--rotar-claves") ? "rotar" : "crear",
    cifrado,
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

// ---------------------------------------------------------------------------
// T40: las cuentas invitadas y quien atiende la cola.
// ---------------------------------------------------------------------------

/** El rol del equipo que lee la cola. La base dice qué rol ve la parte «cola»: aquí se comprueba. */
export const ROL_DE_LA_COLA = "revisor";
const PARTE_DE_LA_COLA = "cola";
/** Una corrida a la vez sobre las cuentas: dos al mismo tiempo no duplican una invitación. */
const CANDADO_DE_LAS_CUENTAS = "talento.preparar.cuentas";

export interface ResultadoDeCuentas {
  readonly nuevas: number;
  readonly yaEstaban: number;
  /**
   * - ninguna: no se pidió a nadie.
   * - espera: invitada, pero todavía no entró: no hay cuenta a la que dar el lugar.
   * - atendida: quedó como quien lee la cola.
   * - ya: ya lo era.
   * - otro_rol: ya tiene un lugar en el equipo que no lee la cola; no se le cambia.
   */
  readonly cola: "ninguna" | "espera" | "atendida" | "ya" | "otro_rol";
}

const literal = (texto: string) => `'${texto.replaceAll("'", "''")}'`;

/** Una alta vigente de ese correo, de la invitación del equipo o de la de un negocio. */
const ALTA_VIGENTE = (correo: string) => `exists (
      select 1 from control.alta_permitida a
       where a.correo = ${literal(correo)} and a.estado = 'activo'
         and a.vigente_desde <= pg_catalog.now()
         and (a.vigente_hasta is null or a.vigente_hasta > pg_catalog.now()))`;

const ACCESO_ABIERTO = `e.sistema = 'talento' and e.estado = 'activo' and e.vigente_hasta is null`;

export async function prepararCuentas(
  ejecutor: Ejecutor,
  pedido: { readonly invitadas: readonly string[]; readonly cola?: string | undefined },
  informar: (linea: string) => void = console.log,
): Promise<ResultadoDeCuentas> {
  const correos = [...new Set([...pedido.invitadas, ...(pedido.cola ? [pedido.cola] : [])])];
  for (const c of correos)
    if (!CORREO.test(c)) throw new Error("Un correo no tiene la forma de un correo.");

  // Lo que ya está, solo para decir cuántas son nuevas. Lo que impide duplicar
  // es el candado del guion de abajo, no esta lectura.
  let yaEstaban = 0;
  for (const c of correos) {
    const [fila] = await ejecutor.consultar(`select ${ALTA_VIGENTE(c)}::text`);
    if (fila?.[0] === "true") yaEstaban += 1;
  }

  let rolDeLaCola: string | undefined;
  if (pedido.cola) {
    const [fila] = await ejecutor.consultar(
      `select count(*)::text from control.parte_del_rol_del_equipo p
        where p.rol_codigo = ${literal(ROL_DE_LA_COLA)} and p.parte = ${literal(PARTE_DE_LA_COLA)}
          and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or p.vigente_hasta > pg_catalog.now())`,
    );
    if (fila?.[0] !== "1")
      throw new Error(
        `El rol «${ROL_DE_LA_COLA}» ya no lee la cola en la base. Quien atiende la cola se elige con otro rol: cambie ROL_DE_LA_COLA en una solicitud. No se tocó la base.`,
      );
    rolDeLaCola = ROL_DE_LA_COLA;
  }

  const pasos = [
    "begin;",
    `select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(${literal(CANDADO_DE_LAS_CUENTAS)}));`,
    ...correos.map(
      (c) => `insert into control.alta_permitida (id, correo, vigente_desde)
  select nucleo.uuid_nuevo(), ${literal(c)}, pg_catalog.now()
   where not ${ALTA_VIGENTE(c)};`,
    ),
    ...(pedido.cola && rolDeLaCola
      ? [
          `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
  select nucleo.uuid_nuevo(), c.id, ${literal(rolDeLaCola)}, pg_catalog.now(), 'talento', 'piso'
    from control.cuenta c
   where c.correo = ${literal(pedido.cola)} and c.estado = 'activo' and c.situacion = 'activa'
     and not exists (select 1 from control.equipo_coddvisor e where e.cuenta_id = c.id and ${ACCESO_ABIERTO});`,
        ]
      : []),
    "commit;",
    "",
  ];

  // Lo que había de quien atiende la cola, antes del guion, para decir qué pasó.
  let antes: "sin_cuenta" | "sin_lugar" | "con_cola" | "otro_rol" | undefined;
  if (pedido.cola) {
    const [fila] = await ejecutor.consultar(
      `select case
          when not exists (select 1 from control.cuenta c where c.correo = ${literal(pedido.cola)} and c.estado = 'activo') then 'sin_cuenta'
          when exists (select 1 from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
                         join control.parte_del_rol_del_equipo p on p.rol_codigo = e.rol_del_equipo and p.parte = ${literal(PARTE_DE_LA_COLA)}
                        where c.correo = ${literal(pedido.cola)} and ${ACCESO_ABIERTO}) then 'con_cola'
          when exists (select 1 from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
                        where c.correo = ${literal(pedido.cola)} and ${ACCESO_ABIERTO}) then 'otro_rol'
          else 'sin_lugar' end`,
    );
    antes = fila?.[0] as typeof antes;
  }

  try {
    await ejecutor.aplicar(pasos.join("\n"));
  } catch (error) {
    // Solo la primera línea: el detalle de la base puede traer una fila, con un correo.
    const primera = (error instanceof Error ? error.message : String(error)).split("\n")[0] ?? "";
    throw new Error(
      `No se pudieron preparar las cuentas y su transacción se deshizo entera. Lo que dijo la base: ${primera.replace(/[^\s@]*@[^\s@]*/g, "…")}`,
      { cause: error },
    );
  }

  const nuevas = correos.length - yaEstaban;
  const cola: ResultadoDeCuentas["cola"] = !pedido.cola
    ? "ninguna"
    : antes === "sin_cuenta"
      ? "espera"
      : antes === "con_cola"
        ? "ya"
        : antes === "otro_rol"
          ? "otro_rol"
          : "atendida";
  informar(
    `Cuentas que pueden entrar: ${nuevas} nuevas y ${yaEstaban} que ya estaban (de ${correos.length}).`,
  );
  if (cola === "espera")
    informar(
      "Quien atiende la cola todavía no entró con Google: ya puede hacerlo. Cuando haya entrado, corra esto otra vez y quedará como quien lee la cola.",
    );
  else if (cola === "atendida") informar("Quien atiende la cola quedó con su lugar en el equipo.");
  else if (cola === "ya") informar("Quien atiende la cola ya tenía su lugar: no cambió nada.");
  else if (cola === "otro_rol")
    informar(
      "Quien atiende la cola ya tiene otro lugar en el equipo, uno que no lee la cola. No se le cambió: eso se hace con una migración que aprueba un administrador.",
    );
  return { nuevas, yaEstaban, cola };
}

/** Prepara la base de Talento: lo que hoy hace es las cuentas (T40); las claves se suman en T41. */
export async function prepararTalento(
  entrada: EntradaDePreparar,
  informar: (linea: string) => void = console.log,
): Promise<void> {
  const sql = await abrirConexion(entrada);
  try {
    const ejecutor = ejecutorDe(sql);
    await prepararCuentas(ejecutor, { invitadas: entrada.invitadas, cola: entrada.cola }, informar);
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
