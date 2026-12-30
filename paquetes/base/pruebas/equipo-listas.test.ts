// R44, T12 (RF-TAL-52, RF-TAL-25): las tres listas del panel, por cursor: las
// personas, las invitaciones que esperan y el historial. Las recibe solo quien
// administra, y una invitación cerrada no dice a quién era.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  aceptar,
  administra,
  cancelar,
  correoNuevo,
  encender,
  enviarOtraVez,
  falla,
  invitar,
  pasoNuevo,
  personaCon,
  sinOfrecer,
  vencer,
} from "./equipo-apoyo.ts";
import { type Equipo, enEquipo, equipo, sembrarTalento } from "./talento.ts";

interface Pagina<T> {
  filas: T[];
  cursor: string | null;
}
interface Persona {
  lugarId: string;
  cuentaId: string;
  nombreId: string | null;
  nombre: string;
  correo: string;
  rol: string;
  tieneAcceso: boolean;
  desde: string;
  hasta: string | null;
  esDelPiso: boolean;
  esUnoMismo: boolean;
  ultimaVez: string | null;
}
interface Pendiente {
  id: string;
  nombre: string;
  correo: string;
  rol: string;
  invita: string;
  enviadaEn: string;
  venceEn: string;
  envio: number;
  correoSituacion: string;
}
interface Cambio {
  id: string;
  tipo: string;
  origen: string;
  cuando: string;
  quien: string | null;
  aQuien: string | null;
  rolAntes: string | null;
  rolDespues: string | null;
  nombreAntes: string | null;
  nombreDespues: string | null;
  invitacion: { id: string; rol: string; situacion: string } | null;
}
const LISTAS = {
  personas: "personas_del_equipo",
  pendientes: "invitaciones_al_equipo",
  historial: "historial_del_equipo",
} as const;

let db: PGlite;
let marta: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await encender(db);
  await db.exec(
    "update identidad.regla set valor = 1000 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
  );
  marta = await administra(db);
});
afterAll(async () => {
  await db.close();
});

const pagina = <T>(
  quien: Equipo,
  lista: keyof typeof LISTAS,
  cursor: string | null = null,
  limite: number | null = null,
) =>
  enEquipo(db, quien, async () => {
    const { rows } = await db.query<{ v: Pagina<T> }>(
      `select identidad.${LISTAS[lista]}($1, $2) as v`,
      [cursor, limite],
    );
    return rows[0]?.v as Pagina<T>;
  });
/** Todas las filas de una lista, de página en página. */
async function todas<T>(quien: Equipo, lista: keyof typeof LISTAS, limite: number): Promise<T[]> {
  const filas: T[] = [];
  let cursor: string | null = null;
  do {
    const p: Pagina<T> = await pagina<T>(quien, lista, cursor, limite);
    assert.isAtMost(p.filas.length, limite);
    filas.push(...p.filas);
    cursor = p.cursor;
  } while (cursor !== null);
  return filas;
}
const mover = async (sql: string, datos: unknown[]) =>
  enEquipo(db, marta, async () => (await db.query<{ v: string }>(sql, datos)).rows[0]?.v as string);
const dormir = () => new Promise((r) => setTimeout(r, 5));

describe("R44: quién recibe las listas", () => {
  it("RF-TAL-52, RF-TAL-25: solo quien administra; quien revisa o ve cifras, ninguna", async () => {
    for (const rol of ["revisor", "solo_cifras"]) {
      const t = await equipo(db, rol);
      for (const lista of Object.keys(LISTAS) as (keyof typeof LISTAS)[])
        assert.equal((await falla(pagina(t, lista))).codigo, "CV052", `${rol}, ${lista}`);
    }
  });

  it("RF-TAL-52: un cursor que no es de la lista se rechaza, después de mirar el rol", async () => {
    for (const lista of Object.keys(LISTAS) as (keyof typeof LISTAS)[]) {
      assert.equal((await falla(pagina(marta, lista, "nada"))).codigo, "22023", lista);
      assert.equal((await falla(pagina(await equipo(db), lista, "nada"))).codigo, "CV052", lista);
    }
    assert.equal(
      (await falla(pagina(marta, "historial", crypto.randomUUID()))).codigo,
      "22023",
      "uno que no está en el historial",
    );
  });
});

