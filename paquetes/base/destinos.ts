// La regla 6 de BD-15, hecha máquina (plan del paso 7, D8): de quién es cada
// esquema y cada tabla, y a qué base llega lo que una migración crea, llena o
// nombra. Es un solo dato con dos usos: revisarDestinos lee el texto de cada
// migración nueva, y revisarDuenos mira el catálogo de cada base de pruebas.
// La regla 6 de arquitectura/bases/02-base-de-datos.md dice lo mismo en
// palabras, y herramientas/destinos-en-02.test.ts exige que nombren lo mismo.
//
// Cuatro dueños:
//   comun              lo que toda base necesita para nacer (llega a las dos)
//   cuentas            las cuentas, los negocios y sus accesos. Viven en la
//                      base pública; sus funciones son de las dos bases
//   talento-comunidad  Talento y la comunidad: solo la base pública
//   gestion            el ERP: solo la base del ERP
import type { Migracion } from "./aplicar.ts";
import { type Base, COMUN, DESPACHADO } from "./bases.ts";
import { ejecutados, sinProveedor } from "./candado.ts";
import { leerSql, todoElCodigo } from "./sql.ts";

export type Dueno = "comun" | "cuentas" | "talento-comunidad" | "gestion";

/** De quién es un esquema: su dueño, y las tablas o los prefijos que tienen otro. */
export interface DestinoDeEsquema {
  /** El dueño de lo que no está en `tablas` ni en `prefijos`. Sin él, todo lo del esquema tiene que estar en una de las dos. */
  readonly dueno?: Dueno;
  /** Tabla (sin esquema) → su dueño. */
  readonly tablas?: Readonly<Record<string, Dueno>>;
  /** Prefijo → dueño: vale para la tabla con ese nombre y las que empiezan por él seguido de _. */
  readonly prefijos?: Readonly<Record<string, Dueno>>;
}

/**
 * Cada esquema y su dueño. Un esquema que no está aquí es una falta: se suma
 * con su dueño en la misma solicitud, y la regla 6 de 02 lo nombra.
 */
export const DESTINOS: Readonly<Record<string, DestinoDeEsquema>> = {
  // Lo de la base de datos misma: las extensiones y la cola de los trabajos.
  extensions: { dueno: "comun" },
  cola: { dueno: "comun" },
  pgmq: { dueno: "comun" },
  nucleo: {
    dueno: "cuentas",
    tablas: { tabla_registrada: "comun", moneda: "comun", parametro_legal: "comun" },
  },
  control: {
    dueno: "cuentas",
    tablas: {
      migracion_aplicada: "comun",
      // Las 18 tablas de control de Talento: solo las usa el rol de sus puertas,
      // por tabla o, en visita_por_hora, por columna. En acceso_retirado anotan
      // también las de identidad, que quitan el acceso de un integrante (R21).
      acceso_retirado: "talento-comunidad",
      aviso_publicado_de: "talento-comunidad",
      cambio_de_ficha: "talento-comunidad",
      cancelacion_del_negocio: "talento-comunidad",
      direccion_verificada: "talento-comunidad",
      intento_de_revisar_ruc: "talento-comunidad",
      lectura_del_equipo: "talento-comunidad",
      mensaje_a_coddvisor: "talento-comunidad",
      olvido: "talento-comunidad",
      postulacion_vista: "talento-comunidad",
      reporte_contado_de_cuenta: "talento-comunidad",
      reporte_de_aviso: "talento-comunidad",
      reportes_del_dia: "talento-comunidad",
      respuesta_del_negocio: "talento-comunidad",
      revision_del_equipo: "talento-comunidad",
      verificacion_negocio: "talento-comunidad",
      version_del_caso: "talento-comunidad",
      visita_por_hora: "talento-comunidad",
    },
  },
  identidad: { dueno: "cuentas" },
  portero: { dueno: "cuentas" },
  configuracion: {
    tablas: {
      // Los planes y lo que trae cada uno.
      plan: "cuentas",
      plan_del_negocio: "cuentas",
      derecho: "cuentas",
      // La situación tributaria.
      situacion_tributaria: "cuentas",
      situacion_de_la_empresa: "cuentas",
      // Lo que se ofrece al registrarse.
      pais_ofrecido: "cuentas",
      plan_en_el_registro: "cuentas",
      situacion_en_el_registro: "cuentas",
    },
    prefijos: {
      modulo: "gestion",
      regla_de_tienda: "gestion",
      traba: "gestion",
      opcion_para_anotar: "gestion",
    },
  },
  empleo: { dueno: "talento-comunidad" },
  comunidad: { dueno: "talento-comunidad" },
  // El ERP: los medios de cobro y la caja, y los esquemas que ya nombran sus planes.
  tesoreria: { dueno: "gestion" },
  ventas: { dueno: "gestion" },
  catalogo: { dueno: "gestion" },
  inventario: { dueno: "gestion" },
  contabilidad: { dueno: "gestion" },
  terceros: { dueno: "gestion" },
};

