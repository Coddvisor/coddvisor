// RF-TAL-25 y RF-TAL-04: lo que el panel del equipo lee de la base (R13,
// solicitud 3, T19). Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo,
// fila K y decisiones 3, 4 y 6.
//
// - empleo.negocios_del_equipo(cursor, limite): cada negocio con lo que se
//   sabe de su RUC (si figura activo y habido y desde cuándo) y lo que espera
//   una revisión arriba; se pagina por cursor y anota la puerta «negocios».
//   Pide la parte «cola».
// - empleo.quienes_ven_el_panel(): las personas del equipo de Talento, su rol
//   y su última vez. Pide la parte «quienes».
// - empleo.lo_anotado(cursor, limite): lo que leyó y decidió el equipo, de lo
//   más nuevo a lo más viejo, con quién mientras guarde el nombre. Pide «quienes».
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoSuperusuario } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  enNegocio,
  envejecerSesion,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let revisa: Equipo;
let administra: Equipo;
let cifras: Equipo;

interface NegocioDelPanel {
  id: string;
  nombre: string;
  situacionDelRuc: string | null;
  desde: string | null;
  esperaRevision: boolean;
}
interface Pagina<T> {
  filas: T[];
  cursor: string | null;
}

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  revisa = await equipo(db);
  administra = await equipo(db, "administrador");
  cifras = await equipo(db, "solo_cifras");
});
afterAll(async () => {
  await db.close();
});

const negocios = (t: Equipo, cursor: string | null, limite: number) =>
  enEquipo(db, t, async () => {
    const r = await db.query<{ p: Pagina<NegocioDelPanel> }>(
      "select empleo.negocios_del_equipo($1, $2) as p",
      [cursor, limite],
    );
    return r.rows[0]?.p as Pagina<NegocioDelPanel>;
  });

/** Todas las páginas de la lista de negocios, de a «limite». */
async function todosLosNegocios(t: Equipo, limite: number): Promise<NegocioDelPanel[]> {
  const todos: NegocioDelPanel[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 100; i++) {
    const p = await negocios(t, cursor, limite);
    assert.isAtMost(p.filas.length, limite);
    todos.push(...p.filas);
    cursor = p.cursor;
    if (!cursor) break;
  }
  return todos;
}

/** El código de error de una puerta, con la persona del equipo abierta. */
const errorDe = (t: Equipo, sql: string, params: unknown[] = []) =>
  enEquipo(db, t, () => codigoDeError(db, sql, params));

/** Un primer aviso que espera al equipo: publicado y sin aprobar. */
async function avisoQueEspera(g: Negocio): Promise<void> {
  const id = crypto.randomUUID();
  const opciones = JSON.stringify([
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ]);
  await enNegocio(db, g, async () => {
    await db.query(
      "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
    );
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
      [crypto.randomUUID(), id, g.local, opciones],
    );
    await db.query("select empleo.publicar_aviso($1, $2, 'borrador')", [crypto.randomUUID(), id]);
  });
}