describe("R44: las personas", () => {
  it("RF-TAL-52: cada una una sola vez, con su lugar de hoy; primero quienes tienen acceso", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo, nombre: "Lucía" });
    const lucia = await personaCon(db, correo);
    const primero = await aceptar(db, lucia, i);
    await dormir();
    const segundo = await mover(
      "select identidad.cambiar_rol_del_equipo($1, $2, $3, 'administrador') as v",
      [crypto.randomUUID(), await pasoNuevo(db, marta.cuenta), primero],
    );
    const z = await invitar(db, marta, { correo: correoNuevo(), nombre: "Zoila" });
    const { rows } = await db.query<{ correo: string }>(
      "select correo from control.invitacion_al_equipo where id = $1",
      [z.id],
    );
    const zoila = await personaCon(db, rows[0]?.correo as string);
    const suyo = await aceptar(db, zoila, z);
    await dormir();
    await mover("select identidad.quitar_del_equipo($1, $2) as v", [crypto.randomUUID(), suyo]);

    const filas = await todas<Persona>(marta, "personas", 3);
    const { rows: total } = await db.query<{ n: number }>(
      "select count(distinct cuenta_id)::int as n from control.equipo_coddvisor where sistema = 'talento'",
    );
    assert.lengthOf(filas, total[0]?.n as number, "ni una de menos");
    assert.lengthOf(new Set(filas.map((f) => f.cuentaId)), filas.length, "ni dos veces la misma");
    const conAcceso = filas.map((f) => f.tieneAcceso);
    assert.deepStrictEqual(
      conAcceso,
      [...conAcceso].sort((a, b) => Number(b) - Number(a)),
    );
    const de = (e: Equipo) => filas.find((f) => f.cuentaId === e.cuenta);
    assert.deepInclude(de(lucia), {
      lugarId: segundo,
      nombre: "Lucía",
      correo,
      rol: "administrador",
      tieneAcceso: true,
      hasta: null,
      esDelPiso: false,
      esUnoMismo: false,
    });
    assert.isString(de(lucia)?.nombreId);
    assert.isString(de(lucia)?.ultimaVez, "entró antes de que le cambiaran el rol");
    assert.deepInclude(de(zoila), { lugarId: suyo, tieneAcceso: false, rol: "revisor" });
    assert.isString(de(zoila)?.hasta);
    assert.deepInclude(de(marta), { esDelPiso: true, esUnoMismo: true, nombreId: null });
  });

  it("RF-TAL-52: de 10 en 10 de fábrica, y nunca más de 100", async () => {
    for (let n = 0; n < 12; n++) await equipo(db);
    const p = await pagina<Persona>(marta, "personas");
    assert.lengthOf(p.filas, 10);
    assert.isString(p.cursor);
    await db.exec(
      "update identidad.regla set valor = 4 where clave = 'identidad.filas_de_las_listas_del_equipo'",
    );
    assert.lengthOf((await pagina<Persona>(marta, "personas")).filas, 4);
    assert.lengthOf((await pagina<Persona>(marta, "personas", null, 0)).filas, 1);
    const todas = await pagina<Persona>(marta, "personas", null, 5000);
    assert.isAtMost(todas.filas.length, 100);
    await db.exec(
      "update identidad.regla set valor = 10 where clave = 'identidad.filas_de_las_listas_del_equipo'",
    );
  });

  it("RF-TAL-16: quien se olvidó no sale", async () => {
    const t = await equipo(db);
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() where cuenta_id = $1",
      [t.cuenta],
    );
    await db.query("select identidad.olvidar_cuenta($1)", [t.cuenta]);
    const filas = await todas<Persona>(marta, "personas", 50);
    assert.notInclude(
      filas.map((f) => f.cuentaId),
      t.cuenta,
    );
  });
});