/**
 * Las funciones cuyo dueño no es el de su esquema (o cuyo esquema no tiene uno).
 * Las de configuracion se nombran una por una: sus nombres no siguen los de
 * sus tablas.
 */
export const FUNCIONES: Readonly<Record<string, Dueno>> = {
  "configuracion.derecho_del_negocio": "cuentas",
  "configuracion.plan_vigente": "cuentas",
  "configuracion.plan_de_fabrica": "cuentas",
  "configuracion.planes_del_negocio": "cuentas",
  "configuracion.anotar_modulo": "gestion",
  "configuracion.modulos_del_negocio": "gestion",
  "configuracion.modulos_del_plan": "gestion",
  "configuracion.sembrar_modulos": "gestion",
  "configuracion.trabar_modulos": "gestion",
  // D5: sus próximas versiones nacen en migraciones-gestion/.
  "identidad.encender_modulo": "gestion",
};

/**
 * Lo que cada base tiene a su manera (D5): una común no lo reemplaza. Cada
 * base escribe su versión en su carpeta, y la deriva entre las dos fotos exige
 * que coincidan en lo que comparten.
 */
export const DE_CADA_BASE: readonly string[] = ["nucleo.rol_de_puertas"];

/** Los roles de una sola base. */
export const ROLES: Readonly<Record<string, Dueno>> = {
  // El flujo que exporta la lista de olvidados y vuelve a olvidar (R21, RF-TAL-16).
  coddvisor_olvidos: "talento-comunidad",
  coddvisor_puertas_empleo: "talento-comunidad",
};

/**
 * Las filas de permisos: comunes aunque nombren una acción del ERP, porque el
 * registro de las cuentas las lee para dar accesos (regla 6 de 02, «Lo común»).
 */
export const FILAS_DE_PERMISOS: readonly string[] = [
  "identidad.permiso",
  "identidad.permiso_de_rol",
];

/**
 * Las 9 tablas del ERP que ya están en la base pública y esperan al paso 11,
 * que las retira contando sus filas (D5). Hasta entonces son iguales en las
 * dos bases: una común puede corregir sus funciones, pero no les suma columnas
 * ni les cambia la forma.
 */
export const ESPERAN_AL_PASO_11: readonly string[] = [
  "tesoreria.cambio_de_medios",
  "tesoreria.medio_de_cobro",
  "tesoreria.medio_de_fabrica",
  "tesoreria.operacion",
  "tesoreria.uso_de_medio",
  "tesoreria.version_de_medios",
  "configuracion.modulo",
  "configuracion.modulo_de_fabrica",
  "configuracion.modulo_del_negocio",
];

/**
 * Las funciones de las 9 tablas cuyas próximas versiones nacen en la carpeta del
 * ERP, y no en la común (plan del paso 7, D5). Las demás funciones de las 9, las
 * de los módulos también, se corrigen en la común: hasta los pasos 10 y 11 el
 * servidor las usa en la base pública.
 */
