// Las carreras sobre una misma postulación, con el orden forzado en los dos
// sentidos (RNF-SEG-01; 02, «La octava clase»). La prueba traba la
// postulación, manda primero una y después la otra, y la suelta cuando las
// dos esperan: la fila de espera de una fila es FIFO. Después revisa la regla
// de R11: cada fila hija tiene el negocio de su postulación y la cuenta de su
// postulación o ninguna. Las escribió la revisión de concurrencia de R11, y
// quedan para que una puerta nueva no rompa esa regla en caliente.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador } from "../apoyo.ts";
import {
  aceptada,
  contacto,
  escribir,
  postulacionCon,
  proponer,
  propuesta,
} from "../entrevistas-apoyo.ts";
import {
  avisoVisible,
  equipo,
  leer,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  responder,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const olvidarme = (p: Persona) =>
  p.n.pedir("/api/talento/olvidarme", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
/** Retira desde lo que la persona vio (RF-TAL-23): sin «desde», la ruta responde 400. */
const retirar = (p: Persona, id: string, desde: string, opId = crypto.randomUUID()) =>
  p.n.pedir(`/api/talento/mis-postulaciones/${id}/retirar`, {
    method: "POST",
    body: JSON.stringify({ opId, desde }),
  });
/** Lo que respondió cada lado empieza por su código: un 400 no pasa en silencio. */
const codigo = (r: string | undefined) => r?.slice(0, 3);

/** La primera entra antes en la fila de la postulación; la segunda, después. */
async function enOrden(
  id: string,
  primera: () => Promise<Response>,
  segunda: () => Promise<Response>,
) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select 1 from empleo.postulacion where id = ${id} for update`;
  const a = primera();
  await t.esperarEsperas(1);
  const b = segunda();
  await t.esperarEsperas(2);
  await candado`commit`;
  candado.release();
  const [ra, rb] = await Promise.all([a, b]);
  return [
    `${ra.status} ${await ra.text()}`.slice(0, 90),
    `${rb.status} ${await rb.text()}`.slice(0, 90),
  ];
}

/** Las filas hijas que rompen la regla de R11, y las que guardan una cuenta. */
async function regla(id: string) {
  const [f] = await t.dueno<{
    malas: number;
    con_cuenta: number;
    con_texto: number;
    hijas: number;
  }>(
    `with h as (
       select postulacion_id, cuenta_id, negocio_id, null::text as texto from empleo.entrevista
       union all select postulacion_id, cuenta_id, negocio_id, texto from empleo.mensaje
       union all select postulacion_id, cuenta_id, negocio_id, null from empleo.postulacion_evento
       union all select postulacion_id, cuenta_id, negocio_id, null from empleo.celular_visto)
     select count(*) filter (where h.negocio_id is distinct from p.negocio_id
                               or (h.cuenta_id is not null and h.cuenta_id is distinct from p.cuenta_id))::int as malas,
            count(*) filter (where h.cuenta_id is not null)::int as con_cuenta,
            count(*) filter (where h.texto is not null)::int as con_texto,
            count(*)::int as hijas
       from h join empleo.postulacion p on p.id = h.postulacion_id where p.id = $1`,
    [id],
  );
  return f;
}

describe("RF-TAL-16: olvidar contra el negocio", () => {
  it("RF-TAL-16: proponer primero y olvidar después", async () => {
    const { g, p, id } = await postulacionCon(t);
    const [a, b] = await enOrden(
      id,
      () => proponer(g, id),
      () => olvidarme(p),
    );
    console.log("proponer->olvidar", a, b, await regla(id));
    expect((await regla(id))?.malas).toBe(0);
    expect((await regla(id))?.con_cuenta).toBe(0);
  });
  it("RF-TAL-16: olvidar primero y proponer después", async () => {
    const { g, p, id } = await postulacionCon(t);
    const [a, b] = await enOrden(
      id,
      () => olvidarme(p),
      () => proponer(g, id),
    );
    console.log("olvidar->proponer", a, b, await regla(id));
    expect((await regla(id))?.malas).toBe(0);
    expect((await regla(id))?.con_cuenta).toBe(0);
  });
  it("RF-TAL-16: ver el celular primero y olvidar después", async () => {
    const { g, p, id } = await postulacionCon(t);
    await aceptada(g, p, id);
    const [a, b] = await enOrden(
      id,
      () => contacto(g, id),
      () => olvidarme(p),
    );
    console.log("contacto->olvidar", a, b, await regla(id));
    expect((await regla(id))?.malas).toBe(0);
    expect((await regla(id))?.con_cuenta).toBe(0);
  });
  it("RF-TAL-16: olvidar primero y ver el celular después", async () => {
    const { g, p, id } = await postulacionCon(t);
    await aceptada(g, p, id);
    const [a, b] = await enOrden(
      id,
      () => olvidarme(p),
      () => contacto(g, id),
    );
    console.log("olvidar->contacto", a, b, await regla(id));
    expect((await regla(id))?.malas).toBe(0);
    expect((await regla(id))?.con_cuenta).toBe(0);
  });
  it("RF-TAL-16: escribir primero y olvidar después", async () => {
    const { g, p, id } = await postulacionCon(t);
    const [a, b] = await enOrden(
      id,
      () => escribir(g, "negocio", id, "¿Sigue ahí?"),
      () => olvidarme(p),
    );
    console.log("escribir->olvidar", a, b, await regla(id));
    expect(await regla(id)).toMatchObject({ malas: 0, con_cuenta: 0, con_texto: 0 });
  });
});

describe("RF-TAL-09: retirar contra responder", () => {
  it("RF-TAL-09: responder primero y retirar después", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const p = await personaConPerfil(t);
    const id = await postulada(t, p, aviso);
    const { version } = (await (await leer(g, id)).json()) as { version: number };
    const [a, b] = await enOrden(
      id,
      () => responder(g, id, "me_interesa", version),
      () => retirar(p, id, "enviada"),
    );
    console.log("responder->retirar", a, b, await regla(id));
    expect(codigo(a)).toBe("200");
    // La persona vio «enviada» y el negocio ya respondió: no se retira, responde cómo está.
    expect(b).toMatch(/^200 .*me_interesa/);
    expect((await regla(id))?.malas).toBe(0);
  });
  it("RF-TAL-09: retirar primero y responder después", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const p = await personaConPerfil(t);
    const id = await postulada(t, p, aviso);
    const { version } = (await (await leer(g, id)).json()) as { version: number };
    const [a, b] = await enOrden(
      id,
      () => retirar(p, id, "enviada"),
      () => responder(g, id, "me_interesa", version),
    );
    console.log("retirar->responder", a, b, await regla(id));
    expect(a).toMatch(/^200 .*retirada/);
    // Retirada, ya no existe para el negocio (CV064).
    expect(codigo(b)).toBe("404");
    expect((await regla(id))?.malas).toBe(0);
  });
  it("RF-TAL-09: escribir y retirar a la vez, escribir primero", async () => {
    const { g, p, id } = await postulacionCon(t);
    const [a, b] = await enOrden(
      id,
      () => escribir(g, "negocio", id, "¿Puede el lunes?"),
      () => retirar(p, id, "me_interesa"),
    );
    console.log("escribir->retirar", a, b, await regla(id));
    expect(b).toMatch(/^200 .*retirada/);
    expect(await regla(id)).toMatchObject({ malas: 0, con_texto: 0 });
  });
});

describe("RF-TAL-16: la revisión del equipo contra olvidar", () => {
  it("RF-TAL-16: retirar el aviso reportado y olvidar a la vez, en los dos órdenes", async () => {
    for (const primeroElEquipo of [true, false]) {
      const g = await negocio(t);
      const { p, id, aviso } = await postulacionCon(t, "me_interesa", g);
      await propuesta(g, id);
      const reporte = await new Navegador(t.app).pedir(
        `/api/talento/publico/avisos/${aviso}/reportes`,
        {
          method: "POST",
          headers: { "cf-connecting-ip": `192.0.2.${primeroElEquipo ? 11 : 12}` },
          body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "no_es_un_trabajo" }),
        },
      );
      expect(reporte.status).toBe(202);
      const [caso] = await t.dueno<{ id: string }>(
        "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte' and situacion = 'pendiente'",
        [aviso],
      );
      const revisor = await equipo(t);
      const resolver = () =>
        revisor.pedir(`/api/equipo/talento/revisiones/${caso?.id}/resolver`, {
          method: "POST",
          body: JSON.stringify({ decision: "rechazar", motivo: "no_es_un_trabajo" }),
        });
      const [a, b] = primeroElEquipo
        ? await enOrden(id, resolver, () => olvidarme(p))
        : await enOrden(id, () => olvidarme(p), resolver);
      console.log(primeroElEquipo ? "equipo->olvidar" : "olvidar->equipo", a, b, await regla(id));
      expect(await regla(id)).toMatchObject({ malas: 0, con_cuenta: 0 });
    }
  });
});

describe("RF-TAL-10: la misma operación dos veces a la vez", () => {
  it("RF-TAL-13: el negocio escribe dos veces con el mismo op_id a la vez", async () => {
    const { g, id } = await postulacionCon(t);
    const op = crypto.randomUUID();
    const [a, b] = await Promise.all([
      escribir(g, "negocio", id, "Hola", op),
      escribir(g, "negocio", id, "Hola", op),
    ]);
    const ja = `${a.status} ${await a.text()}`;
    const jb = `${b.status} ${await b.text()}`;
    const [n] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.mensaje where postulacion_id = $1",
      [id],
    );
    console.log("mismo op escribir", ja, jb, n);
    expect(ja).toBe(jb);
    expect(n?.n).toBe(1);
  });
  it("RF-TAL-09: la persona retira dos veces con el mismo op_id a la vez", async () => {
    const { p, id } = await postulacionCon(t);
    const op = crypto.randomUUID();
    const [a, b] = await Promise.all([
      retirar(p, id, "me_interesa", op),
      retirar(p, id, "me_interesa", op),
    ]);
    const ja = `${a.status} ${await a.text()}`;
    const jb = `${b.status} ${await b.text()}`;
    const [n] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion_evento where postulacion_id = $1 and hacia = 'retirada'",
      [id],
    );
    console.log("mismo op retirar", ja, jb, n, await regla(id));
    expect(codigo(ja)).toBe("200");
    expect(ja).toBe(jb);
    expect(n?.n).toBe(1);
  });
});

describe("RF-TAL-20: anonimizar lo vencido contra el negocio que escribe", () => {
  it("RF-TAL-20: el trabajo vacía la postulación vencida mientras el negocio escribe en ella", async () => {
    const { conectar } = await import("./supabase.ts");
    await t.b.dueno.unsafe(
      "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos",
    );
    const sql = await conectar(`postgres://prueba_trabajos:prueba@${t.b.base}`);
    const { g, aviso, id } = await postulacionCon(t);
    expect((await escribir(g, "negocio", id, "Primero")).status).toBe(201);
    await t.dueno(
      `update empleo.aviso_publicado set publicado_en = now() - interval '800 days',
         vence_en = now() - interval '760 days' where id = $1`,
      [aviso],
    );
    // Pausa: el trabajo se detiene al vaciar el primer mensaje, con la postulación trabada.
    await t.dueno(`
      create table public.pausa_del_trabajo (nombre text primary key);
      grant select on public.pausa_del_trabajo to public;
      insert into public.pausa_del_trabajo values ('vaciar');
      create function public.pausa_del_trabajo() returns trigger language plpgsql as $f$
      begin
        if coalesce(pg_catalog.current_setting('coddvisor.puerta', true), '') like 'empleo.anonimizar_vencidos|%' then
          while exists (select 1 from public.pausa_del_trabajo) loop
            perform pg_catalog.pg_sleep(0.02);
          end loop;
        end if;
        return new;
      end
      $f$;
      create trigger pausa_del_trabajo before update on empleo.mensaje
        for each row execute function public.pausa_del_trabajo();`);
    const trabajo = sql.begin(async (tx) => {
      await tx.unsafe("set local role coddvisor_trabajos");
      const [f] = await tx.unsafe<{ r: unknown }[]>(
        "select empleo.trabajo_anonimizar_vencidos(500, null) as r",
      );
      return f?.r;
    });
    for (let i = 0; i < 400; i++) {
      const [f] = await t.dueno<{ n: number }>(
        "select count(*)::int as n from pg_stat_activity where wait_event = 'PgSleep'",
      );
      if ((f?.n ?? 0) > 0) break;
      await new Promise((r) => setTimeout(r, 25));
    }
    const escrito = escribir(g, "negocio", id, "¿Sigue ahí?");
    await t.esperarEsperas(1);
    await t.dueno("delete from public.pausa_del_trabajo");
    const [rt, re] = await Promise.all([trabajo, escrito]);
    console.log(
      "trabajo->escribir",
      JSON.stringify(rt),
      re.status,
      await re.text(),
      await regla(id),
    );
    await sql.end();
    expect(await regla(id)).toMatchObject({ malas: 0, con_cuenta: 0, con_texto: 0 });
  });
});