describe("R44: las invitaciones sin aceptar", () => {
  it("RF-TAL-52: las que esperan, con quién las mandó por última vez, cuándo vencen y si el correo salió", async () => {
    const ana = await administra(db);
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo, nombre: "Rosa", rol: "administrador" });
    const enviada = await enviarOtraVez(db, ana, i);
    await db.query(
      "update control.envio_de_correo set situacion = 'enviado', enviado_en = now() where invitacion_id = $1 and numero_de_envio = 2",
      [i.id],
    );
    const cerrada = await invitar(db, marta);
    await cancelar(db, marta, cerrada);
    const vencida = await invitar(db, marta);
    await vencer(db, vencida.id);
    const espera = await invitar(db, marta);
    const filas = await todas<Pendiente>(marta, "pendientes", 1);
    const ids = filas.map((f) => f.id);
    assert.include(ids, i.id);
    assert.include(ids, espera.id);
    assert.notInclude(ids, cerrada.id);
    assert.notInclude(ids, vencida.id, "vencida y sin vaciar todavía, tampoco");
    const rosa = filas.find((f) => f.id === i.id) as Pendiente;
    assert.deepInclude(rosa, {
      nombre: "Rosa",
      correo,
      rol: "administrador",
      invita: "Persona de Prueba",
      envio: 2,
      correoSituacion: "enviado",
    });
    assert.equal(Date.parse(rosa.venceEn), enviada.vence_en.getTime());
    assert.equal(filas.find((f) => f.id === espera.id)?.correoSituacion, "pendiente");
  });
});

