// Las fronteras entre módulos, en la base (05-modulos.md). dependency-cruiser
// revisa las del código TypeScript; esta prueba revisa las de la base, que el
// código no ve:
// - un módulo llama a otro solo si la tabla de 05 dice que lo usa. En la base,
//   «llamar» es que el rol de puertas de un esquema pueda ejecutar una función
//   de otro (BD-14: cada esquema tiene su rol, nucleo.rol_de_puertas);
// - una clave foránea entre módulos apunta solo al núcleo (regla 2). El plano
//   de control (control) y el portero son del núcleo.
// La tabla de 05 es la fuente: esta prueba la lee de ahí en cada corrida. Vive
// en herramientas/ y no en paquetes/base/: un documento no puede ser parte de la
// memoria de Turbo (solo-documentos.test.ts), y estas pruebas corren siempre,
// también en una solicitud de solo documentos.
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { baseMigrada } from "../paquetes/base/pruebas/apoyo.ts";
import { CONTROL_QUE_APUNTA_FUERA } from "../paquetes/base/verificador.ts";

/** La base de prueba, como la da paquetes/base: la raíz no depende de PGlite. */
type Base = Awaited<ReturnType<typeof baseMigrada>>;

const NUCLEO = "nucleo";

/** Los esquemas que no son un módulo propio, y de quién son. */
const ESQUEMA_DEL_NUCLEO: Readonly<Record<string, string>> = {
  control: "el plano de control: la cuenta es del núcleo (05, regla 2)",
  portero: "abre el negocio o la persona en cada pedido: corre con el rol de puertas del núcleo",
};

/** Los esquemas que no son de ningún módulo, con su razón. */
const FUERA_DE_LOS_MODULOS: Readonly<Record<string, string>> = {
  public: "el de PostgreSQL; no guarda nada de Coddvisor",
  extensions: "las extensiones, como en Supabase",
  trabajos: "la cola de trabajos del servidor, de ningún módulo",
  pgmq: "la cola de trabajos en la base (pgmq), de ningún módulo; reemplaza a trabajos (R9 de Talento)",
  cola: "las funciones de la cola de trabajos, encima de pgmq, de ningún módulo (R9 de Talento)",
};

/**
 * Lo que el núcleo llama de un módulo y 05 no deja (regla 4: el núcleo no
 * conoce a los módulos). Es una lista cerrada, a la vista: cada entrada dice
 * por qué existe y se quita cuando deja de existir.
 */
const NUCLEO_QUE_LLAMA_A_UN_MODULO: Readonly<Record<string, string>> = {
  "identidad.es_del_equipo(uuid)":
    "el portero del equipo (portero.abrir_equipo) pregunta si la cuenta es del equipo de Coddvisor (20261212090000_integrantes.sql)",
  "identidad.es_del_equipo_en(uuid,text)":
    "el portero del equipo con sistema (portero.abrir_equipo_de) pregunta si la cuenta tiene acceso en ese sistema (20261219090000_portero_del_equipo_con_sistema.sql)",
  "identidad.partes_de_la_entrada(uuid,uuid,text)":
    "el portero del equipo (portero.abrir_equipo_de) pregunta qué partes del panel abre una sesión sin el código de la app; en la base del ERP, ninguna (20270119081500_las_partes_que_abre_el_portero.sql, R50 de Talento)",
};

/** La tabla «Qué depende de qué» de 05-modulos.md: cada módulo y los que usa. */
async function tablaDe05(): Promise<Map<string, Set<string>>> {
  const texto = await readFile(
    new URL("../arquitectura/bases/05-modulos.md", import.meta.url),
    "utf8",
  );
  const usa = new Map<string, Set<string>>();
  for (const linea of texto.split("\n")) {
    const fila = /^\|\s*`([a-z_]+)`\s*\|[^|]*\|([^|]*)\|\s*$/.exec(linea);
    if (!fila) continue;
    const [, modulo = "", lista = ""] = fila;
    const nombres = lista.trim() === "Nadie" ? [] : lista.split(",").map((n) => n.trim());
    usa.set(modulo, new Set(nombres.filter(Boolean)));
  }
  return usa;
}

