// RF-TAL-28: la sesión de la app del teléfono mientras se olvida a su dueña.
// Olvidar promete cerrarlas siempre, también las de quien es o fue integrante de
// un negocio, y una sesión que otra conexión está creando no se ve hasta que
// confirma: entrar con la app y olvidar van en fila, con el candado de las
// sesiones de la cuenta. Y olvidar escribe sus sesiones en una sola pasada: con
// dos se trababa en círculo con «salir de todas». En la imagen de Supabase
// (PostgreSQL 17, la de la base real), con los roles de la aplicación y de Better
// Auth, y con el orden forzado: sin la protección fallan siempre. (Revisión
// adversaria de R16, T7 y T8.)
import { cuentaDePrueba } from "@coddvisor/base/pruebas";
import {
  integrante,
  LLAVE,
  negocioNuevo,
  resumen,
  sembrarTalento,
} from "@coddvisor/base/pruebas/talento";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseComoPglite, baseComoPglite } from "./base-como-pglite.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

let b: BaseDeSupabase;
let datos: BaseComoPglite;
let auth: postgres.Sql; // Better Auth: crea, renueva y cierra las sesiones.
let app: postgres.Sql; // El servidor: olvida a la persona.

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  datos = baseComoPglite(b.base);
  await sembrarTalento(datos.db);
  auth = await conectar(`postgres://prueba_autenticacion:prueba@${b.base}`);
  app = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
}, 300_000);