describe("R44: el historial", () => {
  it("RF-TAL-52: lo más nuevo primero, con quién, a quién, qué y cuándo, y sigue por páginas sin repetir ni saltar", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo, nombre: "Eva" });
    const eva = await personaCon(db, correo);
    const primero = await aceptar(db, eva, i);
    await dormir();
    const { rows } = await db.query<{ id: string }>(
      "select id from control.nombre_del_equipo where cuenta_id = $1",
      [eva.cuenta],
    );
    await mover("select identidad.corregir_nombre_del_equipo($1, $2, $3, 'Eva Ríos') as v", [
      crypto.randomUUID(),
      primero,
      rows[0]?.id,
    ]);
    const segundo = await mover(
      "select identidad.cambiar_rol_del_equipo($1, $2, $3, 'administrador') as v",
      [crypto.randomUUID(), await pasoNuevo(db, marta.cuenta), primero],
    );
    await dormir();
    await mover("select identidad.quitar_del_equipo($1, $2) as v", [crypto.randomUUID(), segundo]);

    const filas = await todas<Cambio>(marta, "historial", 2);
    const { rows: total } = await db.query<{ n: number }>(
      "select count(*)::int as n from control.cambio_del_equipo where sistema = 'talento'",
    );
    assert.lengthOf(filas, total[0]?.n as number);
    assert.lengthOf(new Set(filas.map((f) => f.id)), filas.length);
    const cuando = filas.map((f) => Date.parse(f.cuando));
    assert.deepStrictEqual(
      cuando,
      [...cuando].sort((a, b) => b - a),
    );
    const suyas = filas.slice(0, 5);
    assert.deepStrictEqual(
      suyas.map((f) => [f.tipo, f.quien, f.aQuien, f.rolAntes, f.rolDespues]),
      [
        ["acceso_quitado", "Persona de Prueba", "Eva Ríos", "administrador", null],
        ["rol_cambiado", "Persona de Prueba", "Eva Ríos", "revisor", "administrador"],
        ["nombre_corregido", "Persona de Prueba", "Eva Ríos", null, null],
        ["invitacion_aceptada", "Eva Ríos", "Eva Ríos", null, "revisor"],
        ["invitacion_enviada", "Persona de Prueba", "Eva Ríos", null, null],
      ],
    );
    assert.deepInclude(suyas[2], { nombreAntes: "Eva", nombreDespues: "Eva Ríos" });
    assert.deepStrictEqual(suyas[4]?.invitacion, {
      id: i.id,
      rol: "revisor",
      situacion: "aceptada",
    });
  });

  it("RF-TAL-52, RNF-PRI-06: mientras espera dice a quién; cerrada sin aceptar dice que hubo una, no a quién", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo, nombre: "Nadie Más" });
    const primera = async () => (await pagina<Cambio>(marta, "historial", null, 2)).filas;
    assert.equal((await primera())[0]?.aQuien, "Nadie Más");
    await cancelar(db, marta, i);
    const [cancelada, enviada] = await primera();
    assert.deepInclude(cancelada, { tipo: "invitacion_cancelada", aQuien: null });
    assert.deepInclude(enviada, { tipo: "invitacion_enviada", aQuien: null });
    const todo = JSON.stringify([cancelada, enviada]);
    assert.notInclude(todo, correo);
    assert.notInclude(todo, "Nadie Más");
  });

  it("RF-TAL-52, RF-TAL-06: lo del flujo revisado dice de dónde vino, sin una persona", async () => {
    await db.query(
      "insert into control.cambio_del_equipo (id, sistema, origen, tipo, cuenta_id, rol_despues) values (nucleo.uuid_nuevo(), 'talento', 'flujo', 'acceso_dado', $1, 'administrador')",
      [marta.cuenta],
    );
    const p = await pagina<Cambio>(marta, "historial", null, 1);
    assert.deepInclude(p.filas[0], {
      tipo: "acceso_dado",
      origen: "flujo",
      quien: null,
      aQuien: "Persona de Prueba",
      invitacion: null,
    });
  });

  it("RF-TAL-52: de 20 en 20 de fábrica, y solo lo de este sistema", async () => {
    await db.query(
      `insert into control.cambio_del_equipo (id, sistema, origen, tipo, cuenta_id)
         select nucleo.uuid_nuevo(), s, 'flujo', 'acceso_dado', $1 from generate_series(1, 25), unnest(array['talento', 'sistema']) s`,
      [marta.cuenta],
    );
    const p = await pagina<Cambio>(marta, "historial");
    assert.lengthOf(p.filas, 20);
    const { rows } = await db.query<{ n: number }>(
      "select count(*)::int as n from control.cambio_del_equipo where sistema = 'talento'",
    );
    assert.lengthOf(await todas<Cambio>(marta, "historial", 100), rows[0]?.n as number);
  });
});

describe("RF-TAL-52: los roles que se dan al invitar", () => {
  const roles = async (quien: Equipo) =>
    enEquipo(
      db,
      quien,
      async () =>
        (
          await db.query<{ codigo: string; clave: string }>(
            "select * from identidad.roles_que_se_dan_al_invitar()",
          )
        ).rows,
    );
  it("RF-TAL-52, RF-TAL-25: son un dato, en su orden; el que deja de ofrecerse no sale, y quien revisa no los ve", async () => {
    const marta = await administra(db);
    assert.deepStrictEqual(await roles(marta), [
      { codigo: "solo_cifras", clave: "identidad.roles_del_equipo.solo_cifras" },
      { codigo: "revisor", clave: "identidad.roles_del_equipo.revisor" },
      { codigo: "administrador", clave: "identidad.roles_del_equipo.administrador" },
    ]);
    await sinOfrecer(db, "administrador", async () => {
      assert.deepStrictEqual(
        (await roles(marta)).map((r) => r.codigo),
        ["solo_cifras", "revisor"],
      );
    });
    assert.strictEqual((await falla(roles(await equipo(db, "revisor")))).codigo, "CV052");
  });
});
