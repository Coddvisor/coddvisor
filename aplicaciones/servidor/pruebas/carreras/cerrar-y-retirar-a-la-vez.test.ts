// R34 (RF-TAL-17 y RF-TAL-23): el equipo retira un aviso reportado en el mismo
// instante en que el negocio lo cierra, lo cambia o lo publica otra vez, en que
// otra persona del equipo decide y en que alguien más lo reporta. Cada prueba
// traba antes lo que los dos necesitan y los pone en fila, en un orden y en el
// otro: pase quien pase primero, el aviso termina retirado y nada queda abierto
// para el negocio. Corre sobre la imagen de Supabase (PostgreSQL 17).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { aceptada, type Caso, escribir, postulacionCon } from "../entrevistas-apoyo.ts";
import {
  cerrarAviso,
  equipo,
  leer,
  personaConPerfil,
  postulada,
  problema,
  reportado,
  resolverRetiro,
} from "../postulaciones-apoyo.ts";
import { enFila, LA_POSTULACION } from "./cierre-a-la-vez-apoyo.ts";
import { transaccionDetenida } from "./pausa.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

const RETIRADO = "talento.errores.aviso_retirado_por_el_equipo";
const MOTIVO = "no_es_un_trabajo";
/** El candado que toman publicar, cerrar, reportar y resolver. */
const EL_NEGOCIO =
  "select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || $1::text, 0))";
/** Guardar no toma ese candado: con el retiro se encuentra en la fila del aviso. */
const EL_AVISO = "select 1 from empleo.aviso where id = $1 for update";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let sql: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  // La prueba suelta el candado: en una máquina cargada, los 3 s del servidor
  // podían rendir al primero antes de que llegara el segundo.
  t = await talentoEnSupabase(google, undefined, false, { esperaPorUnCandado: "60s" });
  sql = await conectar(`postgres://prueba_servidor:prueba@${t.b.base}`);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await sql?.end();
  await t?.cerrar();
  await google?.cerrar();
});

/** Pone en fila a las dos, primero la que se diga, y las devuelve en su lugar: [el retiro, lo otro]. */
async function enOrden(
  primero: string,
  trabar: string,
  id: string,
  retirar: () => Promise<Response>,
  lo_otro: () => Promise<Response>,
): Promise<[Response, Response]> {
  if (primero === "retirar") return enFila(t, trabar, id, retirar, lo_otro);
  const [a, b] = await enFila(t, trabar, id, lo_otro, retirar);
  return [b, a];
}

interface ComoQuedo {
  situacion: string;
  motivo: string | null;
  cara: string;
  version: number;
  con_plazo: boolean;
}
const comoQuedo = async (aviso: string) =>
  (
    await t.dueno<ComoQuedo>(
      `select a.situacion, a.motivo_del_equipo as motivo, p.situacion as cara, p.numero_de_version as version,
              p.corregir_hasta is not null as con_plazo
         from empleo.aviso a join empleo.aviso_publicado p on p.id = a.id where a.id = $1`,
      [aviso],
    )
  )[0];

/** Los casos del aviso: su motivo de entrada, su situación, la versión retirada y sus reportes. */
const casos = (aviso: string) =>
  t.dueno<{ entrada: string; situacion: string; retirada: number | null; reportes: number }>(
    `select r.motivo_de_entrada as entrada, r.situacion, r.numero_de_version_retirada as retirada,
            (select count(*)::int from control.reporte_de_aviso x where x.revision_id = r.id) as reportes
       from control.revision_del_equipo r
      where r.aviso_id = $1 and r.motivo_de_entrada in ('reporte', 'aviso_retirado') order by r.creado_en, r.id`,
    [aviso],
  );

/** El negocio ya no la lee, no le escribe y no la ve en su lista. */
async function cortada(c: Caso) {
  for (const r of [await leer(c.g, c.id), await escribir(c.g, "negocio", c.id, "Hola")]) {
    expect(r.status, await r.clone().text()).toBe(409);
    expect((await problema(r)).clave).toBe(RETIRADO);
  }
  const lista = await c.g.n.pedir(`/api/talento/negocio/avisos/${c.aviso}/postulaciones`);
  expect(((await lista.json()) as { postulaciones: unknown[] }).postulaciones).toEqual([]);
}

