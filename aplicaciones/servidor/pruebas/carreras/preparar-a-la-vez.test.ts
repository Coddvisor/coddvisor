// RNF-PRO-05 (R9, T41): dos preparaciones a la vez sobre la base de
// Talento (claves, llave del portero, cuentas), y la persona que entra en el
// mismo instante. Imagen de Supabase 17 con el «postgres» que no es
// superusuario; el contenedor se tira al terminar.
//
// Correr: cd aplicaciones/servidor && pnpm vitest run pruebas/carreras/preparar-a-la-vez.test.ts
import postgres from "postgres";
import type { StartedTestContainer } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abrirConexion, ejecutorDe } from "../../src/conexion-de-talento.ts";
import { migrarTalento } from "../../src/migrar-talento.ts";
import { prepararClaves, prepararCuentas, ROLES_DE_ENTRADA } from "../../src/preparar-talento.ts";
import { arrancarSupabase, conPuertaAntesDeAplicar, puertaQueSeRinde } from "./a-la-vez-apoyo.ts";
import { conectar } from "./supabase.ts";

let contenedor: StartedTestContainer;
let conexion: string;
let dueno: postgres.Sql;

beforeAll(async () => {
  const { contenedor: c, base } = await arrancarSupabase();
  contenedor = c;
  conexion = `postgres://postgres:postgres@${base}?sslmode=disable`;
  dueno = await conectar(`postgres://supabase_admin:postgres@${base}`);
  await migrarTalento({ conexion, ensayo: true, soloMirar: false }, () => {});
}, 400_000);

afterAll(async () => {
  await dueno?.end();
  await contenedor?.stop();
});

async function conElQueMigra<T>(fn: (e: ReturnType<typeof ejecutorDe>) => Promise<T>): Promise<T> {
  const sql = await abrirConexion({ conexion, ensayo: true });
  try {
    return await fn(ejecutorDe(sql));
  } finally {
    await sql.end();
  }
}

const llavesVigentes = async () =>
  Number(
    (
      await dueno.unsafe<{ n: number }[]>(
        "select count(*)::int as n from control.llave_del_portero where estado = 'activo' and sistema_codigo = 'talento' and vigente_hasta is null",
      )
    )[0]?.n,
  );

const rolesDeEntrada = async () =>
  (
    await dueno.unsafe<{ rolname: string }[]>(
      "select rolname from pg_roles where rolname like 'coddvisor_entrada_%' order by 1",
    )
  ).map((r) => r.rolname);

async function quitarRoles() {
  for (const { rol, toma } of ROLES_DE_ENTRADA) {
    await dueno.unsafe(`revoke ${toma} from ${rol}`).catch(() => {});
    await dueno.unsafe(`drop role if exists ${rol}`);
  }
}

const msg = (r: PromiseSettledResult<unknown>) =>
  r.status === "rejected" ? String((r.reason as Error).message).split("\n")[0] : "ok";

const opciones = (
  guardar: (s: Record<string, string>) => Promise<void>,
  modo: "crear" | "rotar",
) => ({
  modo,
  conexion,
  proyecto: undefined,
  cifrado: "require" as const,
  guardarSecretos: guardar,
});

describe("RNF-PRO-05: dos prepararClaves a la vez se esperan una a la otra", () => {
  // La preparación toma un candado de la base de punta a punta (desde leer lo que
  // hay hasta guardar en Supabase): la segunda corrida espera a la primera y ve
  // lo que dejó. Sin él, dos «crear» sumaban dos llaves, la perdedora de los
  // roles reventaba con un error de catálogo, dos «rotar» chocaban con «tuple
  // concurrently updated», y una rotación que guardaba tarde dejaba en las
  // funciones una clave que la base ya no aceptaba.
  const dos = (modo: "crear" | "rotar", guardar: () => Promise<void> = async () => {}) =>
    Promise.allSettled([
      conElQueMigra((e) => prepararClaves(e, opciones(guardar, modo), () => {})),
      conElQueMigra((e) => prepararClaves(e, opciones(guardar, modo), () => {})),
    ]);

  it("crear, con los roles ya hechos y sin llave vigente: queda una llave, no dos", async () => {
    for (const { rol, toma } of ROLES_DE_ENTRADA)
      await dueno.unsafe(
        `create role ${rol} login nosuperuser nobypassrls nocreatedb nocreaterole noreplication inherit; grant ${toma} to ${rol}`,
      );
    expect(await llavesVigentes()).toBe(0);
    expect((await dos("crear")).map(msg)).toEqual(["ok", "ok"]);
    expect(await llavesVigentes()).toBe(1);
  }, 120_000);

  it("crear, sin roles: las dos terminan bien y quedan tres roles", async () => {
    await quitarRoles();
    expect(await rolesDeEntrada()).toEqual([]);
    expect((await dos("crear")).map(msg)).toEqual(["ok", "ok"]);
    expect(await rolesDeEntrada()).toHaveLength(3);
  }, 120_000);

  it("rotar, las dos a la vez: terminan bien", async () => {
    expect((await dos("rotar")).map(msg)).toEqual(["ok", "ok"]);
  }, 120_000);

  it("rotar, con un guardado lento: lo que queda guardado en las funciones es lo que la base acepta", async () => {
    // A confirma en la base y tarda en guardar en Supabase (la CLI tarda). B llega
    // mientras tanto: espera a que A termine de guardar, y rota después. Lo último
    // que se guarda es lo último que puso la base.
    const guardados: string[] = [];
    const guardar = (demora: number) => async (s: Record<string, string>) => {
      await new Promise((r) => setTimeout(r, demora));
      guardados.push(s.BASE_DE_DATOS_URL as string);
    };
    const a = conElQueMigra((e) => prepararClaves(e, opciones(guardar(1500), "rotar"), () => {}));
    await new Promise((r) => setTimeout(r, 400));
    const b = conElQueMigra((e) => prepararClaves(e, opciones(guardar(0), "rotar"), () => {}));
    expect((await Promise.allSettled([a, b])).map(msg)).toEqual(["ok", "ok"]);
    expect(guardados).toHaveLength(2);
    const sql = postgres(guardados[guardados.length - 1] as string, {
      prepare: false,
      max: 1,
      onnotice: () => {},
      connect_timeout: 5,
    });
    try {
      const [q] = await sql`select current_user as u`;
      expect(q?.u).toBe("coddvisor_entrada_servidor");
    } finally {
      await sql.end().catch(() => {});
    }
  }, 120_000);
});