afterAll(async () => {
  await auth?.end();
  await app?.end();
  await datos?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

/** Quien es integrante conserva su cuenta al olvidarse; quien no, la pierde. */
const CUENTAS = {
  integrante: async () => integrante(datos.db, await negocioNuevo(datos.db), "dueno"),
  "persona sin negocio": () => cuentaDePrueba(datos.db),
};
const QUIENES = Object.keys(CUENTAS) as (keyof typeof CUENTAS)[];

/** Una conexión para una sola transacción, con su pid para ver si espera. */
interface Conexion {
  sql: postgres.ReservedSql;
  pid: number;
}

async function conConexiones<T, S extends postgres.Sql[]>(
  de: [...S],
  fn: (...c: { [K in keyof S]: Conexion }) => Promise<T>,
): Promise<T> {
  const abiertas: Conexion[] = [];
  try {
    for (const s of de) {
      const sql = await s.reserve();
      const [f] = await sql.unsafe<{ pid: number }[]>("select pg_backend_pid() as pid");
      abiertas.push({ sql, pid: f?.pid as number });
    }
    return await fn(...(abiertas as { [K in keyof S]: Conexion }));
  } finally {
    for (const c of abiertas) {
      await c.sql.unsafe("rollback").catch(() => {});
      c.sql.release();
    }
  }
}

/** El código con que falla, o null. Nunca se rechaza, para poder esperarla después. */
const codigoDe = (p: Promise<unknown>): Promise<string | null> =>
  p.then(
    () => null,
    (e: { code?: string; message?: string }) => e.code ?? e.message ?? "error",
  );

/** Vuelve cuando la operación terminó, o cuando su conexión quedó esperando un candado. */
async function terminaOEspera(c: Conexion, p: Promise<unknown>): Promise<"terminó" | "espera"> {
  let termino = false;
  void p.then(() => {
    termino = true;
  });
  for (let i = 0; i < 2000; i++) {
    if (termino) return "terminó";
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where pid = ${c.pid} and state = 'active' and wait_event_type = 'Lock'`;
    if (f?.n === 1) return "espera";
    await new Promise((r) => setTimeout(r, 5));
  }
  throw new Error("Ni terminó ni quedó esperando");
}

/** Crea una sesión como Better Auth. Devuelve su id. */
async function nacer(
  c: postgres.Sql | postgres.ReservedSql,
  cuenta: string,
  medio: "web" | "app",
  { dias = 90, agente = "Un teléfono" as string | null, id = crypto.randomUUID() } = {},
): Promise<string> {
  await c.unsafe(
    `insert into control.sesion (id, cuenta_id, token_resumido, vence_en, agente, medio)
     values ($1, $2, $3, now() + make_interval(days => $4), $5, $6)`,
    [id, cuenta, resumen(id), dias, agente, medio],
  );
  return id;
}

/** Abre a la persona como el servidor y la olvida, sin confirmar. Da el código, o null si pudo. */
async function empezarAOlvidar(c: Conexion, cuenta: string): Promise<string | null> {
  await c.sql.unsafe("begin");
  const [r] = await c.sql.unsafe("select portero.abrir_persona($1, $2) as ok", [LLAVE, cuenta]);
  expect(r?.ok, "el portero no abrió a la persona").toBe(true);
  return codigoDe(c.sql.unsafe("select empleo.olvidar_persona($1)", [crypto.randomUUID()]));
}

const sesionDe = async (id: string) =>
  (
    await b.dueno<{ estado: string; agente: string | null }[]>`
      select estado, agente from control.sesion where id = ${id}`
  )[0];

const CERRADA = { estado: "eliminado", agente: null };

describe("RF-TAL-28: entrar con la app y olvidar a la vez", () => {
  for (const quien of QUIENES)
    it(`RF-TAL-28: la que estaba entrando cuando se la olvidó queda cerrada y sin su aparato (${quien})`, async () => {
      const cuenta = await CUENTAS[quien]();
      const id = await conConexiones([auth, app], async (entra, olvida) => {
        await entra.sql.unsafe("begin");
        const nueva = await nacer(entra.sql, cuenta, "app");
        const olvido = empezarAOlvidar(olvida, cuenta);
        // Entrar todavía no confirmó: olvidar no la ve, y tiene que esperarla.
        expect(await terminaOEspera(olvida, olvido)).toBe("espera");
        await entra.sql.unsafe("commit");
        expect(await olvido).toBeNull();
        await olvida.sql.unsafe("commit");
        return nueva;
      });
      expect(await sesionDe(id)).toEqual(CERRADA);
    });

  it("RF-TAL-28: quien entra con la app mientras se olvida su cuenta espera, y no entra (CV058)", async () => {
    const cuenta = await CUENTAS["persona sin negocio"]();
    const id = crypto.randomUUID();
    await conConexiones([auth, app], async (entra, olvida) => {
      expect(await empezarAOlvidar(olvida, cuenta)).toBeNull();
      const entrada = codigoDe(nacer(entra.sql, cuenta, "app", { id }));
      expect(await terminaOEspera(entra, entrada)).toBe("espera");
      await olvida.sql.unsafe("commit");
      expect(await entrada).toBe("CV058");
    });
    expect(await sesionDe(id)).toBeUndefined();
  });

  it("RF-TAL-28: una integrante conserva su cuenta: si entra mientras se la olvida, espera y es una entrada nueva", async () => {
    const cuenta = await CUENTAS.integrante();
    const vieja = await nacer(auth, cuenta, "app");
    const id = crypto.randomUUID();
    await conConexiones([auth, app], async (entra, olvida) => {
      expect(await empezarAOlvidar(olvida, cuenta)).toBeNull();
      const entrada = codigoDe(nacer(entra.sql, cuenta, "app", { id }));
      expect(await terminaOEspera(entra, entrada)).toBe("espera");
      await olvida.sql.unsafe("commit");
      expect(await entrada).toBeNull();
    });
    expect(await sesionDe(vieja)).toEqual(CERRADA);
    expect((await sesionDe(id))?.estado).toBe("activo");
  });
});

describe("RF-TAL-28: usar la app y olvidar a la vez", () => {
  // Como el adaptador de Better Auth: solo una que no está eliminada.
  const RENOVAR =
    "update control.sesion set vence_en = now() + interval '80 days' where id = $1 and estado <> 'eliminado'";

  for (const quien of QUIENES) {
    it(`RF-TAL-28: la que se estaba renovando queda cerrada (${quien})`, async () => {
      const cuenta = await CUENTAS[quien]();
      const id = await nacer(auth, cuenta, "app");
      await conConexiones([auth, app], async (usa, olvida) => {
        await usa.sql.unsafe("begin");
        await usa.sql.unsafe(RENOVAR, [id]);
        const olvido = empezarAOlvidar(olvida, cuenta);
        expect(await terminaOEspera(olvida, olvido)).toBe("espera");
        await usa.sql.unsafe("commit");
        expect(await olvido).toBeNull();
        await olvida.sql.unsafe("commit");
      });
      expect(await sesionDe(id)).toEqual(CERRADA);
    });

    it(`RF-TAL-28: renovarla mientras se la olvida no la vuelve a abrir (${quien})`, async () => {
      const cuenta = await CUENTAS[quien]();
      const id = await nacer(auth, cuenta, "app");
      await conConexiones([auth, app], async (usa, olvida) => {
        expect(await empezarAOlvidar(olvida, cuenta)).toBeNull();
        const uso = codigoDe(usa.sql.unsafe(RENOVAR, [id]));
        expect(await terminaOEspera(usa, uso)).toBe("espera");
        await olvida.sql.unsafe("commit");
        expect(await uso).toBeNull();
      });
      expect(await sesionDe(id)).toEqual(CERRADA);
    });
  }
});

// Falta un caso, que ya existe en la web: si la base recorre las sesiones en un
// orden para olvidar y en otro para «salir de todas», las dos todavía se traban y
// una se deshace entera. Se cierra cuando «salir de todas» tome el candado de las
// sesiones de la cuenta, en el adaptador de la entrada.
describe("RF-TAL-28: olvidar pasa una sola vez por las sesiones, y «salir de todas» en el mismo orden no se traba con ella (40P01)", () => {
  /** Cierra todas las de la cuenta, como Better Auth, en el orden en que vencen. Sin confirmar. */
  async function empezarASalirDeTodas(c: Conexion, cuenta: string): Promise<string | null> {
    await c.sql.unsafe("begin");
    // Por el índice de las vigentes, como con muchas filas.
    await c.sql.unsafe("set local enable_seqscan = off");
    await c.sql.unsafe("set local enable_bitmapscan = off");
    return codigoDe(
      c.sql.unsafe(
        "update control.sesion set estado = 'eliminado' where cuenta_id = $1 and estado <> 'eliminado'",
        [cuenta],
      ),
    );
  }

  /** Espera a la operación y confirma, o deshace si falló. Devuelve su código. */
  async function terminar(c: Conexion, p: Promise<string | null>) {
    const codigo = await p;
    await c.sql.unsafe(codigo ? "rollback" : "commit");
    return codigo;
  }

  it("RF-TAL-28: aunque nazca una de la app mientras olvidar corre", async () => {
    const cuenta = await CUENTAS.integrante();
    await conConexiones([b.dueno, auth, app, auth], async (freno, entra, olvida, sale) => {
      // La que nace empezó su transacción antes que las otras: va primera por
      // los dos índices de la cuenta, use el que use la base.
      await entra.sql.unsafe("begin");
      await entra.sql.unsafe("select now()");
      await nacer(auth, cuenta, "web", { dias: 30 });
      const frenada = await nacer(auth, cuenta, "web", { dias: 40 });
      // Olvidar ya trabó la primera y se queda en la segunda.
      await freno.sql.unsafe("begin");
      await freno.sql.unsafe("select 1 from control.sesion where id = $1 for update", [frenada]);
      const olvido = empezarAOlvidar(olvida, cuenta);
      expect(await terminaOEspera(olvida, olvido)).toBe("espera");
      const entrada = codigoDe(nacer(entra.sql, cuenta, "app", { dias: 10 }));
      const nacio = await terminaOEspera(entra, entrada);
      if (nacio === "terminó") await entra.sql.unsafe("commit");
      const salida = empezarASalirDeTodas(sale, cuenta);
      expect(await terminaOEspera(sale, salida)).toBe("espera");
      await freno.sql.unsafe("commit");
      const [alOlvidar, alSalir] = await Promise.all([
        terminar(olvida, olvido),
        terminar(sale, salida),
      ]);
      expect({ alOlvidar, alSalir }).toEqual({ alOlvidar: null, alSalir: null });
      expect(await entrada).toBeNull();
    });
  });

  it("RF-TAL-28: aunque una de la app no haya guardado su aparato", async () => {
    const cuenta = await CUENTAS.integrante();
    const deLaApp = await nacer(auth, cuenta, "app", { dias: 10, agente: null });
    const frenada = await nacer(auth, cuenta, "web", { dias: 20, agente: null });
    await nacer(auth, cuenta, "web", { dias: 30 });
    await conConexiones([b.dueno, auth, app], async (freno, sale, olvida) => {
      // Salir de todas ya trabó la de la app y se queda en la segunda.
      await freno.sql.unsafe("begin");
      await freno.sql.unsafe("select 1 from control.sesion where id = $1 for update", [frenada]);
      const salida = empezarASalirDeTodas(sale, cuenta);
      expect(await terminaOEspera(sale, salida)).toBe("espera");
      // Olvidar no puede tener ya la tercera y pedir después la de la app.
      const olvido = empezarAOlvidar(olvida, cuenta);
      expect(await terminaOEspera(olvida, olvido)).toBe("espera");
      await freno.sql.unsafe("commit");
      const [alOlvidar, alSalir] = await Promise.all([
        terminar(olvida, olvido),
        terminar(sale, salida),
      ]);
      expect({ alOlvidar, alSalir }).toEqual({ alOlvidar: null, alSalir: null });
    });
    expect(await sesionDe(deLaApp)).toEqual({ estado: "eliminado", agente: null });
  });
});
