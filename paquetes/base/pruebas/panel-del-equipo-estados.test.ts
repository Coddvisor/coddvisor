// RF-TAL-04 y RF-TAL-25: estados que no deben existir en las puertas del panel
// del equipo. Salieron de la revisión adversaria de R13, solicitud 3 (plan:
// arquitectura/talento/rondas/r13-el-panel-del-equipo). Corre con PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoSuperusuario } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  enNegocio,
  equipo,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let revisa: Equipo;
let administra: Equipo;

interface NegocioDelPanel {
  id: string;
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
});
afterAll(async () => {
  await db.close();
});

async function todosLosNegocios(t: Equipo): Promise<NegocioDelPanel[]> {
  const todos: NegocioDelPanel[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 100; i++) {
    const p = await enEquipo(db, t, async () => {
      const r = await db.query<{ p: Pagina<NegocioDelPanel> }>(
        "select empleo.negocios_del_equipo($1, 100) as p",
        [cursor],
      );
      return r.rows[0]?.p as Pagina<NegocioDelPanel>;
    });
    todos.push(...p.filas);
    cursor = p.cursor;
    if (!cursor) break;
  }
  return todos;
}

describe("RF-TAL-04: la lista de negocios del panel", () => {
  it("RF-TAL-04: dos consultas del RUC a la misma hora con distinto resultado no dejan «desde» vacío", async () => {
    const g = await negocioNuevo(db);
    await avisoVisible(db, g, revisa);
    // Una hora posterior a la consulta de avisoVisible, y la misma para las dos.
    await comoSuperusuario(db);
    const hora = (await db.query<{ t: string }>("select clock_timestamp()::text as t")).rows[0]?.t;
    const anotar = (situacion: string) =>
      enNegocio(db, g, () =>
        db.query(
          "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', $2::timestamptz)",
          [situacion, hora],
        ),
      );
    await anotar("activo_y_habido");
    await anotar("no_habido");
    const este = (await todosLosNegocios(revisa)).find((n) => n.id === g.negocio);
    // La puerta sabe cómo figura (la última consulta manda)...
    assert.equal(este?.situacionDelRuc, "no_habido");
    // ...y desde cuándo, aunque las dos consultas empaten en consultado_en.
    assert.isNotNull(este?.desde, "situacionDelRuc dice no_habido y desde quedó vacío");
  });
});

describe("RF-TAL-25: quién ve el panel", () => {
  it("RF-TAL-25: quien tiene un rol que el catálogo ya cerró no figura entre quienes ven el panel", async () => {
    await comoSuperusuario(db);
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('ensayo_cerrado', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'talento');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('ensayo_cerrado', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
    const persona = await equipo(db, "ensayo_cerrado");
    // El catálogo cierra el rol (un dato con fecha): desde ahora no ve nada.
    await comoSuperusuario(db);
    await db.exec(
      "update control.rol_del_equipo set vigente_hasta = clock_timestamp() where codigo = 'ensayo_cerrado'",
    );
    assert.equal(
      await enEquipo(db, persona, () =>
        codigoDeError(
          db,
          "select empleo.cifras_de_talento('XA', current_date, current_date, 'dia')",
        ),
      ),
      "CV052",
      "la persona del rol cerrado todavía ve las cifras",
    );
    const personas = await enEquipo(db, administra, async () => {
      const r = await db.query<{ p: { cuentaId: string; rol: string }[] }>(
        "select empleo.quienes_ven_el_panel() as p",
      );
      return r.rows[0]?.p ?? [];
    });
    assert.notInclude(
      personas.map((p) => p.cuentaId),
      persona.cuenta,
      "quienes_ven_el_panel lista a alguien cuyo rol ya no rige y que no ve nada del panel",
    );
  });
});
