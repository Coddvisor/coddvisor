// Prueba de salida de la ola 5 (07, «Cómo se prueba»): olvidar a una persona
// deja vacío lo suyo en todas las tablas del banco y en las operaciones
// guardadas. Después del recorrido completo (perfil, postular, leer,
// responder, entrevista, conversación, celular visto, silencio, reporte,
// bloqueo e invitación a un negocio), empleo.olvidar_persona deja sin su
// cuenta, su correo y sus datos cada columna de cada tabla, salvo las
// excepciones de salida.ts con su motivo (GUARDAN_LA_CUENTA y
// GUARDAN_SU_RESUMEN). Las columnas salen del catálogo: una tabla nueva entra
// sola.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { guardarEnMiGente, llamar } from "./mi-gente.ts";
import {
  type Columna,
  columnas,
  conPlan,
  dondeAparece,
  hastaLaEntrevista,
  huellaDeInvitacion,
  invitar,
  marca,
  marcasDe,
  type Postulante,
  postulante,
  restosDeLaCuenta,
  restosDeTexto,
  restosMarcados,
  sha256,
} from "./salida.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  leer,
  negocioNuevo,
  postularComo,
  responder,
  sembrarTalento,
} from "./talento.ts";
import { paisNuevo, sembrarVersion } from "./terminos-apoyo.ts";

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

  // Acepta los términos de Talento (R21, RF-TAL-34).
  const pais = paisNuevo();
  await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-1 day" });
  await enPersona(db, p.cuenta, () =>
    db.query("select empleo.aceptar_terminos_de_persona(gen_random_uuid(), $1, 1)", [pais]),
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

  // Le escribe a Coddvisor dos veces: el equipo lee y responde uno, y el otro espera (RF-TAL-47).
  const mensajesACoddvisor = [marca("Escribe a Coddvisor"), marca("Espera respuesta")];
  for (const texto of mensajesACoddvisor)
    await enPersona(db, p.cuenta, () =>
      db.query("select empleo.escribir_a_coddvisor(gen_random_uuid(), 'XA', 'una_consulta', $1)", [
        texto,
      ]),
    );
  const respondido = await db.query<{ id: string }>(
    "select id from control.mensaje_a_coddvisor where cuenta_id = $1 and texto = $2",
    [p.cuenta, mensajesACoddvisor[0]],
  );
  await enEquipo(db, t, async () => {
    await db.query("select empleo.leer_mensaje_a_coddvisor($1)", [respondido.rows[0]?.id]);
    await db.query("select empleo.responder_mensaje_a_coddvisor($1)", [respondido.rows[0]?.id]);
  });

  // Otro negocio le responde Esta vez no.
  const c = await negocioNuevo(db);
  const avisoC = await avisoVisible(db, c, t);
  const conC = await postularComo(db, p.cuenta, avisoC);
  await enNegocio(db, c, async () => {
    await leer(db, [conC]);
    await responder(db, conC, "esta_vez_no", "otra_persona");
  });
  // Está en su lista de Mi gente, que la llamó a un aviso (R57, RF-TAL-64).
  await llamar(db, await guardarEnMiGente(db, { g: c, id: conC }, p.nombre), avisoC);

  // Un tercero la invita a su equipo, y ella no acepta todavía.
  const d = await negocioNuevo(db);
  await conPlan(db, d);
  await invitar(db, d, p.correo);

  return {
    p,
    sub,
    marcas: [
      ...marcasDe(p, conA.mensaje, mensajeDelNegocio, agente, sub, ...mensajesACoddvisor),
      // Una huella sin sal del correo o de lo que escribió lo confirmaría.
      sha256(p.correo),
      sha256(conA.mensaje),
      sha256(mensajeDelNegocio),
      // La huella firmada de la invitación lleva el correo mientras está pendiente.
      await huellaDeInvitacion(db, p.correo, d),
    ],
  };
}

const olvidar = (cuenta: string) =>
  enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));

describe("RF-TAL-16: olvidar deja vacío lo suyo en todas las tablas (salida de la ola 5)", () => {
  let r: Recorrido;
  let todas: Columna[];
  beforeAll(async () => {
    r = await recorridoCompleto();
    todas = await columnas(db);
    // Antes de olvidar, el recorrido sí dejó sus datos: la prueba sabe dónde buscarlos.
    const antes = await dondeAparece(
      db,
      todas.filter((c) => c.marcada),
      r.marcas,
    );
    assert.isAbove(antes.length, 10, "el recorrido no dejó datos de la persona");
    await olvidar(r.p.cuenta);
  }, 120_000);

  it("RF-TAL-16: ninguna columna marcada [personal] o [sensible] guarda su correo, su nombre, lo que escribió, su Google ni el resumen de su cuenta, salvo la lista de olvidados", async () => {
    assert.isNotEmpty(todas.filter((c) => c.marcada));
    assert.deepEqual(await restosMarcados(db, todas, r.p.cuenta, r.marcas), []);
  });

  it("RF-TAL-16: ninguna operación guardada ni ninguna otra columna de texto guarda un dato suyo, y el resumen de olvido guarda solo el de su cuenta", async () => {
    assert.deepEqual(await restosDeTexto(db, todas, r.p.cuenta, r.marcas), []);
  });

  it("RF-TAL-16: ninguna columna uuid guarda su cuenta, salvo las de su propia cuenta con su motivo", async () => {
    assert.deepEqual(
      await restosDeLaCuenta(db, todas, r.p.cuenta),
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