describe("RF-TAL-04: la lista de negocios del panel", () => {
  it("RF-TAL-04: un negocio con su RUC activo y habido figura así, y desde cuándo", async () => {
    const g = await negocioNuevo(db, { nombre: "Panadería del Panel", ruc: "1", direccion: "D" });
    await avisoVisible(db, g, revisa);
    const este = (await todosLosNegocios(revisa, 50)).find((n) => n.id === g.negocio);
    assert.isDefined(este);
    assert.equal(este?.nombre, "Panadería del Panel");
    assert.equal(este?.situacionDelRuc, "activo_y_habido");
    assert.isNotNull(este?.desde);
  });

  it("RF-TAL-04: si el RUC deja de estar habido y vuelve, «desde» es la vuelta, no la primera vez", async () => {
    const g = await negocioNuevo(db);
    await avisoVisible(db, g, revisa);
    const anotar = (situacion: string, hace: string) =>
      enNegocio(db, g, () =>
        db.query(
          `select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', now() - $2::interval)`,
          [situacion, hace],
        ),
      );
    await anotar("activo_y_habido", "30 days");
    await anotar("no_habido", "20 days");
    await anotar("activo_y_habido", "10 days");
    const este = (await todosLosNegocios(revisa, 50)).find((n) => n.id === g.negocio);
    assert.equal(este?.situacionDelRuc, "activo_y_habido");
    await comoSuperusuario(db);
    const vuelta = (
      await db.query<{ d: string }>(
        `select min(consultado_en)::text as d from control.verificacion_negocio
          where negocio_id = $1 and situacion = 'activo_y_habido'
            and consultado_en > (select max(consultado_en) from control.verificacion_negocio
                                  where negocio_id = $1 and situacion <> 'activo_y_habido')`,
        [g.negocio],
      )
    ).rows[0]?.d;
    assert.equal(new Date(este?.desde ?? "").getTime(), new Date(vuelta ?? "").getTime());
  });

  it("RF-TAL-04: lo que espera una revisión sale arriba", async () => {
    const g = await negocioNuevo(db);
    await avisoQueEspera(g);
    const todos = await todosLosNegocios(revisa, 50);
    const i = todos.findIndex((n) => n.id === g.negocio);
    assert.isAtLeast(i, 0);
    assert.isTrue(todos[i]?.esperaRevision);
    assert.isTrue(
      todos.slice(0, i).every((n) => n.esperaRevision),
      "un negocio sin revisión pendiente salió antes que uno que espera",
    );
  });

  it("RF-TAL-25: la lista se pagina por cursor, sin repetir ni saltar un negocio", async () => {
    for (let i = 0; i < 3; i++) await avisoVisible(db, await negocioNuevo(db), revisa);
    const deAUno = await todosLosNegocios(revisa, 1);
    const deAMuchos = await todosLosNegocios(revisa, 500);
    assert.deepEqual(
      deAUno.map((n) => n.id),
      deAMuchos.map((n) => n.id),
    );
    assert.equal(new Set(deAUno.map((n) => n.id)).size, deAUno.length);
  });

  it("RF-TAL-25: leer la lista de negocios queda anotado con quién", async () => {
    await comoSuperusuario(db);
    const contar = async () =>
      (
        await db.query<{ n: number }>(
          "select count(*)::int as n from control.lectura_del_equipo where puerta = 'negocios' and cuenta_id = $1",
          [revisa.cuenta],
        )
      ).rows[0]?.n ?? 0;
    const antes = await contar();
    await negocios(revisa, null, 10);
    await comoSuperusuario(db);
    assert.equal(await contar(), antes + 1);
  });

  it("RF-TAL-25: quien solo ve las cifras no recibe la lista de negocios (CV052)", async () => {
    assert.equal(await errorDe(cifras, "select empleo.negocios_del_equipo(null, 10)"), "CV052");
  });
});

describe("RF-TAL-25: quién ve el panel y lo anotado", () => {
  it("RF-TAL-25: quien administra ve a cada persona del equipo de Talento, su rol y su última vez", async () => {
    const personas = await enEquipo(db, administra, async () => {
      const r = await db.query<{
        p: { cuentaId: string; rol: string; ultimaVez: string | null }[];
      }>("select empleo.quienes_ven_el_panel() as p");
      return r.rows[0]?.p ?? [];
    });
    const porCuenta = new Map(personas.map((p) => [p.cuentaId, p]));
    assert.equal(porCuenta.get(administra.cuenta)?.rol, "administrador");
    assert.equal(porCuenta.get(revisa.cuenta)?.rol, "revisor");
    assert.equal(porCuenta.get(cifras.cuenta)?.rol, "solo_cifras");
    assert.isNotNull(porCuenta.get(administra.cuenta)?.ultimaVez);
  });

  it("RF-TAL-25: la última vez es lo más reciente entre su último código y su última entrada", async () => {
    const soloGoogle = await equipo(db, "revisor", false);
    const conCodigo = await equipo(db, "revisor");
    // Entró a Talento como particular, y después le dieron su rol: eso no se cuenta.
    const antesDelRol = await equipo(db, "revisor", false);
    await comoSuperusuario(db);
    await db.query(
      "update control.equipo_coddvisor set vigente_desde = now() - interval '1 day' where cuenta_id = any ($1)",
      [[soloGoogle.cuenta, conCodigo.cuenta]],
    );
    await envejecerSesion(db, antesDelRol.sesion, 5);
    await envejecerSesion(db, soloGoogle.sesion, 5);
    await envejecerSesion(db, conCodigo.sesion, 5);
    await db.query("update control.sesion set estado = 'eliminado' where id = $1", [
      soloGoogle.sesion,
    ]);
    const horas = await enEquipo(db, administra, async () => {
      const r = await db.query<{ cuenta: string; horas: number | null }>(
        `select x ->> 'cuentaId' as cuenta,
                round(extract(epoch from now() - (x ->> 'ultimaVez')::timestamptz) / 3600)::int as horas
           from jsonb_array_elements(empleo.quienes_ven_el_panel()) x`,
      );
      return new Map(r.rows.map((f) => [f.cuenta, f.horas]));
    });
    assert.equal(horas.get(soloGoogle.cuenta), 5, "la hora en que entró, aunque ya salió");
    assert.equal(horas.get(conCodigo.cuenta), 0, "su código es más reciente");
    assert.isNull(horas.get(antesDelRol.cuenta), "todavía no entró como parte del equipo");
  });

  it("RF-TAL-25: una persona del equipo de otro sistema no figura entre quienes ven el panel de Talento", async () => {
    await comoSuperusuario(db);
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_ensayo_panel', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_ensayo_panel', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
    const otro = await equipo(db, "de_ensayo_panel", true, "sistema");
    const personas = await enEquipo(db, administra, async () => {
      const r = await db.query<{ p: { cuentaId: string }[] }>(
        "select empleo.quienes_ven_el_panel() as p",
      );
      return r.rows[0]?.p ?? [];
    });
    assert.notInclude(
      personas.map((p) => p.cuentaId),
      otro.cuenta,
    );
  });

  it("RF-TAL-25: lo anotado dice quién, cuándo y por qué puerta, de lo más nuevo a lo más viejo, por cursor", async () => {
    await negocios(revisa, null, 10);
    const pagina = (cursor: string | null) =>
      enEquipo(db, administra, async () => {
        const r = await db.query<{
          p: Pagina<{ id: string; cuentaId: string | null; puerta: string; cuando: string }>;
        }>("select empleo.lo_anotado($1, $2) as p", [cursor, 2]);
        return r.rows[0]?.p as Pagina<{
          id: string;
          cuentaId: string | null;
          puerta: string;
          cuando: string;
        }>;
      });
    const primera = await pagina(null);
    assert.isAtMost(primera.filas.length, 2);
    const ultima = primera.filas[0];
    assert.equal(ultima?.puerta, "negocios");
    assert.equal(ultima?.cuentaId, revisa.cuenta);
    assert.isNotNull(primera.cursor);
    const segunda = await pagina(primera.cursor);
    const ids = new Set(primera.filas.map((f) => f.id));
    assert.isTrue(segunda.filas.every((f) => !ids.has(f.id)));
    const cuando = [...primera.filas, ...segunda.filas].map((f) => new Date(f.cuando).getTime());
    assert.deepEqual(
      cuando,
      [...cuando].sort((a, b) => b - a),
    );
  });

  it("RF-TAL-25: quien revisa no ve quién ve el panel ni lo anotado (CV052)", async () => {
    assert.equal(await errorDe(revisa, "select empleo.quienes_ven_el_panel()"), "CV052");
    assert.equal(await errorDe(revisa, "select empleo.lo_anotado(null, 10)"), "CV052");
  });

  it("RF-TAL-25: mirar quién ve el panel y lo anotado no anota nada", async () => {
    await comoSuperusuario(db);
    const contar = async () =>
      (await db.query<{ n: number }>("select count(*)::int as n from control.lectura_del_equipo"))
        .rows[0]?.n ?? 0;
    const antes = await contar();
    await enEquipo(db, administra, async () => {
      await db.query("select empleo.quienes_ven_el_panel()");
      await db.query("select empleo.lo_anotado(null, 10)");
    });
    await comoSuperusuario(db);
    assert.equal(await contar(), antes);
  });
});