/** Las faltas de frontera de la base, comparadas con la tabla de 05. */
async function faltasDeFrontera(db: Base, usa: Map<string, Set<string>>): Promise<string[]> {
  const faltas: string[] = [];
  const esquemas = (
    await db.query<{ esquema: string; rol: string | null }>(
      `select n.nspname as esquema, nucleo.rol_de_puertas(n.nspname) as rol
         from pg_namespace n
        where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
        order by 1`,
    )
  ).rows;

  const moduloDe = new Map<string, string>();
  for (const { esquema } of esquemas) {
    if (esquema in FUERA_DE_LOS_MODULOS) continue;
    if (esquema in ESQUEMA_DEL_NUCLEO) moduloDe.set(esquema, NUCLEO);
    else if (usa.has(esquema)) moduloDe.set(esquema, esquema);
    else faltas.push(`${esquema}: es un esquema sin fila en la tabla de 05-modulos.md`);
  }
  const moduloDelRol = new Map<string, string>();
  for (const { esquema, rol } of esquemas) {
    const modulo = moduloDe.get(esquema);
    if (rol && modulo) moduloDelRol.set(rol, modulo);
  }

  // Quién ejecuta las puertas de cada esquema.
  const llamadas = (
    await db.query<{ funcion: string; esquema: string; rol: string }>(
      `select distinct pg_catalog.replace(p.oid::regprocedure::text, ' ', '') as funcion,
              n.nspname as esquema, r.rolname as rol
         from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         cross join lateral pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))) a
         join pg_roles r on r.oid = a.grantee
        where a.privilege_type = 'EXECUTE' and r.rolname like 'coddvisor\\_puertas\\_%'
        order by 1, 3`,
    )
  ).rows;
  const usadas = new Set<string>();
  for (const { funcion, esquema, rol } of llamadas) {
    const llamado = moduloDe.get(esquema);
    const quien = moduloDelRol.get(rol);
    if (!llamado || !quien || llamado === quien || llamado === NUCLEO) continue;
    if (usa.get(quien)?.has(llamado)) continue;
    if (quien === NUCLEO && funcion in NUCLEO_QUE_LLAMA_A_UN_MODULO) {
      usadas.add(funcion);
      continue;
    }
    faltas.push(
      `${funcion}: la ejecuta ${rol}, de ${quien}, y 05-modulos.md no dice que ${quien} use a ${llamado}`,
    );
  }
  for (const funcion of Object.keys(NUCLEO_QUE_LLAMA_A_UN_MODULO)) {
    if (!usadas.has(funcion)) {
      faltas.push(
        `${funcion}: está en NUCLEO_QUE_LLAMA_A_UN_MODULO y el núcleo ya no la ejecuta; se quita de la lista`,
      );
    }
  }

  // Las claves foráneas entre esquemas.
  const claves = (
    await db.query<{ desde: string; hacia: string; clave: string; tabla: string }>(
      `select o_n.nspname as desde, t_n.nspname as hacia,
              o_n.nspname || '.' || o.relname || '.' || c.conname as clave,
              o.oid::regclass::text || ' → ' || t.oid::regclass::text as tabla
         from pg_constraint c
         join pg_class o on o.oid = c.conrelid join pg_namespace o_n on o_n.oid = o.relnamespace
         join pg_class t on t.oid = c.confrelid join pg_namespace t_n on t_n.oid = t.relnamespace
        where c.contype = 'f' and o_n.nspname <> t_n.nspname
        order by 3`,
    )
  ).rows;
  for (const { desde, hacia, clave, tabla } of claves) {
    const de = moduloDe.get(desde);
    const a = moduloDe.get(hacia);
    if (!de || !a || de === a || a === NUCLEO) continue;
    if (clave in CONTROL_QUE_APUNTA_FUERA) continue;
    faltas.push(
      `${tabla}: una clave foránea de ${de} a ${a}; entre módulos solo se apunta al núcleo (05, regla 2)`,
    );
  }
  return faltas;
}

let db: Base;
let usa: Map<string, Set<string>>;
// Sin copia de hoy (la primera corrida del día UTC o con migraciones nuevas),
// baseMigrada() migra de cero, y esta es la primera prueba de pnpm verificar
// que la pide. Sin carga tarda unos 3 s; con varias sesiones verificando a la
// vez (carga 143 en 10 núcleos) tardó 38 s. Los 10 s de vitest
// no alcanzan: espera hasta 120 s.
beforeAll(async () => {
  db = await baseMigrada();
  usa = await tablaDe05();
}, 120_000);
afterAll(async () => {
  await db.close();
});

describe("RF-CON-01: las fronteras de la base siguen la tabla de 05-modulos.md", () => {
  it("RF-CON-01: la tabla de 05 se lee entera (contabilidad no usa módulos de negocio, tesorería usa a contabilidad)", () => {
    expect(usa.get("nucleo")).toEqual(new Set());
    expect(usa.get("contabilidad")).toEqual(new Set(["nucleo", "configuracion"]));
    expect(usa.get("tesoreria")).toEqual(
      new Set(["nucleo", "configuracion", "identidad", "terceros", "contabilidad"]),
    );
  });

  it("RF-CON-01: ningún rol de puertas ejecuta lo de un módulo que 05 no le deja, y ninguna clave cruza módulos", async () => {
    expect(await faltasDeFrontera(db, usa)).toEqual([]);
  });

  it("RF-CON-01: frena un permiso y una clave foránea que 05 no deja", async () => {
    await db.exec("begin");
    try {
      // configuracion no usa a tesoreria; tesoreria no apunta a identidad.
      await db.exec(`
        grant execute on function tesoreria.medios() to coddvisor_puertas_configuracion;
        create table identidad.prueba_de_frontera (id int primary key);
        create table tesoreria.prueba_de_frontera (otra int references identidad.prueba_de_frontera (id));
      `);
      const faltas = await faltasDeFrontera(db, usa);
      expect(faltas).toEqual([
        "tesoreria.medios(): la ejecuta coddvisor_puertas_configuracion, de configuracion, y 05-modulos.md no dice que configuracion use a tesoreria",
        "tesoreria.prueba_de_frontera → identidad.prueba_de_frontera: una clave foránea de tesoreria a identidad; entre módulos solo se apunta al núcleo (05, regla 2)",
      ]);
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-CON-01: un esquema sin fila en 05 se frena", async () => {
    await db.exec("begin");
    try {
      await db.exec("create schema prueba_sin_fila");
      expect(await faltasDeFrontera(db, usa)).toContain(
        "prueba_sin_fila: es un esquema sin fila en la tabla de 05-modulos.md",
      );
    } finally {
      await db.exec("rollback");
    }
  });
});
