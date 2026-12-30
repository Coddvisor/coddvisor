// Revisión adversaria de R46 (RF-TAL-54, RF-TAL-06, RF-TAL-16): lo que la ficha del negocio
// deja pasar cuando dos cosas se cruzan. Cada prueba fuerza el orden.
// Corre sobre la imagen de Supabase (PostgreSQL 17).
import type { Caso, FichaDelNegocio } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoEnviado,
  avisoVisible,
  equipo,
  type Negocio,
  negocio,
  olvidarLocales,
  type Persona,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let e: TalentoEnSupabase;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
  await e?.cerrar();
});

const RUTA = "/api/talento/negocio/ficha";
const ficha = async (p: Persona) => (await (await p.n.pedir(RUTA)).json()) as FichaDelNegocio;
const post = (p: Persona, ruta: string, cuerpo: unknown) =>
  p.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
const guardar = (p: Persona, f: FichaDelNegocio, cambios: Partial<FichaDelNegocio>) =>
  p.n.pedir(RUTA, {
    method: "PUT",
    body: JSON.stringify({
      opId: crypto.randomUUID(),
      version: f.version,
      nombre: f.enEspera?.nombre ?? f.nombre,
      giro: f.giro,
      desdeAnio: f.desdeAnio,
      tamano: f.tamano,
      frase: f.enEspera?.frase ?? f.frase,
      ...cambios,
    }),
  });

/**
 * Detiene a la próxima cuenta del equipo que lea la ficha de este negocio, con la foto de esa
 * sentencia ya tomada. Es una política más, solo en la base de la prueba, como
 * prepararPausaEnLaCola (pausa.ts): no cambia ninguna función que se prueba.
 */
