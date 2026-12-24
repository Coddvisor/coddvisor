// Lo que comparten las pruebas del servidor de empleo: las rutas del módulo
// solas (sin la app del servidor ni identidad) sobre una base con todas las
// migraciones. La persona, el negocio y el equipo los abre el portero de la
// base con su llave; la sesión del pedido la dicen tres cabeceras de prueba.
// Así el módulo se prueba por sí mismo, con sus propias fronteras.
import { createHash } from "node:crypto";
import {
  baseMigrada,
  comoRol,
  cuentaDePrueba,
  MIRAR_RAZONES_SOCIALES,
} from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { crearFrenoPorIp } from "../servidor/freno.ts";
import type {
  BaseDeEmpleo,
  LeerSesion,
  PorteroDeEmpleo,
  Transaccion,
} from "../servidor/puertas.ts";
import { rutasDeEmpleo } from "../servidor/rutas.ts";

export const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
/** El origen de la web de Talento en las pruebas: de ahí salen la imagen y la dirección de un enlace. */
export const ORIGEN_DE_LA_WEB = "https://talento.prueba";
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");

/** El mismo search_path que fija el servidor en cada transacción (BD-14). */
const CAMINO_DE_BUSQUEDA = "pg_catalog, pg_temp";

/** Una opción de pago válida para un aviso, tal como la manda la web. */
export const OPCION = {
  sueldo: "1300.00",
  unidad: "mes",
  horasPorSemana: 48,
  diasPorSemana: 6,
  personas: 1,
};

/** Una persona que existe en la base y la sesión con que llega al servidor. */
export interface Quien {
  readonly cuenta: string;
  readonly sesion: string;
  readonly negocio: string | null;
}

/** Un negocio con su local y su dueña, abierto por identidad.abrir_negocio. */
export interface Negocio {
  readonly negocio: string;
  readonly local: string;
  readonly dueno: Quien;
}

export interface ServidorDeEmpleo {
  readonly pg: PGlite;
  readonly app: ReturnType<typeof rutasDeEmpleo>;
  /** Pide una ruta como `quien` (sin `quien`, sin sesión). El origen no importa aquí. */
  pedir(
    ruta: string,
    quien?: Quien | null,
    init?: { metodo?: string; cuerpo?: unknown; cabeceras?: Record<string, string> },
  ): Promise<Response>;
  negocioNuevo(): Promise<Negocio>;
  /** Una persona del equipo de Coddvisor, con su rol (revisor de fábrica) y su segundo paso dado en su sesión. */
  equipo(rol?: "solo_cifras" | "revisor" | "administrador"): Promise<Quien>;
  /** Un aviso del negocio publicado y aprobado por el equipo: visible. */
  avisoVisible(n: Negocio, aprobo: Quien): Promise<string>;
  /** Una persona con cuenta que no es de ningún negocio ni del equipo. */
  persona(): Promise<Quien>;
  /** Un local más del negocio, sumado directo: aquí no se prueba cómo se suma. */
  localNuevo(n: Negocio): Promise<string>;
  /**
   * Una persona del negocio con un rol de fábrica (`encargado`, `vendedor`...)
   * en un local, o en todo el negocio si no se dice local. Su membresía nace
   * activa, como la deja aceptar una invitación; aquí no se prueba cómo se invita.
   */
  integrante(n: Negocio, rol: string, local?: string | null): Promise<Quien>;
}

