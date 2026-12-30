// La base del ERP nace sin Talento (plan del paso 7, D1 y D13). Recibe lo ya
// despachado, igual que la pública, y el primer archivo de
// migraciones-gestion/ le retira Talento: el esquema empleo, las 13 tablas de
// control de Talento, sus filas del registro de tablas y el rol de sus
// puertas. El retiro se niega si encuentra una cuenta, la llave del portero o
// un dato de Talento: solo corre en una base recién nacida.
//
// Se mira de dos formas. Las dos bases enteras: a la del ERP le falta solo
// Talento, y de más tiene solo lo que destinos.ts dice que es del ERP. Y el
// retiro solo, justo antes y justo después de correrlo: ahí no cabe nada de más,
// y no cambia con lo que cada base sume después.
import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones } from "../aplicar.ts";
import { carpetaDe, carpetaDeCadaMigracion, migracionesDe } from "../bases.ts";
import { DERIVA_PERMITIDA } from "../deriva.ts";
import {
  DESTINOS,
  duenoDe,
  duenoDeFuncion,
  ESPERAN_AL_PASO_11,
  leerCatalogo,
  ROLES,
  revisarDuenos,
} from "../destinos.ts";
import {
  baseMigrada,
  baseVacia,
  comoSuperusuario,
  crearMigrador,
  cuentaDePrueba,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import { RETIRO } from "./retiro.ts";

/** Las tablas de control de Talento, de la lista de destinos: las 13 que quitó el retiro y las que nacieron después. */
const CONTROL_DE_TALENTO = Object.entries(DESTINOS.control?.tablas ?? {})
  .filter(([, d]) => d === "talento-comunidad")
  .map(([t]) => `control.${t}`);

/** Lo que retiró 20270102090000_el_erp_nace_sin_talento.sql: está sellado, así que este número no cambia. */
const RETIRADAS = 42;
/** Las tablas de Talento que nacieron después del retiro: nunca llegaron al ERP. Una nueva se suma aquí. */
const NACIDAS_DESPUES = [
  // R21 (RF-TAL-16).
  "control.acceso_retirado",
  "control.mensaje_a_coddvisor",
  // R34 (RF-TAL-17).
  "control.version_del_caso",
  "empleo.asunto_de_mensaje",
  // R45 (RF-TAL-53 y RF-TAL-30).
  "empleo.opcion_de_perfil",
  "empleo.requisito",
  "empleo.requisito_de_oficio",
  // R21 (RF-TAL-34).
  "empleo.terminos_aceptados",
  "empleo.terminos_aceptados_por_negocio",
  "empleo.terminos_version",
  // R56 (RF-TAL-63).
  "empleo.novedades_vistas",
  // R46 (RF-TAL-54).
  "control.cambio_de_ficha",
  "empleo.ficha_del_negocio",
  "empleo.giro_del_negocio",
  "empleo.motivo_de_la_ficha",
  "empleo.tamano_del_negocio",
  // R60 (RF-TAL-32).
  "empleo.distrito_anterior_del_aviso",
];

/**
 * De Talento, y las llenan también las cuentas: la membresía, sus roles y el
 * equipo anotan aquí lo que deja de dar acceso, con disparadores que solo
 * existen en la base pública (decisiones 22 y 25 de R21).
 */
const LAS_LLENAN_LAS_CUENTAS = ["control.acceso_retirado"];

interface Inventario {
  esquemas: Set<string>;
  relaciones: Set<string>;
  funciones: Map<string, string>;
  roles: Set<string>;
  /** Los que entran con clave, se saltan las políticas o mandan más que la aplicación. */
  rolesConPoder: Set<string>;
  registro: Set<string>;
  filas: Map<string, number>;
  /** Las tablas que guardan lo de alguien: todas, menos las de clase catalogo y comun. */
  deAlguien: Set<string>;
}

async function inventario(db: PGlite): Promise<Inventario> {
  const lista = async (sql: string) => (await db.query<{ n: string }>(sql)).rows.map((f) => f.n);
  const registro = await lista("select esquema || '.' || tabla as n from nucleo.tabla_registrada");
  const filas = new Map<string, number>();
  for (const t of registro) {
    const existe = (await db.query<{ t: string | null }>("select to_regclass($1)::text as t", [t]))
      .rows[0]?.t;
    if (existe)
      filas.set(
        t,
        (await db.query<{ n: number }>(`select count(*)::int as n from ${t}`)).rows[0]?.n ?? 0,
      );
  }
  return {
    esquemas: new Set(
      await lista(
        "select nspname as n from pg_namespace where nspname not like 'pg\\_toast%' and nspname not like 'pg\\_temp%'",
      ),
    ),
    relaciones: new Set(
      await lista(
        `select n.nspname || '.' || c.relname || ':' || c.relkind::text as n from pg_class c
           join pg_namespace n on n.oid = c.relnamespace
          where n.nspname not like 'pg\\_%' and n.nspname <> 'information_schema'`,
      ),
    ),
    funciones: new Map(
      (
        await db.query<{ n: string; d: string }>(
          `select n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as n,
                  md5(pg_get_functiondef(p.oid)) as d
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname not in ('pg_catalog', 'information_schema') and p.prokind in ('f', 'p')`,
        )
      ).rows.map((f) => [f.n, f.d]),
    ),
    roles: new Set(await lista("select rolname as n from pg_roles")),
    rolesConPoder: new Set(
      await lista(
        `select rolname as n from pg_roles
          where rolcanlogin or rolbypassrls or rolsuper or rolcreaterole or rolcreatedb or rolreplication`,
      ),
    ),
    registro: new Set(registro),
    filas,
    deAlguien: new Set(
      await lista(
        "select esquema || '.' || tabla as n from nucleo.tabla_registrada where clase not in ('catalogo', 'comun')",
      ),
    ),
  };
}

const menos = <T>(a: Iterable<T>, b: { has(x: T): boolean }) =>
  [...a].filter((x) => !b.has(x)).sort();

/**
 * Si un nombre del inventario está en la lista cerrada de la deriva (D7): lo
 * que esa lista deja solo en la base pública no es del retiro. Hoy, el
 * catálogo de distritos y su función, de una migración unida antes del paso 7.
 */
const deLaListaCerrada = (nombre: string) => nombre.replace(/[(:].*$/, "") in DERIVA_PERMITIDA;

/**
 * Las filas de fábrica que una migración de Talento suma a una tabla de las
 * cuentas (regla 6 de 02): el tope de negocios por cuenta (R29), los días de la
 * sesión de la app (R16, RF-TAL-28), los diez números del código al correo (R47),
 * los siete plazos de la app de códigos (RF-NEG-15) y los cuatro valores de la
 * lista del equipo (R44, RF-TAL-52).
 */
const FILAS_SOLO_EN_LA_PUBLICA: Readonly<Record<string, number>> = {
  "identidad.regla": 23,
  // «mensajes», de quien revisa y de quien administra en Talento (R50, RF-TAL-47).
  "control.parte_del_rol_del_equipo": 2,
};

/** De qué tabla es una relación (esquema.nombre:clase): una tabla, de sí misma; un índice o una secuencia, de la suya. Lo dice una base donde existe. */
async function tablaDe(db: PGlite, relacion: string): Promise<string | undefined> {
  const nombre = relacion.slice(0, relacion.lastIndexOf(":"));
  if (relacion.endsWith(":r")) return nombre;
  const punto = nombre.indexOf(".");
  const { rows } = await db.query<{ t: string | null }>(
    `with esta as (select pg_catalog.format('%I.%I', $1::text, $2::text)::regclass as oid)
     select coalesce(
       (select i.indrelid::regclass::text from pg_index i where i.indexrelid = esta.oid),
       (select d.refobjid::regclass::text from pg_depend d
         where d.classid = 'pg_class'::regclass and d.objid = esta.oid
           and d.refclassid = 'pg_class'::regclass and d.deptype in ('a', 'i') limit 1)
     ) as t from esta`,
    [nombre.slice(0, punto), nombre.slice(punto + 1)],
  );
  return rows[0]?.t ?? undefined;
}

/**
 * Lo que la base del ERP tiene de más que la pública y no es suyo: tiene que
 * salir vacío. Es suyo solo lo que destinos.ts dice que es del ERP. Lo que ya
 * está en las dos bases tampoco puede crecer solo en el ERP: un índice nuevo en
 * una de las 9 tablas que esperan al paso 11, u otra firma de una función que
 * ya existe, salen aquí.
 *
 * Tres cosas del ERP también salen, a propósito: la migración que traiga la
 * primera la nombra aquí, en su misma solicitud. Un rol que entra con clave o
 * se salta las políticas; una tabla de alguien (no de catálogo) que nace con
 * filas, porque la base nace sin negocios ni cuentas; y una vista, un tipo
 * compuesto o una secuencia suelta, que no son de ninguna tabla.
 */
async function deMas(erp: PGlite, antes: Inventario, despues: Inventario, duenosDeRoles = ROLES) {
  const dueno = (n: string, de: typeof duenoDe) => {
    const i = n.indexOf(".");
    return de(n.slice(0, i), n.slice(i + 1));
  };
  const tablaDelErp = (t: string | undefined) =>
    t !== undefined && dueno(t, duenoDe) === "gestion" && !ESPERAN_AL_PASO_11.includes(t);
  const sinFirma = (f: string) => f.slice(0, f.indexOf("("));
  const yaEstaban = new Set([...antes.funciones.keys()].map(sinFirma));
  const relaciones: string[] = [];
  for (const r of menos(despues.relaciones, antes.relaciones)) {
    if (!tablaDelErp(await tablaDe(erp, r))) relaciones.push(r);
  }
  return {
    esquemas: menos(despues.esquemas, antes.esquemas).filter(
      (e) => DESTINOS[e]?.dueno !== "gestion",
    ),
    relaciones,
    funciones: menos(despues.funciones.keys(), antes.funciones).filter(
      (f) => dueno(sinFirma(f), duenoDeFuncion) !== "gestion" || yaEstaban.has(sinFirma(f)),
    ),
    roles: menos(despues.roles, antes.roles).filter(
      (r) => duenosDeRoles[r] !== "gestion" || despues.rolesConPoder.has(r),
    ),
    registro: menos(despues.registro, antes.registro).filter((t) => !tablaDelErp(t)),
    conFilas: menos(despues.registro, antes.registro).filter(
      (t) => despues.deAlguien.has(t) && (despues.filas.get(t) ?? 0) > 0,
    ),
  };
}

/** Las funciones que están en las dos y no dicen lo mismo. */
const cambiadas = (antes: Inventario, despues: Inventario) =>
  [...despues.funciones]
    .filter(([f, d]) => antes.funciones.has(f) && antes.funciones.get(f) !== d)
    .map(([f]) => f);

describe("BD-15, BD-16: la base del ERP nace sin Talento (D1)", () => {
  let publica: PGlite;
  let erp: PGlite;
  let antes: Inventario;
  let despues: Inventario;
  let sobra: Awaited<ReturnType<typeof deMas>>;
  beforeAll(async () => {
    publica = await baseMigrada("talento-comunidad");
    erp = await baseMigrada("gestion");
    antes = await inventario(publica);
    despues = await inventario(erp);
    sobra = await deMas(erp, antes, despues);
  });
  afterAll(async () => {
    await publica?.close();
    await erp?.close();
  });

  it("el retiro es el primer archivo de migraciones-gestion/ y lo declara con -- contraer:", async () => {
    const donde = await carpetaDeCadaMigracion();
    const delErp = (await migracionesDe("gestion")).filter(
      (m) => donde.get(m.nombre) === "migraciones-gestion",
    );
    assert.strictEqual(delErp[0]?.nombre, RETIRO);
    const sql = await readFile(`${carpetaDe("migraciones-gestion")}${RETIRO}`, "utf8");
    assert.match(sql, /^-- contraer: la base del ERP nace sin Talento/m);
  });

  it("las tablas de control de Talento de la lista son las que solo usa Talento en la base pública", async () => {
    // Solo las usa Talento: su único permiso, por tabla o por columna, es del
    // rol de sus puertas, o un disparador suyo llama a una función de empleo.
    // visita_por_hora tiene permisos solo por columna: se escapó de la primera
    // cuenta, y esta prueba no deja que pase otra vez.
    const filas = await publica.query<{ t: string }>(
      `
      with permisos as (
        select c.oid, x.grantee from pg_class c cross join lateral aclexplode(c.relacl) x
         where x.grantee <> c.relowner
        union
        select c.oid, x.grantee from pg_class c join pg_attribute a on a.attrelid = c.oid
         cross join lateral aclexplode(a.attacl) x where x.grantee <> c.relowner
      )
      select 'control.' || c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'control' and c.relkind = 'r'
         and ((select array_agg(distinct pg_get_userbyid(p.grantee)::text) from permisos p where p.oid = c.oid)
                = case when 'control.' || c.relname = any ($1)
                       then array['coddvisor_puertas_empleo', 'coddvisor_puertas_identidad']
                       else array['coddvisor_puertas_empleo'] end
              or exists (select 1 from pg_trigger g join pg_proc f on f.oid = g.tgfoid
                           join pg_namespace fn on fn.oid = f.pronamespace
                          where g.tgrelid = c.oid and fn.nspname = 'empleo'))
       order by 1`,
      [LAS_LLENAN_LAS_CUENTAS],
    );
    assert.deepStrictEqual(
      filas.rows.map((f) => f.t),
      [...CONTROL_DE_TALENTO].sort(),
    );
  });

  it("la base del ERP no tiene ningún esquema, tabla, función ni rol de Talento o la comunidad", async () => {
    const catalogo = await leerCatalogo(async (sql) => (await erp.query(sql)).rows as never[]);
    assert.deepStrictEqual(revisarDuenos(catalogo, "gestion"), []);
  });

  it("el retiro quita solo lo de su inventario: el esquema empleo y todo lo suyo", async () => {
    assert.deepStrictEqual(menos(antes.esquemas, despues.esquemas), ["empleo"]);
    assert.deepStrictEqual(sobra.esquemas, []);
    const fuera = menos(antes.relaciones, despues.relaciones);
    const tablasDeControl = new Set(CONTROL_DE_TALENTO);
    // Lo de control que cae son las tablas de Talento y lo que vive con ellas (sus índices).
    // Una de las cuentas que nació en la pública (regla 6 de 02) no es del retiro.
    const deControl: string[] = [];
    for (const r of fuera.filter((x) => x.startsWith("control."))) {
      if (!deLaListaCerrada((await tablaDe(publica, r)) ?? "")) deControl.push(r);
    }
    assert.deepStrictEqual(
      deControl.filter((r) => r.endsWith(":r")).map((r) => r.slice(0, -2)),
      [...tablasDeControl].sort(),
    );
    // De qué tabla es cada índice o secuencia que cayó: lo dice la base pública.
    for (const r of deControl.filter((x) => !x.endsWith(":r"))) {
      const de = await tablaDe(publica, r);
      assert.isTrue(
        tablasDeControl.has(de ?? ""),
        `${r} cayó y es de ${de}, que no es una tabla de control de Talento`,
      );
    }
    // Fuera de control y empleo, solo falta en el ERP lo de la lista cerrada de
    // la deriva, con sus índices.
    for (const r of fuera.filter((x) => !x.startsWith("control.") && !x.startsWith("empleo."))) {
      const de = await tablaDe(publica, r);
      assert.isTrue(
        deLaListaCerrada(r) || deLaListaCerrada(de ?? ""),
        `${r} falta en la base del ERP y no es del retiro ni de la lista cerrada de la deriva`,
      );
    }
    assert.isAbove(fuera.filter((r) => r.startsWith("empleo.")).length, 0);
    assert.deepStrictEqual(sobra.relaciones, []);
  });

  it("el retiro quita solo las funciones de empleo, y de afuera cambia nucleo.rol_de_puertas y la que Talento cambió para sí", () => {
    const fuera = menos(antes.funciones.keys(), despues.funciones);
    assert.deepStrictEqual(
      fuera.filter((f) => !f.startsWith("empleo.") && !deLaListaCerrada(f)),
      [],
    );
    // Las dos de los códigos equivocados cambiaron de firma en la pública (RF-NEG-15).
    assert.deepStrictEqual(sobra.funciones, [
      "identidad.codigo_equivocado()",
      "identidad.mi_codigo_equivocado()",
    ]);
    // Dos se van a sumar: identidad.encender_modulo, cuando el ERP escriba su
    // versión (D5: nace en migraciones-gestion/), e identidad.regla_prendida,
    // que nace con una versión en cada base («Entró y salió», D7).
    assert.sameMembers(
      cambiadas(antes, despues),
      [
        "nucleo.rol_de_puertas(p_esquema name)",
        // La espera de la app de códigos vive solo en la pública (RF-NEG-15); el paso 12 la lleva al ERP.
        "identidad.exigir_permiso(p_permiso text, p_local uuid, p_en_todo boolean, p_sesion uuid, p_da_acceso boolean)",
        "identidad.decidir_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_rol text)",
        "identidad.aceptar_invitacion(p_negocio uuid, p_token_resumen text)",
        "identidad.anotar_mi_segundo_paso(p_secreto_cifrado text)",
        "identidad.ver_invitacion(p_negocio uuid, p_token_resumen text)",
        "identidad.pedir_acceso(p_op_id uuid, p_cuenta uuid, p_destino text)",
        "identidad.responder_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_sesion uuid, p_secreto_cifrado text)",
        "identidad.dar_mi_segundo_paso(p_sesion uuid, p_paso bigint)",
        // El tope de negocios por cuenta es solo de Talento (R29, RF-TAL-02).
        "identidad.abrir_negocio(p_op_id uuid, p_nombre text, p_identificador_tributario text, p_pais_codigo text, p_local_nombre text, p_local_direccion text, p_distrito text, p_division_territorial text, p_zona_horaria text)",
        "identidad.agregar_local(p_op_id uuid, p_nombre text, p_direccion text, p_distrito text, p_division_territorial text, p_zona_horaria text)",
        // Olvidar cierra siempre las sesiones de la app, que son solo de Talento (R16, RF-TAL-28).
        "identidad.olvidar_cuenta(p_cuenta uuid)",
        // Quitarle el acceso a alguien tiene su núcleo en la pública, para repetirlo al restaurar (R21, RF-TAL-16).
        "identidad.cancelar_invitacion(p_op_id uuid, p_invitacion uuid)",
        "identidad.cambiar_situacion(p_op_id uuid, p_sesion uuid, p_membresia uuid, p_version integer, p_hacia text)",
        // Lo que se abre sin el código de la app es solo de Talento (R50, RF-TAL-06).
        "identidad.partes_de_la_entrada(p_cuenta uuid, p_sesion uuid, p_sistema text)",
        "identidad.mis_partes_sin_codigo()",
        // El nombre con que se muestra a alguien del equipo es solo de la pública (R44, RF-TAL-52).
        "identidad.vigentes_del_equipo()",
        "identidad.nombres_del_equipo(p_cuentas uuid[])",
      ],
      "una función dice algo distinto en cada base. Si un plan pide que el ERP tenga su versión, súmela a esta lista en la misma solicitud; si no, el cambio va en una migración común",
    );
  });

  it("al ERP le faltan solo dos roles: coddvisor_puertas_empleo, que quita el retiro, y coddvisor_olvidos, que nace solo en la base pública (R21)", () => {
    assert.deepStrictEqual(menos(antes.roles, despues.roles), [
      "coddvisor_olvidos",
      "coddvisor_puertas_empleo",
    ]);
    assert.deepStrictEqual(sobra.roles, []);
  });

  it("el retiro quita del registro de tablas las filas de lo que él mismo retira, y nada más (D13)", () => {
    const fuera = menos(antes.registro, despues.registro).filter((t) => !deLaListaCerrada(t));
    const esperadas = [...antes.registro]
      .filter((t) => t.startsWith("empleo.") || CONTROL_DE_TALENTO.includes(t))
      .sort();
    assert.deepStrictEqual(fuera, esperadas);
    assert.includeMembers(fuera, NACIDAS_DESPUES);
    assert.lengthOf(fuera, RETIRADAS + NACIDAS_DESPUES.length);
    assert.deepStrictEqual(sobra.registro, []);
  });

  it("lo que queda tiene las mismas filas en las dos bases: las de fábrica, y nada más", () => {
    // El registro de tablas es la única que cambia: pierde las 42 filas de lo
    // retirado, no tiene las de Talento que nacieron después y gana una por
    // cada tabla propia del ERP. Las de la lista cerrada
    // de la deriva nunca estuvieron en el ERP. Las tablas propias del ERP no
    // tienen con qué compararse: solo existen ahí, y las de alguien nacen vacías.
    assert.deepStrictEqual(sobra.conFilas, []);
    const REGISTRO = "nucleo.tabla_registrada";
    for (const [t, n] of despues.filas) {
      if (t === REGISTRO || !antes.registro.has(t)) continue;
      assert.strictEqual(
        n + (FILAS_SOLO_EN_LA_PUBLICA[t] ?? 0),
        antes.filas.get(t),
        ESPERAN_AL_PASO_11.includes(t)
          ? `${t}: es una de las 9 que esperan al paso 11. Si una migración del ERP siembra ahí filas suyas, esta prueba las nombra aquí, en esa misma solicitud`
          : `${t}: es de las dos bases. Sus filas van en una migración común, o el retiro quitó una que no era de Talento`,
      );
    }
    const soloEnLaPublica = [...antes.registro].filter(
      (t) => deLaListaCerrada(t) && !despues.registro.has(t),
    ).length;
    assert.strictEqual(
      despues.filas.get(REGISTRO),
      (antes.filas.get(REGISTRO) ?? 0) -
        RETIRADAS -
        NACIDAS_DESPUES.length -
        soloEnLaPublica +
        menos(despues.registro, antes.registro).length,
    );
  });

  it("nucleo.rol_de_puertas ya no conoce empleo, y da lo mismo para los demás esquemas", async () => {
    const rol = async (db: PGlite, e: string) =>
      (await db.query<{ r: string | null }>("select nucleo.rol_de_puertas($1) as r", [e])).rows[0]
        ?.r;
    assert.isNull(await rol(erp, "empleo"));
    for (const e of ["nucleo", "portero", "identidad", "configuracion", "tesoreria", "control"]) {
      assert.strictEqual(await rol(erp, e), await rol(publica, e), e);
    }
  });

  describe("lo que el ERP suma después, y lo que no puede sumar", () => {
    /**
     * Lo que sale de más si el ERP de hoy suma eso, corrido por quien migra y
     * deshecho al terminar. Se compara con el propio ERP: si algo ya sobra, lo
     * dicen las pruebas de arriba, y no estas.
     */
    const siSuma = (sql: string, roles?: typeof ROLES) =>
      enTransaccion(erp, async () => {
        await erp.exec(`set local role ${MIGRADOR};\n${sql}`);
        await comoSuperusuario(erp);
        return deMas(erp, despues, await inventario(erp), roles);
      });
    const NADA = {
      esquemas: [],
      relaciones: [],
      funciones: [],
      roles: [],
      registro: [],
      conFilas: [],
    };
    const tabla = (nombre: string) => `
      create table ${nombre} (
        tenant_id uuid not null, id uuid not null, orden bigint generated always as identity,
        creado_en timestamptz not null, creado_por uuid,
        actualizado_en timestamptz not null, actualizado_por uuid, version integer not null,
        primary key (tenant_id, id));
      select nucleo.preparar_tabla('${nombre}', 'negocio');`;

    it("una tabla propia del ERP, con sus índices, su secuencia, su función y su esquema, no sobra", async () => {
      const suma = await siSuma(`
        ${tabla("tesoreria.ensayo")}
        create index una_por_dia on tesoreria.ensayo (tenant_id, creado_en);
        create function tesoreria.sembrar_ensayo() returns void language sql as '';
        create index "Otro_Indice" on tesoreria.ensayo (creado_en);
        create schema if not exists ventas;`);
      assert.deepStrictEqual(suma, NADA);
    });

    it("una tabla, una función o un rol de otro dueño, o sin dueño, sí sobra", async () => {
      const suma = await siSuma(`
        ${tabla("identidad.ensayo")}
        create function nucleo.ensayo() returns void language sql as '';
        create schema sin_dueno;
        create role coddvisor_ensayo;`);
      assert.deepStrictEqual(suma, {
        esquemas: ["sin_dueno"],
        relaciones: [
          "identidad.ensayo:r",
          "identidad.ensayo_orden_seq:S",
          "identidad.ensayo_pkey:i",
        ],
        funciones: ["nucleo.ensayo()"],
        roles: ["coddvisor_ensayo"],
        registro: ["identidad.ensayo"],
        conFilas: [],
      });
    });

    it("un rol que destinos.ts dice que es del ERP no sobra, salvo que entre con clave o se salte las políticas", async () => {
      const suma = await siSuma(
        `create role coddvisor_puertas_ensayo nologin nobypassrls;
         create role coddvisor_ensayo_entra login;
         create role coddvisor_ensayo_salta nologin bypassrls;`,
        {
          ...ROLES,
          coddvisor_puertas_ensayo: "gestion",
          coddvisor_ensayo_entra: "gestion",
          coddvisor_ensayo_salta: "gestion",
        },
      );
      assert.deepStrictEqual(suma, {
        ...NADA,
        roles: ["coddvisor_ensayo_entra", "coddvisor_ensayo_salta"],
      });
    });

    it("una tabla propia del ERP que guarda lo de alguien nace vacía; un catálogo puede nacer con filas", async () => {
      const suma = await siSuma(`
        ${tabla("tesoreria.ensayo")}
        insert into tesoreria.ensayo (tenant_id, id, creado_en, actualizado_en, version)
        values (gen_random_uuid(), gen_random_uuid(), now(), now(), 1);
        create table tesoreria.de_fabrica (codigo text primary key);
        select nucleo.preparar_tabla('tesoreria.de_fabrica', 'catalogo');
        insert into tesoreria.de_fabrica (codigo) values ('efectivo');`);
      assert.deepStrictEqual(suma, { ...NADA, conFilas: ["tesoreria.ensayo"] });
    });

    it("lo que ya está en las dos bases no crece solo en el ERP: ni un índice en una de las 9, ni otra firma de una función", async () => {
      const suma = await siSuma(`
        create index ensayo on tesoreria.medio_de_cobro (tenant_id, nombre);
        create function configuracion.sembrar_modulos(p_ensayo text) returns void language sql as '';`);
      assert.deepStrictEqual(suma, {
        ...NADA,
        relaciones: ["tesoreria.ensayo:i"],
        funciones: ["configuracion.sembrar_modulos(p_ensayo text)"],
      });
    });
  });
});

describe("BD-15: la guardia del retiro (D1)", () => {
  let db: PGlite;
  let retiro: string;
  beforeAll(async () => {
    db = await baseVacia();
    await crearMigrador(db);
    const antesDelRetiro = (await migracionesDe("gestion")).filter((m) => m.nombre < RETIRO);
    await aplicarMigraciones((sql) => db.exec(sql), antesDelRetiro, MIGRADOR);
    retiro = await readFile(`${carpetaDe("migraciones-gestion")}${RETIRO}`, "utf8");
  }, 120_000);
  afterAll(async () => {
    await db?.close();
  });

  /**
   * Corre el retiro como lo corre el aplicador (varias sentencias, con el rol
   * de quien migra), después de poner algo en la base, y lo deshace todo.
   * Devuelve el código del error, o null si corrió entero.
   */
  async function retirarCon(poner: () => Promise<unknown>): Promise<string | null> {
    await db.exec("begin");
    try {
      await poner();
      await db.exec(`set local role ${MIGRADOR};\n${retiro}`);
      return null;
    } catch (e) {
      const codigo = (e as { code?: unknown }).code;
      if (typeof codigo !== "string") throw e;
      return codigo;
    } finally {
      await db.exec("rollback");
    }
  }

  it("en una base recién nacida, el retiro corre", async () => {
    assert.isNull(await retirarCon(async () => {}));
  });

  it("justo antes y justo después del retiro: quita Talento entero, cambia solo nucleo.rol_de_puertas y no suma nada (D1, D13)", async () => {
    await enTransaccion(db, async () => {
      const antes = await inventario(db);
      const deLoSuyo = (t: string) => t.startsWith("empleo.") || CONTROL_DE_TALENTO.includes(t);
      const suyas: string[] = [];
      for (const r of antes.relaciones)
        if (r.startsWith("empleo.") || deLoSuyo((await tablaDe(db, r)) ?? "")) suyas.push(r);
      await db.exec(`set local role ${MIGRADOR};\n${retiro}`);
      await comoSuperusuario(db);
      const despues = await inventario(db);

      assert.deepStrictEqual(menos(antes.esquemas, despues.esquemas), ["empleo"]);
      assert.deepStrictEqual(menos(antes.relaciones, despues.relaciones), suyas.sort());
      assert.deepStrictEqual(
        menos(antes.funciones.keys(), despues.funciones),
        [...antes.funciones.keys()].filter((f) => f.startsWith("empleo.")).sort(),
      );
      assert.deepStrictEqual(menos(antes.roles, despues.roles), ["coddvisor_puertas_empleo"]);
      const sinRegistro = menos(antes.registro, despues.registro);
      assert.deepStrictEqual(sinRegistro, [...antes.registro].filter(deLoSuyo).sort());
      assert.lengthOf(sinRegistro, 42);

      assert.deepStrictEqual(cambiadas(antes, despues), ["nucleo.rol_de_puertas(p_esquema name)"]);
      for (const que of ["esquemas", "relaciones", "roles", "registro"] as const)
        assert.deepStrictEqual(menos(despues[que], antes[que]), [], que);
      assert.deepStrictEqual(menos(despues.funciones.keys(), antes.funciones), []);

      // Lo que queda conserva sus filas; el registro pierde las de lo retirado.
      for (const [t, n] of despues.filas) {
        const habia = antes.filas.get(t) ?? 0;
        assert.strictEqual(n, t === "nucleo.tabla_registrada" ? habia - 42 : habia, t);
      }
    });
  });

  it("con una fila en empleo.aviso, se niega (CV191)", async () => {
    const codigo = await retirarCon(() =>
      db.exec(`
        set local session_replication_role = replica;
        insert into empleo.aviso (tenant_id, id, establecimiento_id, oficio_codigo, puesto, creado_en, actualizado_en, version)
        values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'cocina', 'Ayudante', now(), now(), 1);
        set local session_replication_role = origin;`),
    );
    assert.strictEqual(codigo, "CV191");
  });

  it("con una fila en control.cuenta, se niega (CV191)", async () => {
    assert.strictEqual(await retirarCon(() => cuentaDePrueba(db)), "CV191");
  });

  it("con una fila en control.llave_del_portero, se niega (CV191)", async () => {
    assert.strictEqual(
      await retirarCon(() => db.query("select portero.poner_llave($1)", ["a".repeat(64)])),
      "CV191",
    );
  });
});