async function pausarAlEquipoAlLeerLaFicha(g: Negocio) {
  await e.b.dueno.unsafe(`
    create table public.pausa_de_la_ficha (negocio uuid primary key, duena uuid not null);
    create function public.pausa_en_la_ficha(p_tenant uuid) returns boolean
      language plpgsql volatile security definer set search_path = '' as $f$
    begin
      while exists (select 1 from public.pausa_de_la_ficha p
                     where p.negocio = p_tenant and nucleo.cuenta_actual() is distinct from p.duena) loop
        perform pg_catalog.pg_sleep(0.02);
      end loop;
      return true;
    end
    $f$;
    grant execute on function public.pausa_en_la_ficha(uuid) to public;
    create policy pausa_de_prueba on empleo.ficha_del_negocio as restrictive for select
      using (public.pausa_en_la_ficha(tenant_id));`);
  await e.dueno("insert into public.pausa_de_la_ficha (negocio, duena) values ($1, $2)", [
    g.negocioId,
    g.cuenta,
  ]);
  return {
    async llego() {
      for (let i = 0; i < 400; i++) {
        const [f] = await e.dueno<{ n: number }>(
          "select count(*)::int as n from pg_stat_activity where wait_event = 'PgSleep'",
        );
        if ((f?.n ?? 0) > 0) return;
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new Error("Nadie llegó a la pausa");
    },
    soltar: () => e.dueno("delete from public.pausa_de_la_ficha"),
  };
}

describe("RF-TAL-54: la ficha del negocio, lo que se cruza", () => {
  it("RF-TAL-54: cancelar lo que se vio, cuando otra pestaña ya lo reemplazó: avisa y no borra lo nuevo", async () => {
    const g = await negocio(e);
    await avisoVisible(e, g);
    expect((await guardar(g, await ficha(g), { nombre: "El primero" })).status).toBe(200);
    const vista = await ficha(g);
    // La otra pestaña, u otra persona que administra.
    expect((await guardar(g, vista, { nombre: "El corregido" })).status).toBe(200);

    const r = await post(g, `${RUTA}/cambios/${vista.enEspera?.id}/cancelar`, {
      opId: crypto.randomUUID(),
      version: vista.version,
    });

    expect({ cancelar: r.status, espera: (await ficha(g)).enEspera?.nombre ?? null }).toEqual({
      cancelar: 409,
      espera: "El corregido",
    });
  });

  it("RF-TAL-54: cancelar que empezó antes y esperó a un guardado: no queda la huella de lo cancelado", async () => {
    const g = await negocio(e);
    await avisoVisible(e, g);
    expect((await guardar(g, await ficha(g), { nombre: "El primero" })).status).toBe(200);
    const vista = await ficha(g);
    const c = postgres(`postgres://prueba_servidor:prueba@${e.b.base}`, {
      prepare: false,
      max: 1,
      onnotice: () => {},
    });
    try {
      await c.begin(async (tx) => {
        // La hora de esta transacción queda fijada aquí, antes de pedir el candado.
        await tx`select portero.abrir_negocio(${e.entorno.PORTERO_LLAVE}, ${g.cuenta}, ${g.negocioId})`;
        expect((await guardar(g, vista, { nombre: "El corregido" })).status).toBe(200);
        const { version } = await ficha(g);
        await tx`select empleo.cancelar_cambio_de_ficha(${crypto.randomUUID()}, ${vista.enEspera?.id ?? ""}, ${version})`;
      });
    } finally {
      await c.end();
    }
    expect((await ficha(g)).enEspera).toBeNull();
    const huellas = await e.dueno(
      "select 1 from empleo.operacion where tenant_id = $1 and tipo = 'guardar_ficha' and huella is not null",
      [g.negocioId],
    );
    expect(huellas).toHaveLength(0);
  });

  it("RF-TAL-16: guardar la ficha por primera vez mientras se borra la dirección: la frase no queda", async () => {
    const g = await negocio(e);
    const f = await ficha(g);
    expect(f.version).toBe(0);
    expect((await post(g, "/api/talento/olvidarme", { opId: crypto.randomUUID() })).status).toBe(
      200,
    );
    const candado = await e.b.dueno.reserve();
    await candado`begin`;
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${g.negocioId}`}, 0))`;
    const olvidado = olvidarLocales(g);
    await e.esperarEsperas(1);
    const guardado = guardar(g, f, { frase: "Somos la familia Quispe." });
    await e.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [o, s] = await Promise.all([olvidado, guardado]);
    expect(o.status, await o.clone().text()).toBe(200);
    const [fila] = await e.dueno<{ frase: string | null }>(
      "select frase from empleo.ficha_del_negocio where tenant_id = $1",
      [g.negocioId],
    );
    expect({ guardar: s.status, frase: fila?.frase ?? null }).toEqual({
      guardar: 422,
      frase: null,
    });
  });

  // La última: deja un primer aviso sin aprobar, que las demás se encontrarían en la cola.
  it("RF-TAL-06: guardar mientras el equipo abre el primer aviso: nunca se aprueba una frase que no se le mostró", async () => {
    const g = await negocio(e);
    expect((await guardar(g, await ficha(g), { frase: "La que se mostró." })).status).toBe(200);
    const { id: aviso } = await avisoEnviado(g);
    await e.dueno(
      "update nucleo.empresa set razon_social = 'EMPRESA SAC', razon_social_mirada_en = now() where tenant_id = $1",
      [g.negocioId],
    );
    const [fila] = await e.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1",
      [aviso],
    );
    const n = await equipo(e);
    const f = await ficha(g);
    const ruta = `/api/equipo/talento/revisiones/${fila?.id}`;

    const pausa = await pausarAlEquipoAlLeerLaFicha(g);
    const lectura = n.pedir(ruta);
    await pausa.llego();
    const guardado = await guardar(g, f, { frase: "La que nadie leyó." });
    await pausa.soltar();
    expect(guardado.status, await guardado.clone().text()).toBe(200);
    const caso = (await (await lectura).json()) as Caso;

    const r = await n.pedir(`${ruta}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "aprobar", huellaDeLaFicha: caso.huellaDeLaFicha }),
    });
    const [publico] = await e.dueno<{ frase: string | null }>(
      "select frase from empleo.aviso_publicado where id = $1",
      [aviso],
    );
    // O leyó la nueva, o al aprobar tiene que volver a leer.
    expect({ aprobar: r.status, alPublico: publico?.frase ?? null }).toEqual(
      r.status === 409
        ? { aprobar: 409, alPublico: null }
        : { aprobar: 200, alPublico: caso.frase },
    );
  });
});