const bien = async (r: Response) => {
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as Record<string, unknown>;
};

const publicar = (c: Caso, desde: string) =>
  c.g.n.pedir(`/api/talento/avisos/${c.aviso}/publicar`, {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID(), desde }),
  });

/**
 * El negocio publicó y todavía no confirma. Por la puerta de la base y no por
 * la ruta: la ruta consulta antes el RUC en otra transacción, que toma el mismo
 * candado, y le quitaría el turno.
 */
const publicarSinConfirmar = (c: Caso) =>
  transaccionDetenida(sql, async (tx) => {
    await tx`select portero.abrir_negocio(${t.entorno.PORTERO_LLAVE}, ${c.g.cuenta}, ${c.g.negocioId})`;
    const [r] = await tx<{ s: string }[]>`
      select empleo.publicar_aviso(${crypto.randomUUID()}, ${c.aviso}, 'cerrado') as s`;
    expect(r?.s).toBe("publicado");
  });

const reportarDesdeSuPostulacion = (c: Caso) =>
  c.p.n.pedir(`/api/talento/mis-postulaciones/${c.id}/reportar`, {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "pide_datos_sensibles" }),
  });

describe("RF-TAL-17 y RF-TAL-23: retirar a la vez que el negocio cierra, cambia o publica", () => {
  it.each(["retirar", "cerrar"])(
    "RF-TAL-17 y RF-TAL-23: cerrar y retirar a la vez, primero %s: queda retirado, con lo mismo cortado",
    async (primero) => {
      const c = await postulacionCon(t);
      const entrevista = await aceptada(c.g, c.p, c.id);
      // Alguien más, que todavía espera respuesta.
      const p = await personaConPerfil(t);
      const espera: Caso = { ...c, p, id: await postulada(t, p, c.aviso) };
      const caso = await reportado(t, c.aviso);
      const [retiro, cierre] = await enOrden(
        primero,
        EL_NEGOCIO,
        c.g.negocioId,
        () => resolverRetiro(t, caso),
        () => cerrarAviso(c.g, c.aviso),
      );
      await bien(retiro);
      expect(await bien(cierre)).toMatchObject({
        situacion: primero === "retirar" ? "rechazado" : "cerrado",
        avisadas: primero === "retirar" ? 0 : 1,
      });

      expect(await comoQuedo(c.aviso)).toEqual({
        situacion: "rechazado",
        motivo: MOTIVO,
        cara: "cerrado",
        version: 1,
        con_plazo: false,
      });
      expect(await casos(c.aviso)).toEqual([
        { entrada: "reporte", situacion: "retirada_por_el_equipo", retirada: 1, reportes: 1 },
      ]);
      await cortada(c);
      await cortada(espera);
      const [e] = await t.dueno<{ situacion: string; quien: string }>(
        "select situacion, lado_que_cancelo as quien from empleo.entrevista where id = $1",
        [entrevista],
      );
      expect(e).toEqual({ situacion: "cancelada", quien: "coddvisor" });
      // Lo único distinto es lo que ya leyó quien esperaba: si el negocio
      // alcanzó a cerrar, le respondió, y el retiro no se lo quita (RF-TAL-23).
      const [suya] = await t.dueno<{ situacion: string }>(
        "select situacion from empleo.postulacion where id = $1",
        [espera.id],
      );
      expect(suya?.situacion).toBe(primero === "retirar" ? "enviada" : "aviso_cerrado");
    },
  );

  it.each(["retirar", "guardar"])(
    "RF-TAL-17: guardar un aviso cerrado y retirarlo a la vez, primero %s: queda retirado",
    async (primero) => {
      const c = await postulacionCon(t);
      const caso = await reportado(t, c.aviso);
      await bien(await cerrarAviso(c.g, c.aviso));
      const [{ version } = { version: 0 }] = await t.dueno<{ version: number }>(
        "select version from empleo.aviso where id = $1",
        [c.aviso],
      );
      const guardar = () =>
        c.g.n.pedir(`/api/talento/avisos/${c.aviso}`, {
          method: "PUT",
          body: JSON.stringify({
            opId: crypto.randomUUID(),
            version,
            establecimientoId: c.g.localId,
            oficio: "cocina",
            puesto: "Otro puesto",
            tareas: "Un aviso limpio.",
            pideExperiencia: false,
            opciones: [
              {
                sueldo: "1300.00",
                unidad: "mes",
                horasPorSemana: 48,
                diasPorSemana: 6,
                personas: 1,
              },
            ],
          }),
        });
      const [retiro, guardado] = await enOrden(
        primero,
        EL_AVISO,
        c.aviso,
        () => resolverRetiro(t, caso),
        guardar,
      );
      await bien(retiro);
      if (primero === "retirar") {
        // Guardó sobre lo que ya había cambiado: se le dice, y no lo pisa.
        expect(guardado.status, await guardado.clone().text()).toBe(409);
        expect((await problema(guardado)).clave).toBe("talento.errores.aviso_cambio");
      } else await bien(guardado);
      expect(await comoQuedo(c.aviso)).toMatchObject({ situacion: "rechazado", cara: "cerrado" });
      await cortada(c);
    },
  );

  /** Retirado en esa versión, con las publicaciones que gastó, y sin nada a la vista. */
  async function retiradoEn(c: Caso, version: number) {
    expect(await comoQuedo(c.aviso)).toMatchObject({
      situacion: "rechazado",
      cara: "cerrado",
      version,
    });
    expect(await casos(c.aviso)).toEqual([
      { entrada: "reporte", situacion: "retirada_por_el_equipo", retirada: version, reportes: 1 },
    ]);
    const [usadas] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.publicacion_usada where aviso_id = $1",
      [c.aviso],
    );
    expect(usadas?.n).toBe(version);
    await cortada(c);
  }

  it("RF-TAL-17: si publicar otra vez llega antes que el retiro, sale la versión nueva y el retiro corta esa y la de antes", async () => {
    const c = await postulacionCon(t);
    const caso = await reportado(t, c.aviso);
    await bien(await cerrarAviso(c.g, c.aviso));
    const publicado = publicarSinConfirmar(c);
    await publicado.llego;
    const retiro = resolverRetiro(t, caso);
    await t.esperarEsperas(1);
    publicado.seguir();
    await publicado.p;
    await bien(await retiro);
    await retiradoEn(c, 2);
  });

  it("RF-TAL-17: si el retiro llega antes que publicar otra vez, no sale nada ni gasta una publicación", async () => {
    const c = await postulacionCon(t);
    const caso = await reportado(t, c.aviso);
    await bien(await cerrarAviso(c.g, c.aviso));
    const [retiro, publicado] = await enFila(
      t,
      EL_NEGOCIO,
      c.g.negocioId,
      () => resolverRetiro(t, caso),
      () => publicar(c, "cerrado"),
    );
    await bien(retiro);
    expect((await bien(publicado)).situacion).toBe("rechazado");
    await retiradoEn(c, 1);
  });
});

