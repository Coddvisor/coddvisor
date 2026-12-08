// Prueba de salida de la ola 5 (07, «Cómo se prueba»): olvidar a una persona
// deja vacío lo suyo en todas las tablas del banco y en las operaciones
// guardadas. Después del recorrido completo (perfil, postular, leer,
// responder, entrevista, conversación, celular visto, silencio, reporte,
// bloqueo e invitación a un negocio), empleo.olvidar_persona deja sin su
// cuenta, su correo y sus datos cada columna de cada tabla, salvo las
// excepciones escritas abajo con su motivo. Las columnas salen del catálogo:
// una tabla nueva entra sola.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  conPlan,
  hastaLaEntrevista,
  invitar,
  marca,
  marcasDe,
  type Postulante,
  postulante,
  sha256,
} from "./salida.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  leer,
  negocioNuevo,
  postularComo,
  responder,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});

/**
 * Las columnas que siguen guardando la cuenta olvidada, cada una con su
 * motivo (02, clase persona; RF-TAL-16). Nada más puede guardarla.
 */
const GUARDAN_LA_CUENTA: Readonly<Record<string, string>> = {
  "control.cuenta.id":
    "la fila de la cuenta queda, vacía y eliminada, para que nada que la cite falle: su id no cambia y solo se vacía (02, clase persona)",
  "control.cuenta.actualizado_por":
    "el sello de la propia fila de la cuenta, que ella misma cambió; no dice nada de nadie más",
  "control.proveedor_cuenta.cuenta_id":
    "la fila de su proveedor queda con el identificador de Google cambiado por «olvidado:…», para que no vuelva a entrar con él",
  "control.sesion.cuenta_id": "sus sesiones quedan cerradas y sin el navegador",
  "control.cuenta.correo":
    "el correo no admite vacío y es único: queda «olvidado:<id>», con el id de la propia fila, que ya queda",
};

/** Quita lo que una columna de GUARDAN_LA_CUENTA guarda de la cuenta: eso tiene su motivo. */
const sinExcepciones = (hallados: string[], cuenta: string) =>
  hallados.filter((h) => {
    const [columna, valor] = h.split(": ");
    return !(valor === cuenta && (columna ?? "") in GUARDAN_LA_CUENTA);
  });

/**
 * Las columnas que siguen guardando un resumen de la cuenta, con su motivo.
 * El resumen no es la cuenta: no se vuelve atrás.
 */
const GUARDAN_SU_RESUMEN: Readonly<Record<string, string>> = {
  "control.olvido.resumen":
    "el resumen de la cuenta olvidada, para volver a olvidarla después de restaurar una copia (RF-TAL-16, RNF-SEG-04)",
};

interface Recorrido {
  p: Postulante;
  marcas: string[];
  sub: string;
}

/** Una persona que hizo todo lo que Talento deja hacer, con cada dato suyo marcado. */
async function recorridoCompleto(): Promise<Recorrido> {
  const p = await postulante(db);
  const sub = marca("sub");
  const agente = marca("Navegador");
  await db.query(
    "insert into control.proveedor_cuenta (id, cuenta_id, proveedor, id_en_proveedor) values (gen_random_uuid(), $1, 'google', $2)",
    [p.cuenta, sub],
  );
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, agente) values (gen_random_uuid(), $1, $2, now() + interval '1 hour', $3)",
    [p.cuenta, sha256(crypto.randomUUID()), agente],
  );

  // Un negocio la lee, la entrevista, conversan, ve su celular; ella silencia,
  // reporta el aviso y bloquea al negocio.
  const a = await negocioNuevo(db);
  const avisoA = await avisoVisible(db, a, t);
  const conA = await hastaLaEntrevista(db, a, avisoA, p);
  const mensajeDelNegocio = marca("Mensaje del negocio");
  await enNegocio(db, a, async () => {
    await db.query("select empleo.contacto_de_postulacion(gen_random_uuid(), $1)", [conA.id]);
    await db.query("select empleo.escribir_mensaje_del_negocio(gen_random_uuid(), $1, $2)", [
      conA.id,
      mensajeDelNegocio,
    ]);
    await db.query("select * from empleo.mensajes_del_negocio($1, null, 50)", [conA.id]);
  });
  await enPersona(db, p.cuenta, async () => {
    await db.query("select empleo.silenciar_conversacion(gen_random_uuid(), $1, true)", [conA.id]);
    await db.query(
      "select empleo.reportar_desde_postulacion(gen_random_uuid(), $1, 'no_es_un_trabajo')",
      [conA.id],
    );
    await db.query("select empleo.bloquear_negocio(gen_random_uuid(), $1)", [conA.id]);
  });

  // Otro negocio le responde Esta vez no.
  const c = await negocioNuevo(db);
  const avisoC = await avisoVisible(db, c, t);
  const conC = await postularComo(db, p.cuenta, avisoC);
  await enNegocio(db, c, async () => {
    await leer(db, [conC]);
    await responder(db, conC, "esta_vez_no", "otra_persona");
  });

  // Un tercero la invita a su equipo, y ella no acepta todavía.
  const d = await negocioNuevo(db);
  await conPlan(db, d);
  await invitar(db, d, p.correo);

  return {
    p,
    sub,
    marcas: [
      ...marcasDe(p, conA.mensaje, mensajeDelNegocio, agente, sub),
      // Una huella sin sal del correo o de lo que escribió lo confirmaría.
      sha256(p.correo),
      sha256(conA.mensaje),
      sha256(mensajeDelNegocio),
    ],
  };
}