const NACEN_EN_EL_ERP: readonly string[] = ["identidad.encender_modulo"];

/** Los esquemas del propio PostgreSQL: no son de nadie. */
const DE_POSTGRES = ["pg_catalog", "information_schema", "pg_toast", "public"];
const esDePostgres = (esquema: string) =>
  DE_POSTGRES.includes(esquema) || esquema.startsWith("pg_");

/** El dueño de una tabla (o de cualquier relación), o undefined si no tiene. */
export function duenoDe(esquema: string, tabla: string): Dueno | undefined {
  const d = DESTINOS[esquema];
  if (d === undefined) return undefined;
  const propia = d.tablas?.[tabla];
  if (propia !== undefined) return propia;
  for (const [prefijo, dueno] of Object.entries(d.prefijos ?? {})) {
    if (tabla === prefijo || tabla.startsWith(`${prefijo}_`)) return dueno;
  }
  return d.dueno;
}

/** El dueño de una función, o undefined si no tiene. */
export function duenoDeFuncion(esquema: string, funcion: string): Dueno | undefined {
  return FUNCIONES[`${esquema}.${funcion}`] ?? DESTINOS[esquema]?.dueno;
}

/**
 * Los dueños cuyo contenido existe en cada base. Lo de las cuentas está en las
 * dos: la base del ERP lo recibe con lo despachado, vacío, hasta que la ficha
 * (pasos 9 y 12) decida cómo llegan de verdad.
 */
const DUENOS_DE_CADA_BASE: Readonly<Record<Base, readonly Dueno[]>> = {
  "talento-comunidad": ["comun", "cuentas", "talento-comunidad"],
  gestion: ["comun", "cuentas", "gestion"],
};

/**
 * Si lo que tiene ese dueño existe en la base. Sin dueño, sí: lo que la lista
 * no clasifica se exige en todas partes, para no esconderlo (revisarDuenos ya
 * lo señala aparte).
 */
export function existeEn(base: Base, dueno: Dueno | undefined): boolean {
  return dueno === undefined || DUENOS_DE_CADA_BASE[base].includes(dueno);
}

/** La carpeta adonde va lo de un dueño que no es común. */
const CARPETA_DEL_DUENO: Readonly<Record<Dueno, string>> = {
  comun: `${COMUN}/`,
  cuentas: "migraciones-talento-comunidad/",
  "talento-comunidad": "migraciones-talento-comunidad/",
  gestion: "migraciones-gestion/",
};
const QUE_ES: Readonly<Record<Dueno, string>> = {
  comun: "de las dos bases",
  cuentas: "de las cuentas, que viven en la base pública",
  "talento-comunidad": "de Talento o la comunidad",
  gestion: "del ERP",
};

/** Una migración con la carpeta donde vive. */
export interface MigracionEnSuCarpeta extends Migracion {
  readonly carpeta: string;
}

interface Lectura {
  readonly creadas: string[];
  readonly llenadas: string[];
  readonly cambiadas: string[];
  readonly funciones: { readonly nombre: string; readonly reemplaza: boolean }[];
  readonly esquemas: string[];
  readonly vistas: string[];
  readonly nombres: string[];
  readonly roles: string[];
}

const NOMBRE = String.raw`([a-z_][a-z0-9_]*)\s*\.\s*([a-z_][a-z0-9_]*)`;
const todas = (re: RegExp, texto: string) => [...texto.matchAll(re)];