export async function servidorDeEmpleo({
  segundosEnElBorde,
}: {
  segundosEnElBorde?: number;
} = {}): Promise<ServidorDeEmpleo> {
  const pg = await baseMigrada();
  await pg.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
  await pg.exec(`
    insert into nucleo.moneda (codigo, simbolo, decimales) values ('XAA', 'A', 2) on conflict do nothing;
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values
      ('XA', 'laboral.sueldo_minimo.mensual', '2000-01-01', 'importe', '1000', 'XAA', 'norma de prueba'),
      ('XA', 'laboral.sueldo_minimo.por_unidad.mes', '2000-01-01', 'fraccion', '1/1', null, 'norma de prueba');
  `);

  // Como el servidor: una transacción con el rol de la aplicación.
  const base: BaseDeEmpleo = {
    enTransaccion: <T>(fn: (tx: Transaccion) => Promise<T>) =>
      pg.transaction(async (tx) => {
        await tx.exec("set local role coddvisor_app");
        await tx.exec(`set local search_path = ${CAMINO_DE_BUSQUEDA}`);
        return fn({
          async consultar<F>(sql: string, params: readonly unknown[] = []) {
            return (await tx.query<F>(sql, [...params])).rows;
          },
        });
      }),
  };
  const abre = async (tx: Transaccion, sql: string, params: unknown[]) =>
    (await tx.consultar<{ ok: boolean }>(sql, params))[0]?.ok === true;
  const portero: PorteroDeEmpleo = {
    abrirPersona: (tx, cuenta) =>
      abre(tx, "select portero.abrir_persona($1, $2) as ok", [LLAVE, cuenta]),
    abrirNegocio: (tx, cuenta, negocio) =>
      abre(tx, "select portero.abrir_negocio($1, $2, $3) as ok", [LLAVE, cuenta, negocio]),
    abrirEquipo: (tx, cuenta, sesion) =>
      abre(tx, "select portero.abrir_equipo($1, $2, $3) as ok", [LLAVE, cuenta, sesion]),
  };
  const sesion: LeerSesion = async (headers) => {
    const cuenta = headers.get("x-prueba-cuenta");
    if (!cuenta) return null;
    return {
      cuenta,
      sesion: headers.get("x-prueba-sesion") ?? "",
      negocioActivo: headers.get("x-prueba-negocio") || null,
    };
  };

  // Las dependencias de las rutas se arman aquí y solo aquí: si DependenciasDeEmpleo
  // suma un campo obligatorio (#552 suma origenDeLaWeb), se agrega en este lugar.
  const app = rutasDeEmpleo({
    base,
    portero,
    sesion,
    origenDeLaWeb: ORIGEN_DE_LA_WEB,
    consultas: {},
    ...(segundosEnElBorde === undefined ? {} : { segundosEnElBorde }),
    frenoDeReportes: crearFrenoPorIp(1000),
    cabeceraDeLaIp: "x-prueba-ip",
  });

  async function pedir(
    ruta: string,
    quien: Quien | null = null,
    {
      metodo = "GET",
      cuerpo,
      cabeceras = {},
    }: { metodo?: string; cuerpo?: unknown; cabeceras?: Record<string, string> } = {},
  ): Promise<Response> {
    const headers = new Headers(cabeceras);
    if (quien) {
      headers.set("x-prueba-cuenta", quien.cuenta);
      headers.set("x-prueba-sesion", quien.sesion);
      if (quien.negocio) headers.set("x-prueba-negocio", quien.negocio);
    }
    if (cuerpo !== undefined) headers.set("content-type", "application/json");
    return app.request(`https://talento.coddvisor.test${ruta}`, {
      method: metodo,
      headers,
      ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    });
  }

  async function persona(): Promise<Quien> {
    return { cuenta: await cuentaDePrueba(pg), sesion: crypto.randomUUID(), negocio: null };
  }

  async function negocioNuevo(): Promise<Negocio> {
    const cuenta = await cuentaDePrueba(pg);
    await pg.exec("begin");
    await comoRol(pg, "coddvisor_app");
    await pg.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
    const negocio = (
      await pg.query<{ n: string }>(
        "select identidad.abrir_negocio($1, 'N', 'ruc-' || gen_random_uuid(), 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
        [crypto.randomUUID()],
      )
    ).rows[0]?.n as string;
    await pg.exec("commit");
    const local = (
      await pg.query<{ id: string }>("select id from nucleo.establecimiento where tenant_id = $1", [
        negocio,
      ])
    ).rows[0]?.id as string;
    return { negocio, local, dueno: { cuenta, sesion: crypto.randomUUID(), negocio } };
  }

  async function localNuevo(n: Negocio): Promise<string> {
    return (
      await pg.query<{ id: string }>(
        `insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
         select e.tenant_id, nucleo.uuid_nuevo(), e.empresa_id, 'Otro local', 'D', 'Distrito', 'XA-01', 'UTC'
         from nucleo.establecimiento e where e.tenant_id = $1 order by e.creado_en, e.id limit 1
         returning id`,
        [n.negocio],
      )
    ).rows[0]?.id as string;
  }

  async function integrante(n: Negocio, rol: string, local: string | null = null): Promise<Quien> {
    const cuenta = await cuentaDePrueba(pg);
    const membresia = crypto.randomUUID();
    await pg.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
      [n.negocio, membresia, cuenta],
    );
    await pg.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id) values ($1, nucleo.uuid_nuevo(), $2, $3, $4)",
      [n.negocio, membresia, rol, local],
    );
    return { cuenta, sesion: crypto.randomUUID(), negocio: n.negocio };
  }

  async function equipo(rol: string = "revisor"): Promise<Quien> {
    const cuenta = await cuentaDePrueba(pg);
    const sesion = crypto.randomUUID();
    await pg.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, $2, now() - interval '1 hour', 'talento', 'piso')",
      [cuenta, rol],
    );
    await pg.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
      [sesion, cuenta, resumen(sesion)],
    );
    await pg.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
    return { cuenta, sesion, negocio: null };
  }

  /** Corre fn como la aplicación con el negocio abierto, y confirma. */
  async function enNegocio<T>(n: Negocio, fn: () => Promise<T>): Promise<T> {
    await pg.exec("begin");
    try {
      await comoRol(pg, "coddvisor_app");
      const r = await pg.query<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
        LLAVE,
        n.dueno.cuenta,
        n.negocio,
      ]);
      if (r.rows[0]?.ok !== true) throw new Error("el portero no abrió el negocio");
      const v = await fn();
      await pg.exec("commit");
      return v;
    } catch (e) {
      await pg.exec("rollback");
      throw e;
    }
  }

  async function avisoVisible(n: Negocio, aprobo: Quien): Promise<string> {
    const id = crypto.randomUUID();
    const situacion = await enNegocio(n, async () => {
      await pg.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
      );
      await pg.query(
        "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
        [crypto.randomUUID(), id, n.local, JSON.stringify([OPCION])],
      );
      return (
        await pg.query<{ s: string }>(
          "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s",
          [crypto.randomUUID(), id],
        )
      ).rows[0]?.s;
    });
    if (situacion === "en_revision") {
      const revision = (
        await pg.query<{ id: string }>(
          "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
          [id],
        )
      ).rows[0]?.id;
      await pg.exec(MIRAR_RAZONES_SOCIALES);
      await pg.exec("begin");
      await comoRol(pg, "coddvisor_app");
      await pg.query("select portero.abrir_equipo($1, $2, $3)", [
        LLAVE,
        aprobo.cuenta,
        aprobo.sesion,
      ]);
      await pg.query("select empleo.resolver_revision($1, true, null)", [revision]);
      await pg.exec("commit");
    }
    return id;
  }

  return { pg, app, pedir, negocioNuevo, equipo, avisoVisible, persona, localNuevo, integrante };
}