describe("RNF-PRO-05: dos prepararCuentas a la vez, y la persona que entra", () => {
  const correo = (n: string) => `${n}@example.com`;
  const lugaresDe = async (c: string) =>
    (
      await dueno.unsafe<{ rol: string; abierto: boolean }[]>(
        `select e.rol_del_equipo as rol, e.vigente_hasta is null as abierto
           from control.equipo_coddvisor e join control.cuenta u on u.id = e.cuenta_id
          where u.correo = $1 order by e.vigente_desde`,
        [c],
      )
    ).map((l) => ({ ...l }));
  const cambiosDe = async (c: string) =>
    (
      await dueno.unsafe<{ tipo: string }[]>(
        "select h.tipo from control.cambio_del_equipo h join control.cuenta u on u.id = h.cuenta_id where u.correo = $1 order by h.creado_en",
        [c],
      )
    ).map((l) => l.tipo);

  it("lo que cuentan las dos corridas suma lo que de verdad se invitó (no el doble)", async () => {
    const lista = [correo("ana"), correo("luis"), correo("rosa")];
    const p = puertaQueSeRinde(2, 3_000);
    const informes: string[][] = [[], []];
    const res = await Promise.all(
      [0, 1].map((i) =>
        conElQueMigra((e) =>
          prepararCuentas(conPuertaAntesDeAplicar(e, p), { invitadas: lista }, (l) =>
            informes[i]?.push(l),
          ),
        ),
      ),
    );
    const [n] = await dueno.unsafe<{ n: number }[]>(
      "select count(*)::int as n from control.alta_permitida where correo = any($1)",
      [lista],
    );
    expect(n?.n).toBe(3); // sin duplicados: se cumple
    expect(res[0]!.nuevas + res[1]!.nuevas, "dos corridas dicen «3 nuevas» cada una").toBe(3);
  }, 60_000);

  it("la persona entra entre la lectura y la escritura: la corrida dice que quedó atendida, no que espera", async () => {
    const c = correo("cola");
    // Invitada, todavía sin cuenta.
    await conElQueMigra((e) => prepararCuentas(e, { invitadas: [], cola: c }, () => {}));
    const dicho: string[] = [];
    const r = await conElQueMigra((e) =>
      prepararCuentas(
        {
          consultar: (s, params) => e.consultar(s, params),
          async aplicar(guion) {
            // La persona entra con Google justo ahora, antes de que el guion corra.
            await dueno.unsafe(
              "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (gen_random_uuid(), 'Persona de Prueba', $1, true)",
              [c],
            );
            return e.aplicar(guion);
          },
        },
        { invitadas: [], cola: c },
        (l) => dicho.push(l),
      ),
    );
    const [lugar] = await dueno.unsafe<{ n: number }[]>(
      "select count(*)::int as n from control.equipo_coddvisor e join control.cuenta u on u.id = e.cuenta_id where u.correo = $1 and e.vigente_hasta is null",
      [c],
    );
    expect(lugar?.n, "el lugar sí quedó (una sola fila)").toBe(1);
    expect(r.cola, `dijo: ${dicho.join(" / ")}`).toBe("atendida");
  }, 60_000);

  // R44, T18 (RF-TAL-06, RF-TAL-52): quien administra. Dos corridas a la vez no
  // abren dos lugares ni lo anotan dos veces.
  it("RF-TAL-06: dos corridas nombran a la misma persona a la vez: un solo lugar abierto y un solo cambio anotado", async () => {
    const c = correo("administra");
    await conElQueMigra((e) => prepararCuentas(e, { invitadas: [c] }, () => {}));
    await dueno.unsafe(
      "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (gen_random_uuid(), 'Persona de Prueba', $1, true)",
      [c],
    );
    await conElQueMigra((e) => prepararCuentas(e, { invitadas: [], cola: c }, () => {}));
    const p = puertaQueSeRinde(2, 3_000);
    const res = await Promise.all(
      [0, 1].map(() =>
        conElQueMigra((e) =>
          prepararCuentas(
            conPuertaAntesDeAplicar(e, p),
            { invitadas: [], administra: c, cola: c },
            () => {},
          ),
        ),
      ),
    );
    expect(res.map((r) => r.administra).sort()).toEqual(["nombrada", "ya"]);
    expect(await lugaresDe(c)).toEqual([
      { rol: "revisor", abierto: false },
      { rol: "administrador", abierto: true },
    ]);
    expect(await cambiosDe(c)).toEqual(["rol_cambiado"]);
  }, 60_000);

  it("RF-TAL-06: la persona entra justo antes de escribir: su lugar y lo anotado van juntos", async () => {
    const c = correo("entra-a-administrar");
    await conElQueMigra((e) => prepararCuentas(e, { invitadas: [], administra: c }, () => {}));
    const r = await conElQueMigra((e) =>
      prepararCuentas(
        {
          consultar: (s, params) => e.consultar(s, params),
          async aplicar(guion) {
            await dueno.unsafe(
              "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (gen_random_uuid(), 'Persona de Prueba', $1, true)",
              [c],
            );
            return e.aplicar(guion);
          },
        },
        { invitadas: [], administra: c },
        () => {},
      ),
    );
    expect(r.administra).toBe("nombrada");
    expect(await lugaresDe(c)).toEqual([{ rol: "administrador", abierto: true }]);
    expect(await cambiosDe(c)).toEqual(["acceso_dado"]);
  }, 60_000);

  it("RF-TAL-06: si otra puerta le cierra el lugar mientras el flujo espera, lo anotado dice lo que había al escribir", async () => {
    const c = correo("se-cruza");
    await conElQueMigra((e) => prepararCuentas(e, { invitadas: [c] }, () => {}));
    await dueno.unsafe(
      "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (gen_random_uuid(), 'Persona de Prueba', $1, true)",
      [c],
    );
    await conElQueMigra((e) => prepararCuentas(e, { invitadas: [], cola: c }, () => {}));
    // Otra sesión tiene el candado del lugar de esa persona y lo cierra.
    let soltar: () => void = () => {};
    const espera = new Promise<void>((r) => {
      soltar = r;
    });
    const otra = dueno.begin(async (tx) => {
      await tx.unsafe(
        "update control.equipo_coddvisor set vigente_hasta = clock_timestamp() where vigente_hasta is null and cuenta_id = (select id from control.cuenta where correo = $1)",
        [c],
      );
      await espera;
    });
    const nombrar = conElQueMigra((e) =>
      prepararCuentas(e, { invitadas: [], administra: c }, () => {}),
    );
    await new Promise((r) => setTimeout(r, 800));
    soltar();
    await otra;
    expect((await nombrar).administra).toBe("nombrada");
    expect(await lugaresDe(c)).toEqual([
      { rol: "revisor", abierto: false },
      { rol: "administrador", abierto: true },
    ]);
    expect(await cambiosDe(c)).toEqual(["acceso_dado"]);
  }, 60_000);

  // Olvidar toma el candado de la persona (empleo.trabar_persona), y no olvida a
  // quien es del equipo (CV072). Darle un lugar toma el mismo, para no dárselo a
  // una cuenta que se está olvidando.
  it.each(["administra", "cola"] as const)(
    "RF-TAL-16: si la persona se olvida en ese instante, no queda con un lugar en el equipo (%s)",
    async (quien) => {
      const c = correo(`se-olvida-${quien}`);
      await conElQueMigra((e) => prepararCuentas(e, { invitadas: [c] }, () => {}));
      const [persona] = await dueno.unsafe<{ id: string }[]>(
        "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (gen_random_uuid(), 'Persona de Prueba', $1, true) returning id",
        [c],
      );
      const id = persona?.id as string;
      let soltar: () => void = () => {};
      const espera = new Promise<void>((r) => {
        soltar = r;
      });
      let olvidada: () => void = () => {};
      const yaOlvidada = new Promise<void>((r) => {
        olvidada = r;
      });
      const olvidar = dueno.begin(async (tx) => {
        await tx.unsafe("select empleo.trabar_persona($1)", [id]);
        await tx.unsafe("select identidad.olvidar_cuenta($1)", [id]);
        olvidada();
        await espera;
      });
      await yaOlvidada;
      const dar = conElQueMigra((e) => prepararCuentas(e, { invitadas: [], [quien]: c }, () => {}));
      await new Promise((r) => setTimeout(r, 800));
      soltar();
      await olvidar;
      await dar;
      const [l] = await dueno.unsafe<{ n: number }[]>(
        "select count(*)::int as n from control.equipo_coddvisor where cuenta_id = $1",
        [id],
      );
      expect(l?.n).toBe(0);
    },
    60_000,
  );
});