describe("RF-TAL-25: lo anotado pasados los 2 años", () => {
  /** Corre el trabajo que vacía lo vencido hasta que no queda nada. */
  async function vaciarLoVencido(): Promise<void> {
    let cursor: string | null = null;
    for (let i = 0; i < 20; i++) {
      await db.exec("begin");
      try {
        await db.exec("set local role coddvisor_trabajos");
        const v = (
          await db.query<{ r: Record<string, number | string | null> }>(
            "select empleo.trabajo_anonimizar_vencidos(500, $1) as r",
            [cursor],
          )
        ).rows[0]?.r as Record<string, number | string | null>;
        await db.exec("commit");
        cursor = (v.cursor as string | null) ?? null;
        const hecho = Object.entries(v)
          .filter(([k]) => k !== "cursor")
          .every(([, n]) => n === 0);
        if (hecho && !cursor) return;
      } catch (e) {
        await db.exec("rollback");
        throw e;
      }
    }
  }

  it("RF-TAL-25: pasados los años de la política, quien administra ve qué se leyó y cuándo, pero no quién", async () => {
    await negocios(revisa, null, 10);
    await comoSuperusuario(db);
    // Con la política en 0 años, todo lo anotado ya pasó su plazo.
    await db.query(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), null, 'talento.anios_con_nombre_en_lo_anotado', current_date, 0, 'prueba')",
    );
    await vaciarLoVencido();
    const filas = await enEquipo(db, administra, async () => {
      const r = await db.query<{
        p: Pagina<{
          cuentaId: string | null;
          nombre: string | null;
          puerta: string;
          cuando: string;
        }>;
      }>("select empleo.lo_anotado(null, 100) as p");
      return r.rows[0]?.p.filas ?? [];
    });
    assert.isNotEmpty(filas);
    for (const f of filas) {
      assert.isNull(f.cuentaId, "lo anotado sigue diciendo quién");
      assert.isNull(f.nombre, "lo anotado sigue diciendo el nombre");
      assert.isString(f.puerta);
      assert.isString(f.cuando);
    }
  });
});