describe("RF-TAL-17: retirar lo cerrado a la vez que otra persona decide o reporta", () => {
  it.each(["retirar", "desestimar"])(
    "RF-TAL-17: dos personas del equipo deciden distinto sobre un aviso cerrado, primero %s: vale la primera",
    async (primero) => {
      const c = await postulacionCon(t);
      const caso = await reportado(t, c.aviso);
      await bien(await cerrarAviso(c.g, c.aviso));
      // Otra persona del equipo, con su propia cuenta y su segundo paso.
      const otra = await equipo({ ...t });
      const [retiro, desestimado] = await enOrden(
        primero,
        EL_NEGOCIO,
        c.g.negocioId,
        () => resolverRetiro(t, caso),
        () =>
          otra.pedir(`/api/equipo/talento/revisiones/${caso}/resolver`, {
            method: "POST",
            body: JSON.stringify({ decision: "aprobar" }),
          }),
      );
      const [gana, pierde] = primero === "retirar" ? [retiro, desestimado] : [desestimado, retiro];
      await bien(gana);
      expect(pierde.status, await pierde.clone().text()).toBe(409);
      expect((await problema(pierde)).clave).toBe("talento.errores.caso_resuelto");
      const [anotadas] = await t.dueno<{ n: number }>(
        "select count(*)::int as n from control.lectura_del_equipo where revision_id = $1 and puerta = 'decision'",
        [caso],
      );
      expect(anotadas?.n).toBe(1);
      if (primero === "retirar") await cortada(c);
      else {
        expect((await comoQuedo(c.aviso))?.situacion).toBe("cerrado");
        await bien(await leer(c.g, c.id));
      }
    },
  );

  it.each(["retirar", "reportar"])(
    "RF-TAL-17: reportar un aviso cerrado y retirarlo a la vez, primero %s: es un solo caso, sin uno pendiente de más",
    async (primero) => {
      const c = await postulacionCon(t);
      const caso = await reportado(t, c.aviso);
      await bien(await cerrarAviso(c.g, c.aviso));
      const [retiro, reporte] = await enOrden(
        primero,
        EL_NEGOCIO,
        c.g.negocioId,
        () => resolverRetiro(t, caso),
        () => reportarDesdeSuPostulacion(c),
      );
      await bien(retiro);
      expect(reporte.status, await reporte.clone().text()).toBe(202);
      expect(await casos(c.aviso)).toEqual([
        { entrada: "reporte", situacion: "retirada_por_el_equipo", retirada: 1, reportes: 2 },
      ]);
      await cortada(c);
    },
  );

  it("RF-TAL-17: reportar mientras se publica y se retira la versión siguiente se suma al caso retirado, sin error, y anota la versión que se leyó", async () => {
    const c = await postulacionCon(t);
    const caso = await reportado(t, c.aviso);
    await bien(await cerrarAviso(c.g, c.aviso));
    // El negocio publicó la versión 2 sin confirmar; el equipo y el reporte
    // esperan su candado, en ese orden. El reporte ya leyó la versión 1: cuando
    // le toque, la 2 ya salió y el equipo ya la retiró.
    const publicado = publicarSinConfirmar(c);
    await publicado.llego;
    const retiro = resolverRetiro(t, caso);
    await t.esperarEsperas(1);
    const reporte = reportarDesdeSuPostulacion(c);
    await t.esperarEsperas(2);
    publicado.seguir();
    await publicado.p;
    await bien(await retiro);
    const r = await reporte;
    expect(r.status, await r.clone().text()).toBe(202);
    expect(await casos(c.aviso)).toEqual([
      { entrada: "reporte", situacion: "retirada_por_el_equipo", retirada: 2, reportes: 2 },
    ]);
    const versiones = await t.dueno<{ n: number }>(
      "select numero_de_version as n from control.reporte_de_aviso where revision_id = $1 order by reportado_en",
      [caso],
    );
    expect(versiones.map((v) => v.n)).toEqual([1, 1]);
    await cortada(c);
  });

  it("RF-TAL-17: reportar mientras el equipo aprueba la vuelta de un retirado abre un caso nuevo: no se pierde en el que ya se resolvió", async () => {
    const c = await postulacionCon(t);
    await bien(await resolverRetiro(t, await reportado(t, c.aviso)));
    expect((await bien(await publicar(c, "rechazado"))).situacion).toBe("en_revision");
    const [vuelta] = await t.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'aviso_retirado' and situacion = 'pendiente'",
      [c.aviso],
    );
    const revisor = await equipo(t);
    // El reporte leyó la versión 1, todavía retirada; cuando le toca, la 2 ya está a la vista.
    const [aprobada, reporte] = await enFila(
      t,
      EL_NEGOCIO,
      c.g.negocioId,
      () =>
        revisor.pedir(`/api/equipo/talento/revisiones/${vuelta?.id}/resolver`, {
          method: "POST",
          body: JSON.stringify({ decision: "aprobar" }),
        }),
      () => reportarDesdeSuPostulacion(c),
    );
    await bien(aprobada);
    expect(reporte.status, await reporte.clone().text()).toBe(202);
    expect((await comoQuedo(c.aviso))?.cara).toBe("visible");
    expect(await casos(c.aviso)).toEqual([
      { entrada: "reporte", situacion: "retirada_por_el_equipo", retirada: 1, reportes: 1 },
      { entrada: "aviso_retirado", situacion: "aprobada", retirada: null, reportes: 0 },
      { entrada: "reporte", situacion: "pendiente", retirada: null, reportes: 1 },
    ]);
  });
});