const olvidar = (cuenta: string) =>
  enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));

/** Cada columna de cada tabla, con su tipo y si su comentario la marca personal o sensible. */
async function columnas() {
  return (
    await db.query<{ tabla: string; columna: string; tipo: string; marcada: boolean }>(
      `select format('%I.%I', n.nspname, c.relname) as tabla, a.attname as columna,
              pg_catalog.format_type(a.atttypid, null) as tipo,
              coalesce(pg_catalog.col_description(c.oid, a.attnum) ~ '^\\[(personal|sensible)\\]', false) as marcada
         from pg_catalog.pg_attribute a
         join pg_catalog.pg_class c on c.oid = a.attrelid
         join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind in ('r', 'p') and a.attnum > 0 and not a.attisdropped
          and n.nspname not in ('pg_catalog', 'information_schema')
        order by 1, 2`,
    )
  ).rows;
}

/** Dónde aparece cada valor, en las columnas dadas, leyéndolas como texto. */
async function dondeAparece(
  cols: { tabla: string; columna: string }[],
  valores: readonly string[],
): Promise<string[]> {
  const hallados: string[] = [];
  for (const { tabla, columna } of cols) {
    const q = await db.query<{ v: string }>(
      `select v from unnest($1::text[]) v
        where exists (select 1 from ${tabla} x where strpos(x."${columna}"::text, v) > 0)`,
      [valores],
    );
    for (const { v } of q.rows) hallados.push(`${tabla}.${columna}: ${v}`);
  }
  return hallados;
}

describe("RF-TAL-16: olvidar deja vacío lo suyo en todas las tablas (salida de la ola 5)", () => {
  let r: Recorrido;
  let todas: Awaited<ReturnType<typeof columnas>>;
  beforeAll(async () => {
    r = await recorridoCompleto();
    todas = await columnas();
    // Antes de olvidar, el recorrido sí dejó sus datos: la prueba sabe dónde buscarlos.
    const antes = await dondeAparece(
      todas.filter((c) => c.marcada),
      r.marcas,
    );
    assert.isAbove(antes.length, 10, "el recorrido no dejó datos de la persona");
    await olvidar(r.p.cuenta);
  }, 120_000);

  it("RF-TAL-16: ninguna columna marcada [personal] o [sensible] guarda su correo, su nombre, lo que escribió ni su Google", async () => {
    const marcadas = todas.filter((c) => c.marcada);
    assert.isNotEmpty(marcadas);
    assert.deepEqual(sinExcepciones(await dondeAparece(marcadas, r.marcas), r.p.cuenta), []);
  });

  it("RF-TAL-16: ninguna operación guardada ni ninguna otra columna de texto guarda un dato suyo", async () => {
    const deTexto = todas.filter(
      (c) =>
        ["text", "jsonb", "json", "text[]", "character varying"].includes(c.tipo) &&
        !(`${c.tabla}.${c.columna}` in GUARDAN_SU_RESUMEN),
    );
    assert.isNotEmpty(deTexto);
    const hallados = await dondeAparece(deTexto, [...r.marcas, r.p.cuenta, sha256(r.p.cuenta)]);
    assert.deepEqual(sinExcepciones(hallados, r.p.cuenta), []);
  });

  it("RF-TAL-16: ninguna columna uuid guarda su cuenta, salvo las de su propia cuenta con su motivo", async () => {
    const uuids = todas.filter((c) => c.tipo === "uuid" || c.tipo === "uuid[]");
    const hallados = (await dondeAparece(uuids, [r.p.cuenta])).map((h) => h.split(":")[0]);
    assert.sameMembers(
      hallados.filter((h) => !((h ?? "") in GUARDAN_LA_CUENTA)),
      [],
      "una columna guarda la cuenta olvidada sin un motivo escrito",
    );
  });

  it("RF-TAL-16: las excepciones con la cuenta guardan solo eso: la cuenta, vacía y cerrada", async () => {
    const c = await db.query<{
      nombre: string;
      correo: string;
      imagen: string | null;
      estado: string;
    }>("select nombre, correo, imagen, estado from control.cuenta where id = $1", [r.p.cuenta]);
    assert.deepEqual(c.rows[0], {
      nombre: "",
      correo: `olvidado:${r.p.cuenta}`,
      imagen: null,
      estado: "eliminado",
    });
    const proveedor = await db.query<{ id: string }>(
      "select id_en_proveedor as id from control.proveedor_cuenta where cuenta_id = $1",
      [r.p.cuenta],
    );
    assert.notInclude(proveedor.rows[0]?.id ?? "", r.sub);
    const sesiones = await db.query<{ n: number }>(
      "select count(*)::int as n from control.sesion where cuenta_id = $1 and (estado = 'activo' or agente is not null)",
      [r.p.cuenta],
    );
    assert.strictEqual(sesiones.rows[0]?.n, 0);
    const resumen = await db.query<{ n: number }>(
      "select count(*)::int as n from control.olvido where resumen = $1",
      [sha256(r.p.cuenta)],
    );
    assert.strictEqual(resumen.rows[0]?.n, 1);
  });
});