/** Lo que una migración crea, llena, cambia y nombra: en su código, en lo que corre un EXECUTE y en los nombres que pasa a preparar_tabla. */
export function leerMigracion(m: Migracion): Lectura {
  const propio = sinProveedor(m.sql, m.nombre);
  const ejecutado = leerSql(propio).crudas.flatMap((c) => ejecutados(c, true).textos);
  const codigo = [...todoElCodigo(propio), ...ejecutado.flatMap(todoElCodigo)]
    .join("\n")
    .toLowerCase();
  const crudo = [propio, ...ejecutado].join("\n").toLowerCase();
  const nombre = (x: RegExpMatchArray, i = 1) => `${x[i]}.${x[i + 1]}`;
  const creadas = [
    ...todas(
      new RegExp(
        String.raw`\bcreate\s+(?:unlogged\s+)?table\s+(?:if\s+not\s+exists\s+)?${NOMBRE}`,
        "g",
      ),
      codigo,
    ),
    ...todas(new RegExp(String.raw`\bpreparar_tabla\s*\(\s*'${NOMBRE}'`, "g"), crudo),
  ].map((x) => nombre(x));
  const llenadas = todas(
    new RegExp(
      String.raw`\b(?:insert\s+into|update|merge\s+into|copy)\s+(?:only\s+)?${NOMBRE}`,
      "g",
    ),
    codigo,
  ).map((x) => nombre(x));
  const cambiadas = [
    ...todas(
      new RegExp(String.raw`\balter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?${NOMBRE}`, "g"),
      codigo,
    ),
    ...todas(
      new RegExp(
        String.raw`\bcreate\s+(?:unique\s+)?index\b[^;]*?\bon\s+(?:only\s+)?${NOMBRE}`,
        "g",
      ),
      codigo,
    ),
  ].map((x) => nombre(x));
  const funciones = todas(
    new RegExp(String.raw`\bcreate\s+(or\s+replace\s+)?(?:function|procedure)\s+${NOMBRE}`, "g"),
    codigo,
  ).map((x) => ({ nombre: nombre(x, 2), reemplaza: x[1] !== undefined }));
  const esquemas = todas(
    /\bcreate\s+schema\s+(?:if\s+not\s+exists\s+)?([a-z_][a-z0-9_]*)/g,
    codigo,
  ).map((x) => x[1] ?? "");
  const vistas = todas(
    new RegExp(
      String.raw`\bcreate\s+(?:or\s+replace\s+)?(?:recursive\s+)?(?:materialized\s+)?view\s+(?:if\s+not\s+exists\s+)?${NOMBRE}`,
      "g",
    ),
    codigo,
  ).map((x) => nombre(x));
  const nombres = todas(new RegExp(String.raw`\b${NOMBRE}\b`, "g"), codigo).map((x) => nombre(x));
  const roles = Object.keys(ROLES).filter((r) => new RegExp(String.raw`\b${r}\b`).test(codigo));
  return { creadas, llenadas, cambiadas, funciones, esquemas, vistas, nombres, roles };
}

const partir = (n: string): [string, string] => {
  const i = n.indexOf(".");
  return [n.slice(0, i), n.slice(i + 1)];
};

/**
 * La regla 6 en el texto de cada migración nueva (D8). `migraciones` son
 * todas las de las cuatro carpetas, cada una con la suya: lo despachado no se
 * revisa, pero de ahí salen las funciones que ya existen y dónde nació cada
 * tabla. Cada falta dice a qué carpeta mover el archivo.
 */