describe("RF-TAL-17 y RF-TAL-23: lo que se cumple mientras el retiro espera", () => {
  /**
   * El equipo retira con esa postulación trabada por otra operación; `mientras` corre con el retiro ya
   * esperando, en la transacción que la traba. Su sesión se abre antes: entrar no gasta el tiempo.
   */
  async function retirarEsperando(
    c: Caso,
    caso: string,
    antes: () => Promise<unknown>,
    mientras: (tx: postgres.ReservedSql) => Promise<unknown>,
  ) {
    const revisor = await equipo(t);
    const candado = await t.b.dueno.reserve();
    try {
      await candado`begin`;
      await candado.unsafe(LA_POSTULACION, [c.id]);
      await antes();
      const retiro = revisor.pedir(`/api/equipo/talento/revisiones/${caso}/resolver`, {
        method: "POST",
        body: JSON.stringify({ decision: "rechazar", motivo: MOTIVO }),
      });
      await t.esperarEsperas(1);
      await mientras(candado);
      await candado`commit`;
      await bien(await retiro);
    } finally {
      candado.release();
    }
  }

  it("RF-TAL-23: un plazo para corregir que se cumple mientras el retiro espera no se borra", async () => {
    const c = await postulacionCon(t, null);
    const caso = await reportado(t, c.aviso);
    await bien(await cerrarAviso(c.g, c.aviso, { motivo: "corregir" }));
    const loQueLee = async () =>
      (
        await t.dueno<{ s: string }>(
          `select empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as s
             from empleo.postulacion p join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
            where p.id = $1`,
          [c.id],
        )
      )[0]?.s;
    await retirarEsperando(
      c,
      caso,
      () =>
        t.dueno(
          "update empleo.aviso_publicado set corregir_hasta = clock_timestamp() + interval '5 seconds' where id = $1",
          [c.aviso],
        ),
      async (tx) => {
        expect(await loQueLee(), "el retiro llegó con el plazo ya cumplido").toBe("enviada");
        await tx`select pg_sleep(5.2)`;
        expect(await loQueLee()).toBe("aviso_cerrado");
      },
    );
    // Lo que ya leyó cerrado no vuelve a decir que espera.
    expect(await loQueLee()).toBe("aviso_cerrado");
    await cortada(c);
  });

  it("RF-TAL-17: una entrevista cuya hora llega mientras el retiro espera ya se hizo: no se cancela", async () => {
    const c = await postulacionCon(t);
    const entrevista = await aceptada(c.g, c.p, c.id);
    const caso = await reportado(t, c.aviso);
    await bien(await cerrarAviso(c.g, c.aviso));
    await retirarEsperando(
      c,
      caso,
      async () => undefined,
      async (tx) => {
        // Empieza después de que empezó el retiro y antes de que deje de esperar.
        await tx`
          update empleo.entrevista set inicia_en =
              (select max(a.xact_start) from pg_stat_activity a where a.wait_event_type = 'Lock') + interval '50 milliseconds'
           where id = ${entrevista}`;
        await tx`select pg_sleep(0.3)`;
      },
    );
    const [e] = await t.dueno<{ situacion: string }>(
      "select situacion from empleo.entrevista where id = $1",
      [entrevista],
    );
    expect(e?.situacion).toBe("aceptada");
    await cortada(c);
  });
});
