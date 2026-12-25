// RF-NEG-15 («Estrenar el segundo paso», T14): la ruta del primer código revisa
// el código con la app que confirma. Toma el candado de la app antes de leerla:
// si otra sesión la está reemplazando, espera y lee la que quedó. En la imagen
// de Supabase, con el orden forzado: el reemplazo se detiene antes de confirmar
// y la ruta tiene que quedar esperando.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { entrar, problema } from "../postulaciones-apoyo.ts";
import { transaccionDetenida } from "./pausa.ts";
import type { BaseDeSupabase } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let talento: TalentoEnSupabase;
let b: BaseDeSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  talento = await talentoEnSupabase(google);
  b = talento.b;
}, 180_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await talento?.cerrar();
  await google?.cerrar();
});

const comoDueno = <T>(sql: string, p: unknown[] = []): Promise<T[]> =>
  b.dueno.unsafe(sql, p as never[]) as unknown as Promise<T[]>;

/** Espera a que una conexión del servidor de prueba quede detrás de un candado consultivo. */
async function quedaEsperando(p: Promise<unknown>): Promise<void> {
  let termino = false;
  const fin = () => {
    termino = true;
  };
  void p.then(fin, fin);
  for (let i = 0; i < 400; i++) {
    if (termino) throw new Error("La ruta terminó sin esperar: no hubo carrera");
    const [f] = await comoDueno<{ n: number }>(
      "select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and wait_event = 'advisory' and usename = 'prueba_servidor'",
    );
    if ((f?.n ?? 0) > 0) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("La ruta no quedó esperando un candado");
}

describe("RF-NEG-15: dos apps a la vez en la misma cuenta, por la ruta", () => {
  it("RF-NEG-15: un código de la app que otra sesión acaba de reemplazar no confirma la nueva", async () => {
    const p = await entrar(talento);
    const preparar = async () => {
      const r = await p.n.pedir("/api/cuenta/segundo-paso/app", { method: "POST" });
      expect(r.status).toBe(201);
      const { direccion } = (await r.json()) as { direccion: string };
      const [f] = await comoDueno<{ clave: string }>(
        "select secreto_cifrado as clave from control.segundo_paso where cuenta_id = $1 and estado = 'activo'",
        [p.cuenta],
      );
      const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
      return { clave: f?.clave ?? "", codigo: codigoDelPaso(secreto, pasoDe(Date.now())) };
    };
    const nueva = await preparar();
    const vieja = await preparar();
    // Otra sesión la reemplaza: tiene el candado de la app y todavía no confirma.
    const reemplazo = transaccionDetenida(b.dueno, async (t) => {
      await t.unsafe("select pg_advisory_xact_lock(hashtextextended('segundo_paso|' || $1, 0))", [
        p.cuenta,
      ]);
      await t.unsafe(
        "select identidad.quitar_la_app(s.id, 'administrador') from control.segundo_paso s where s.cuenta_id = $1 and s.estado = 'activo'",
        [p.cuenta],
      );
      await t.unsafe(
        "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado) values (gen_random_uuid(), $1, $2)",
        [p.cuenta, nueva.clave],
      );
    });
    let dando: Promise<Response> = Promise.resolve(new Response());
    try {
      await reemplazo.llego;
      dando = p.n.pedir("/api/cuenta/segundo-paso", {
        method: "POST",
        body: JSON.stringify({ codigo: vieja.codigo }),
      });
      await quedaEsperando(dando);
    } finally {
      reemplazo.seguir();
    }
    await reemplazo.p;
    const r = await dando;
    expect(r.status, await r.clone().text()).toBe(400);
    expect((await problema(r)).clave).toBe("identidad.errores.codigo_no_vale");
    const vivas = await comoDueno(
      "select confirmada_en is not null as confirmada from control.segundo_paso where cuenta_id = $1 and estado = 'activo'",
      [p.cuenta],
    );
    expect([...vivas]).toEqual([{ confirmada: false }]);
  });
});