export function revisarDestinos(migraciones: readonly MigracionEnSuCarpeta[]): string[] {
  const faltas: string[] = [];
  const lecturas = migraciones.map((m) => ({ m, l: leerMigracion(m) }));
  // Dónde nació cada tabla: una común no nombra la de una sola base.
  const nacidaEn = new Map<string, string>();
  for (const { m, l } of lecturas) {
    for (const t of l.creadas) if (!nacidaEn.has(t)) nacidaEn.set(t, m.carpeta);
  }
  // Lo que ya existe en lo despachado: una común lo puede reemplazar si es de las 9 tablas.
  const funcionesDespachadas = new Set(
    lecturas
      .filter(({ m }) => m.carpeta === DESPACHADO)
      .flatMap(({ l }) => l.funciones.map((f) => f.nombre)),
  );
  const esDeLas9 = (n: string) =>
    ESPERAN_AL_PASO_11.includes(n) ||
    (funcionesDespachadas.has(n) && duenoDeFuncion(...partir(n)) === "gestion");

  for (const { m, l } of lecturas) {
    if (m.carpeta === DESPACHADO) continue;
    const falta = (texto: string) => faltas.push(`${m.carpeta}/${m.nombre}: ${texto}`);
    const mover = (d: Dueno) => `va en ${CARPETA_DEL_DUENO[d]}`;

    // Un esquema sin dueño, en cualquier carpeta.
    const sinDueno = new Set<string>();
    for (const e of [
      ...l.esquemas,
      ...[...l.creadas, ...l.funciones.map((f) => f.nombre)].map((n) => partir(n)[0]),
    ]) {
      if (!esDePostgres(e) && DESTINOS[e] === undefined) sinDueno.add(e);
    }
    for (const e of sinDueno) {
      falta(
        `el esquema ${e} no tiene dueño en paquetes/base/destinos.ts. Súmelo con su dueño, y nómbrelo en la regla 6 de 02`,
      );
    }

    if (m.carpeta === "migraciones-talento-comunidad") {
      for (const [que, tablas] of [
        ["crea", l.creadas],
        ["llena", l.llenadas],
      ] as const) {
        for (const t of new Set(tablas)) {
          if (duenoDe(...partir(t)) === "gestion")
            falta(`${que} ${t}, que es ${QUE_ES.gestion}: ${mover("gestion")}`);
        }
      }
      // Ni crea un esquema o una vista del ERP, ni cambia la forma de una
      // tabla del ERP (las 9 tampoco, hasta el paso 11), ni crea o reemplaza
      // una función del ERP: llegaría solo a la base pública. Una corrección
      // de las 9 va en la común, para las dos bases; una función de un módulo
      // (FUNCIONES, D5), en la del ERP.
      for (const e of new Set(l.esquemas)) {
        if (DESTINOS[e]?.dueno === "gestion")
          falta(`crea el esquema ${e}, que es ${QUE_ES.gestion}: ${mover("gestion")}`);
      }
      for (const v of new Set(l.vistas)) {
        if (duenoDe(...partir(v)) === "gestion")
          falta(`crea la vista ${v}, que es ${QUE_ES.gestion}: ${mover("gestion")}`);
      }
      for (const t of new Set(l.cambiadas)) {
        if (duenoDe(...partir(t)) === "gestion") {
          falta(
            `cambia la forma de ${t}, que es ${QUE_ES.gestion}: ${ESPERAN_AL_PASO_11.includes(t) ? "las 9 tablas que esperan al paso 11 no cambian de forma hasta entonces" : mover("gestion")}`,
          );
        }
      }
      for (const f of l.funciones) {
        if (duenoDeFuncion(...partir(f.nombre)) !== "gestion") continue;
        if (esDeLas9(f.nombre) && !NACEN_EN_EL_ERP.includes(f.nombre)) {
          falta(
            `reemplaza ${f.nombre}, de las 9 tablas que esperan al paso 11: va en ${CARPETA_DEL_DUENO.comun}, para que las dos bases la tengan igual`,
          );
        } else {
          falta(
            `${f.reemplaza ? "reemplaza" : "crea"} ${f.nombre}, que es ${QUE_ES.gestion}: ${mover("gestion")}`,
          );
        }
      }
    } else if (m.carpeta === "migraciones-gestion") {
      for (const [que, tablas] of [
        ["crea", l.creadas],
        ["llena", l.llenadas],
      ] as const) {
        for (const t of new Set(tablas)) {
          const d = duenoDe(...partir(t));
          if (FILAS_DE_PERMISOS.includes(t)) {
            falta(
              `${que} ${t}: las filas de permisos son de las dos bases y van en ${CARPETA_DEL_DUENO.comun}, aunque nombren una acción del ERP`,
            );
          } else if (d === "cuentas" || d === "talento-comunidad") {
            falta(`${que} ${t}, que es ${QUE_ES[d]}: ${mover(d)}`);
          }
        }
      }
      // Una corrección de una función de las 9 llega a las dos bases: va en
      // la común. Solo las de NACEN_EN_EL_ERP nacen aquí (D5).
      for (const f of l.funciones) {
        if (f.reemplaza && esDeLas9(f.nombre) && !NACEN_EN_EL_ERP.includes(f.nombre)) {
          falta(
            `reemplaza ${f.nombre}, de las 9 tablas que esperan al paso 11: va en ${CARPETA_DEL_DUENO.comun}, para que las dos bases la tengan igual`,
          );
        }
      }
    } else if (m.carpeta === COMUN) {
      for (const e of new Set(l.esquemas)) {
        const d = DESTINOS[e]?.dueno;
        if (d === "gestion" || d === "talento-comunidad") {
          falta(
            `crea el esquema ${e}, que es ${QUE_ES[d]}: una común crea solo esquemas de las dos bases; ${mover(d)}`,
          );
        }
      }
      for (const t of new Set(l.creadas)) {
        const d = duenoDe(...partir(t));
        if (d !== undefined && d !== "comun") {
          falta(
            `crea ${t}, que es ${QUE_ES[d]}: una común crea solo tablas de las dos bases; ${mover(d)}`,
          );
        }
      }
      for (const t of new Set(l.llenadas)) {
        const d = duenoDe(...partir(t));
        if (d !== undefined && d !== "comun" && !FILAS_DE_PERMISOS.includes(t) && !esDeLas9(t)) {
          falta(
            `llena ${t}, que es ${QUE_ES[d]}: una común llena solo tablas de las dos bases y las filas de permisos; ${mover(d)}`,
          );
        }
      }
      for (const t of new Set(l.cambiadas)) {
        const d = duenoDe(...partir(t));
        if (d === "gestion" || d === "talento-comunidad") {
          falta(
            `cambia la forma de ${t}, que es ${QUE_ES[d]}: ${ESPERAN_AL_PASO_11.includes(t) ? "las 9 tablas que esperan al paso 11 no cambian de forma hasta entonces" : mover(d)}`,
          );
        }
      }
      for (const f of l.funciones) {
        if (DE_CADA_BASE.includes(f.nombre)) {
          falta(
            `reemplaza ${f.nombre}, que cada base tiene a su manera: su versión va en migraciones-talento-comunidad/ y en migraciones-gestion/, y las dos coinciden en lo que comparten`,
          );
          continue;
        }
        const d = duenoDeFuncion(...partir(f.nombre));
        if (d === "gestion" && f.reemplaza && esDeLas9(f.nombre)) continue;
        if (d === "gestion" || d === "talento-comunidad") {
          falta(`crea ${f.nombre}, que es ${QUE_ES[d]}: ${mover(d)}`);
        }
      }
      const yaDichas = new Set([...l.creadas, ...l.cambiadas, ...l.funciones.map((f) => f.nombre)]);
      for (const n of new Set(l.nombres)) {
        if (yaDichas.has(n) || esDeLas9(n) || DE_CADA_BASE.includes(n)) continue;
        const [e, x] = partir(n);
        const d = FUNCIONES[n] ?? duenoDe(e, x);
        if (d === "gestion" || d === "talento-comunidad") {
          falta(`nombra ${n}, que es ${QUE_ES[d]}: ${mover(d)}`);
        } else {
          const nacida = nacidaEn.get(n);
          if (nacida !== undefined && nacida !== DESPACHADO && nacida !== COMUN) {
            falta(
              `nombra ${n}, que nació en ${nacida}/ y solo existe en una base: va en ${nacida}/`,
            );
          }
        }
      }
      for (const r of l.roles) {
        const d = ROLES[r] ?? "comun";
        falta(`nombra el rol ${r}, que es ${QUE_ES[d]}: ${mover(d)}`);
      }
    }
  }
  return faltas;
}

