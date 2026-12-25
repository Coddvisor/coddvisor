// RF-TAL-13: en el mismo cruce, el negocio lee lo mismo si la persona lo bloquea que si se retira.
// Dos puertas leen sin trabar la postulación: el seguimiento, y escribir con un op_id ya usado.
// La pausa las detiene en su primera lectura, con la foto ya tomada; en medio, la persona confirma
// lo suyo (y, si toca, el equipo retira el aviso), y recién entonces siguen.
// Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type Caso, escribir, postulacionCon, seguimiento } from "../entrevistas-apoyo.ts";
import {
  bloquear,
  equipo,
  reportado,
  resolverRetiro,
  retirarPostulacion,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await equipo(t);
  // Una política de más, solo en esta base: no cambia ninguna función. Detiene a la consulta que
  // llama a la puerta anotada mientras siga anotada; a las demás las deja pasar.
  await t.b.dueno.unsafe(`
    create table public.pausa_del_cruce (puerta text primary key);
    create function public.pausa_del_cruce() returns boolean
      language plpgsql volatile security definer set search_path = '' as $f$
    begin
      while exists (select 1 from public.pausa_del_cruce p
                     where pg_catalog.strpos(pg_catalog.current_query(), p.puerta) > 0
                       and pg_catalog.strpos(pg_catalog.current_query(), 'pausa_del_cruce') = 0) loop
        perform pg_catalog.pg_sleep(0.02);
      end loop;
      return true;
    end
    $f$;
    grant execute on function public.pausa_del_cruce() to public;
    create policy pausa_del_cruce on empleo.operacion as restrictive for select
      using (public.pausa_del_cruce());
    create policy pausa_del_cruce on empleo.postulacion as restrictive for select
      using (public.pausa_del_cruce());`);
}, 240_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

/** Lo que responde la puerta si todo lo de en medio confirma después de su primera lectura. */
async function conEnMedio(
  puerta: string,
  pedir: () => Promise<Response>,
  enMedio: () => Promise<void>,
) {
  await t.dueno("insert into public.pausa_del_cruce values ($1)", [puerta]);
  const pedido = pedir();
  try {
    for (let i = 0; ; i++) {
      const [f] = await t.dueno<{ n: number }>(
        "select count(*)::int as n from pg_stat_activity where wait_event = 'PgSleep'",
      );
      if (f?.n) break;
      if (i > 400) throw new Error("La puerta no llegó a la pausa");
      await new Promise((r) => setTimeout(r, 25));
    }
    await enMedio();
  } finally {
    await t.dueno("delete from public.pausa_del_cruce");
  }
  const r = await pedido;
  return { status: r.status, clave: ((await r.json()) as { clave?: string }).clave };
}

type Accion = "retirar" | "bloquear";
const seVa = async (c: Caso, accion: Accion) => {
  const r = await (accion === "retirar"
    ? retirarPostulacion(c.p, c.id, "me_interesa")
    : bloquear(c.p, c.id));
  expect(r.status, await r.clone().text()).toBe(200);
};

describe("RF-TAL-13: bloquear y retirarse, en el mismo cruce", () => {
  it("RF-TAL-13: repetir un mensaje ya escrito mientras la persona se va responde lo mismo", async () => {
    const cruce = async (accion: Accion) => {
      const c = await postulacionCon(t);
      const opId = crypto.randomUUID();
      const repetir = () => escribir(c.g, "negocio", c.id, "Hola", opId);
      expect((await repetir()).status).toBe(201);
      return conEnMedio("escribir_mensaje_del_negocio", repetir, () => seVa(c, accion));
    };
    expect(await cruce("bloquear")).toEqual(await cruce("retirar"));
  });

  it("RF-TAL-13 y RF-TAL-17: el seguimiento mientras la persona se va y el equipo retira el aviso responde lo mismo", async () => {
    const cruce = async (accion: Accion) => {
      const c = await postulacionCon(t);
      const caso = await reportado(t, c.aviso);
      return conEnMedio(
        "seguimiento_de_postulacion",
        () => seguimiento(c.g, c.id),
        async () => {
          await seVa(c, accion);
          const r = await resolverRetiro(t, caso);
          expect(r.status, await r.clone().text()).toBe(200);
        },
      );
    };
    expect(await cruce("bloquear")).toEqual(await cruce("retirar"));
  });
});