/** Lo que el catálogo de una base dice que existe. */
export interface Catalogo {
  readonly esquemas: readonly string[];
  /** esquema.tabla de cada relación (tablas, vistas, secuencias, tipos compuestos). */
  readonly relaciones: readonly string[];
  /** esquema.funcion */
  readonly funciones: readonly string[];
  readonly roles: readonly string[];
}

/**
 * La regla 6 en el catálogo de una base (D8). Todo tiene dueño. La base
 * pública no tiene nada del ERP fuera de las 9 tablas que esperan al paso 11,
 * y cada una sigue existiendo. La base del ERP no tiene nada de Talento ni de
 * la comunidad.
 */
export function revisarDuenos(c: Catalogo, base: Base): string[] {
  const faltas: string[] = [];
  const propios = (n: string) => !esDePostgres(partir(n)[0]);
  for (const e of c.esquemas) {
    if (!esDePostgres(e) && DESTINOS[e] === undefined)
      faltas.push(`${e}: el esquema no tiene dueño en destinos.ts`);
  }
  const relaciones = c.relaciones.filter(propios);
  const funciones = c.funciones.filter(propios);
  for (const r of relaciones) {
    if (DESTINOS[partir(r)[0]] !== undefined && duenoDe(...partir(r)) === undefined)
      faltas.push(`${r}: no tiene dueño en destinos.ts`);
  }
  for (const f of funciones) {
    if (DESTINOS[partir(f)[0]] !== undefined && duenoDeFuncion(...partir(f)) === undefined)
      faltas.push(`${f}: la función no tiene dueño en destinos.ts`);
  }
  if (base === "talento-comunidad") {
    const esquemasDeLas9 = new Set(ESPERAN_AL_PASO_11.map((t) => partir(t)[0]));
    for (const e of c.esquemas) {
      if (DESTINOS[e]?.dueno === "gestion" && !esquemasDeLas9.has(e))
        faltas.push(
          `${e}: el esquema es del ERP y no tiene ninguna de las 9 que esperan al paso 11; va solo en la base del ERP`,
        );
    }
    // Tablas y vistas: una vista del ERP tampoco existe en la base pública.
    for (const r of relaciones) {
      if (duenoDe(...partir(r)) === "gestion" && !ESPERAN_AL_PASO_11.includes(r))
        faltas.push(
          `${r}: es del ERP y no es de las 9 que esperan al paso 11; va solo en la base del ERP`,
        );
    }
    for (const t of ESPERAN_AL_PASO_11) {
      if (!relaciones.includes(t))
        faltas.push(
          `${t}: es de las 9 que esperan al paso 11 y ya no existe; se retira en el paso 11, contando sus filas`,
        );
    }
  } else {
    for (const e of c.esquemas) {
      if (DESTINOS[e]?.dueno === "talento-comunidad")
        faltas.push(`${e}: el esquema es de Talento o la comunidad y la base del ERP no lo tiene`);
    }
    for (const r of relaciones) {
      if (duenoDe(...partir(r)) === "talento-comunidad")
        faltas.push(`${r}: es de Talento o la comunidad y la base del ERP no la tiene`);
    }
    for (const f of funciones) {
      if (duenoDeFuncion(...partir(f)) === "talento-comunidad")
        faltas.push(`${f}: la función es de Talento o la comunidad y la base del ERP no la tiene`);
    }
    for (const r of c.roles) {
      if (ROLES[r] === "talento-comunidad")
        faltas.push(`${r}: el rol es de Talento o la comunidad y la base del ERP no lo tiene`);
    }
  }
  return faltas;
}

/** Lee del catálogo lo que revisarDuenos necesita. */
export async function leerCatalogo(consultar: <T>(sql: string) => Promise<T[]>): Promise<Catalogo> {
  const lista = async (sql: string) => (await consultar<{ n: string }>(sql)).map((f) => f.n);
  return {
    esquemas: await lista("select nspname as n from pg_namespace order by 1"),
    relaciones: await lista(
      `select n.nspname || '.' || c.relname as n from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind in ('r', 'p', 'v', 'm', 'f') order by 1`,
    ),
    funciones: await lista(
      `select distinct n.nspname || '.' || p.proname as n from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
        order by 1`,
    ),
    roles: await lista("select rolname as n from pg_roles order by 1"),
  };
}
