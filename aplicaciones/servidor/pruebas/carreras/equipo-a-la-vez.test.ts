// La lista del equipo de Coddvisor, dos cosas a la vez (RF-TAL-52; R44 de Talento,
// T16 y T17), en la imagen de Supabase y por las puertas de la base, como las llama
// el servidor. Vale una, entera, y la otra lee lo que quedó: nunca una invitación en
// dos situaciones, nunca dos lugares, nunca una más que el tope, y ninguna traba.
//
// Las dos órdenes salen a la vez por dos conexiones, cien vueltas por pareja. Las dos
// primeras vueltas van con una bien antes que la otra, para que cada desenlace ocurra
// seguro; las demás, a pocos milisegundos, donde está la carrera.
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ejecutorDe } from "../../src/conexion-de-talento.ts";
import { prepararCuentas } from "../../src/preparar-talento.ts";
import { entornoDePrueba, resumen } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const VUELTAS = 100;
const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;

let b: BaseDeSupabase;
let una: postgres.Sql;
let otra: postgres.Sql;
let flujo: postgres.Sql;
let marta: Equipo;
let ana: Equipo;

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  una = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  otra = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  flujo = await conectar(`postgres://postgres:postgres@${b.base}`);
  // Encendida, como lo hará la solicitud 4, y con un tope que aquí no estorba.
  await b.dueno`insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
    values ('administrador', 'sumar_al_equipo', now() - interval '1 hour')`;
  await tope(1_000_000);
  marta = await delEquipo("administrador");
  ana = await delEquipo("administrador");
}, 300_000);
afterAll(async () => {
  await una?.end();
  await otra?.end();
  await flujo?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

const tope = (n: number) =>
  b.dueno`update identidad.regla set valor = ${n} where clave = 'identidad.invitaciones_al_equipo_por_dia'`;

interface Equipo {
  readonly cuenta: string;
  readonly sesion: string;
  readonly correo: string;
}
type Tx = postgres.TransactionSql;

/** El código de error de la base, con su detalle si lo trae, o «hecho». Una traba (40P01) sale como cualquier otro. */
const comoTermino = (p: Promise<unknown>): Promise<string> =>
  p.then(
    () => "hecho",
    (e: unknown) => {
      const { code, detail } = e as { code?: string; detail?: string };
      return code === "CV467" ? `CV467 ${detail}` : (code ?? String(e));
    },
  );
const correoNuevo = () => `persona-${crypto.randomUUID()}@example.com`;

/** Una persona que entró con Google, con su app y su código de esta sesión; su cuenta nace con un alta aparte. */
async function persona(correo = correoNuevo()): Promise<Equipo> {
  const cuenta = crypto.randomUUID();
  const sesion = crypto.randomUUID();
  await b.dueno.begin(async (t) => {
    await t`insert into control.alta_permitida (id, correo, vigente_desde) values (gen_random_uuid(), ${correo}, now() - interval '1 minute')`;
    await t`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (${cuenta}, 'Persona de prueba', ${correo}, true)`;
    await t`insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values (${sesion}, ${cuenta}, ${resumen(sesion)}, now() + interval '7 days', 'google')`;
    await t`insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
      values (gen_random_uuid(), ${cuenta}, 'cifrado', 'activo', 1, now() - interval '30 days', now() - interval '28 days', now() - interval '21 days')`;
    await t`insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), ${cuenta}, ${sesion}, now() + interval '1 hour')`;
  });
  return { cuenta, sesion, correo };
}
/** Alguien del piso, con ese rol. */
async function delEquipo(rol: string): Promise<Equipo> {
  const p = await persona();
  await b.dueno`insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
    values (gen_random_uuid(), ${p.cuenta}, ${rol}, now() - interval '1 hour', 'talento', 'piso')`;
  return p;
}

const enEquipo = <T>(sql: postgres.Sql, quien: Equipo, fn: (t: Tx) => Promise<T>) =>
  sql.begin(async (t) => {
    await t`select portero.abrir_equipo(${LLAVE}, ${quien.cuenta}, ${quien.sesion})`;
    return fn(t);
  });
const enPersona = <T>(sql: postgres.Sql, quien: Equipo, fn: (t: Tx) => Promise<T>) =>
  sql.begin(async (t) => {
    await t`select portero.abrir_persona(${LLAVE}, ${quien.cuenta})`;
    return fn(t);
  });

/** Cada código es nuevo: el servidor saca el paso del reloj, aquí solo tiene que crecer. */
let ultimoPaso = 1000;
const paso = () => ++ultimoPaso;

interface Invitacion {
  readonly id: string;
  readonly enlace: string;
}
const invitar = (
  sql: postgres.Sql,
  quien: Equipo,
  correo: string,
  { rol = "revisor", op = crypto.randomUUID() as string, p = paso() } = {},
) =>
  enEquipo(sql, quien, async (t) => {
    const [f] = await t<Invitacion[]>`
      select id, enlace from identidad.invitar_al_equipo(${op}, ${p}, ${correo}, 'Lucía', ${rol})`;
    return f as Invitacion;
  });
const cancelar = (sql: postgres.Sql, quien: Equipo, i: Invitacion) =>
  enEquipo(
    sql,
    quien,
    (t) => t`select identidad.cancelar_invitacion_al_equipo(gen_random_uuid(), ${i.id}, 1)`,
  );
const aceptar = (sql: postgres.Sql, quien: Equipo, i: Invitacion) =>
  enPersona(sql, quien, async (t) => {
    const [f] = await t<{ a: string }[]>`
      select identidad.aceptar_invitacion_al_equipo(${i.id}, ${resumen(i.enlace)}, ${quien.sesion}) as a`;
    return f?.a as string;
  });
const cambiarRol = (sql: postgres.Sql, quien: Equipo, lugar: string, rol: string) =>
  enEquipo(
    sql,
    quien,
    (t) =>
      t`select identidad.cambiar_rol_del_equipo(gen_random_uuid(), ${paso()}, ${lugar}, ${rol})`,
  );
const quitar = (sql: postgres.Sql, quien: Equipo, lugar: string) =>
  enEquipo(sql, quien, (t) => t`select identidad.quitar_del_equipo(gen_random_uuid(), ${lugar})`);
const olvidar = (sql: postgres.Sql, quien: Equipo) =>
  enPersona(sql, quien, (t) => t`select empleo.olvidar_persona(gen_random_uuid())`);

/** Cómo quedó la invitación, su alta y si la persona tiene un lugar abierto. */
async function quedo(i: Invitacion, quien?: Equipo) {
  const [f] = await b.dueno<
    { situacion: string; vacia: boolean; alta: string; lugares: number; envios: number }[]
  >`
    select i.situacion, i.correo is null and i.nombre is null as vacia, split_part(a.correo, ':', 1) as alta,
           (select count(*)::int from control.equipo_coddvisor e where e.cuenta_id = ${quien?.cuenta ?? null}
             and e.sistema = 'talento' and e.estado = 'activo' and e.vigente_hasta is null) as lugares,
           (select count(*)::int from control.envio_de_correo c where c.invitacion_id = i.id and c.situacion = 'pendiente') as envios
      from control.invitacion_al_equipo i join control.alta_permitida a on a.id = i.id where i.id = ${i.id}`;
  return f;
}
const pendientesDe = async (correo: string) =>
  Number(
    (
      await b.dueno`select count(*)::int as n from control.invitacion_al_equipo where correo = ${correo} and situacion = 'pendiente'`
    )[0]?.n,
  );

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** De qué lado cae la vuelta: las dos primeras, seguras; las demás, repartidas en ±6 ms. */
const desfase = (i: number) => (i === 0 ? 40 : i === 1 ? -40 : (i % 13) - 6);
/** Las dos a la vez, con la que toque un poco antes. */
const aLaVez = <A, B>(ms: number, a: () => Promise<A>, z: () => Promise<B>): Promise<[A, B]> =>
  Promise.all([ms > 0 ? espera(ms).then(a) : a(), ms < 0 ? espera(-ms).then(z) : z()]);

describe("R44, T16: una invitación queda en una sola situación", () => {
  it("RF-TAL-52: cien vueltas de aceptar y cancelar a la vez: vale una de las dos, entera", async () => {
    const vistos = new Set<string>();
    for (let n = 0; n < VUELTAS; n++) {
      const lucia = await persona();
      const i = await invitar(una, marta, lucia.correo);
      const [acepto, cancelo] = await aLaVez(
        desfase(n),
        () => comoTermino(aceptar(una, lucia, i)),
        () => comoTermino(cancelar(otra, ana, i)),
      );
      vistos.add(`${acepto} / ${cancelo}`);
      const gano = acepto === "hecho" ? "aceptada" : "cancelada";
      expect(await quedo(i, lucia), `vuelta ${n}: ${acepto} / ${cancelo}`).toEqual({
        situacion: gano,
        vacia: true,
        alta: gano,
        lugares: acepto === "hecho" ? 1 : 0,
        envios: 0,
      });
    }
    expect([...vistos].sort()).toEqual(["CV467 cancelada / hecho", "hecho / CV467 aceptada"]);
  });

  it("RF-TAL-52: cien vueltas de aceptar mientras vence y el trabajo la vacía: entra o venció, nunca las dos", async () => {
    const vistos = new Set<string>();
    for (let n = 0; n < VUELTAS; n++) {
      const lucia = await persona();
      const i = await invitar(una, marta, lucia.correo);
      const ms = n === 0 ? 5000 : n === 1 ? -1000 : (n % 13) + 2;
      await b.dueno`update control.invitacion_al_equipo set vence_en = clock_timestamp() + ${ms} * interval '1 millisecond' where id = ${i.id}`;
      const cuidar = () =>
        b.dueno.begin(async (t) => {
          await t`set local role coddvisor_trabajos`;
          await t`select identidad.cuidar_el_equipo(1000)`;
        });
      const [acepto, cuido] = await aLaVez(
        desfase(n % 7),
        () => comoTermino(aceptar(una, lucia, i)),
        () => espera(Math.max(0, Math.min(ms, 20))).then(() => comoTermino(cuidar())),
      );
      vistos.add(acepto);
      expect(cuido, `vuelta ${n}`).toBe("hecho");
      if (acepto !== "hecho") expect(await comoTermino(cuidar())).toBe("hecho");
      const f = await quedo(i, lucia);
      const gano = acepto === "hecho" ? "aceptada" : "vencida";
      expect(f, `vuelta ${n}: ${acepto}`).toEqual({
        situacion: gano,
        vacia: true,
        alta: gano,
        lugares: acepto === "hecho" ? 1 : 0,
        envios: 0,
      });
    }
    expect([...vistos].sort()).toEqual(["CV467 vencida", "hecho"]);
  });

  it("RF-TAL-52: cien vueltas de dos personas que invitan al mismo correo con roles distintos: queda la primera", async () => {
    const vistos = new Set<string>();
    for (let n = 0; n < VUELTAS; n++) {
      const correo = correoNuevo();
      const [a, z] = await aLaVez(
        desfase(n),
        () => comoTermino(invitar(una, marta, correo, { rol: "revisor" })),
        () => comoTermino(invitar(otra, ana, correo, { rol: "administrador" })),
      );
      vistos.add([a, z].sort().join(" / "));
      const [f] = await b.dueno<{ n: number; rol: string }[]>`
        select count(*)::int as n, min(rol_del_equipo) as rol from control.invitacion_al_equipo where correo = ${correo}`;
      expect(f, `vuelta ${n}`).toEqual({ n: 1, rol: a === "hecho" ? "revisor" : "administrador" });
    }
    expect([...vistos]).toEqual(["CV462 / hecho"]);
  });

  it("RF-TAL-52: cien vueltas del mismo pedido enviado dos veces: una invitación, un correo y el mismo enlace", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      const correo = correoNuevo();
      const pedido = { op: crypto.randomUUID() as string, p: paso() };
      const [a, z] = await aLaVez(
        desfase(n),
        () => invitar(una, marta, correo, pedido),
        () => invitar(otra, marta, correo, pedido),
      );
      expect(z, `vuelta ${n}`).toEqual(a);
      expect((await quedo(a))?.envios).toBe(1);
      expect(await pendientesDe(correo)).toBe(1);
    }
  });
});

describe("R44, T16: dos personas mueven a la misma", () => {
  /** Alguien que entró por una invitación, con su lugar. */
  async function invitada(rol = "revisor", sql = una, por = marta) {
    const p = await persona();
    return { ...p, lugar: await aceptar(sql, p, await invitar(sql, por, p.correo, { rol })) };
  }
  const lugares = async (cuenta: string) =>
    b.dueno<{ rol: string; abierto: boolean }[]>`
      select rol_del_equipo as rol, vigente_hasta is null as abierto from control.equipo_coddvisor
       where cuenta_id = ${cuenta} order by vigente_desde`;

  it("RF-TAL-52: cien vueltas de cambiar el rol y quitar a la vez: vale la primera y la otra lee que cambió", async () => {
    const vistos = new Set<string>();
    for (let n = 0; n < VUELTAS; n++) {
      const lucia = await invitada();
      const [cambio, quito] = await aLaVez(
        desfase(n),
        () => comoTermino(cambiarRol(una, marta, lucia.lugar, "administrador")),
        () => comoTermino(quitar(otra, ana, lucia.lugar)),
      );
      vistos.add(`${cambio} / ${quito}`);
      const filas = [...(await lugares(lucia.cuenta))].map((f) => ({ ...f }));
      expect(filas, `vuelta ${n}: ${cambio} / ${quito}`).toEqual(
        cambio === "hecho"
          ? [
              { rol: "revisor", abierto: false },
              { rol: "administrador", abierto: true },
            ]
          : [{ rol: "revisor", abierto: false }],
      );
    }
    expect([...vistos].sort()).toEqual(["CV466 / hecho", "hecho / CV466"]);
  });

  it("RF-TAL-52: cien vueltas de dos que se quitan una a la otra: queda una, y la otra ya no pudo", async () => {
    const vistos = new Set<string>();
    for (let n = 0; n < VUELTAS; n++) {
      const [x, y] = await Promise.all([
        invitada("administrador"),
        invitada("administrador", otra, ana),
      ]);
      const [a, z] = await aLaVez(
        desfase(n),
        () => comoTermino(quitar(una, x, y.lugar)),
        () => comoTermino(quitar(otra, y, x.lugar)),
      );
      vistos.add([a, z].sort().join(" / "));
      const abiertos = [...(await lugares(x.cuenta)), ...(await lugares(y.cuenta))].filter(
        (f) => f.abierto,
      );
      expect(abiertos, `vuelta ${n}: ${a} / ${z}`).toHaveLength(1);
    }
    expect([...vistos]).toEqual(["CV052 / hecho"]);
  });
});

describe("R44, T17: el tope, el flujo y olvidar", () => {
  it("RF-TAL-52: veinte pedidos a la vez con lugar para siete: entran siete", async () => {
    const [antes] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from control.cambio_del_equipo
       where tipo in ('invitacion_enviada', 'invitacion_reenviada') and creado_en > now() - interval '24 hours'`;
    await tope((antes?.n as number) + 7);
    const conexiones = await Promise.all(
      Array.from({ length: 20 }, () => conectar(`postgres://prueba_servidor:prueba@${b.base}`)),
    );
    try {
      const quienes = await Promise.all(conexiones.map(() => delEquipo("administrador")));
      const como = await Promise.all(
        conexiones.map((c, k) => comoTermino(invitar(c, quienes[k] as Equipo, correoNuevo()))),
      );
      expect(como.filter((x) => x === "hecho")).toHaveLength(7);
      expect(como.filter((x) => x === "CV464")).toHaveLength(13);
    } finally {
      await Promise.all(conexiones.map((c) => c.end()));
      await tope(1_000_000);
    }
  });

  it("RF-TAL-52, RF-TAL-06: cien vueltas de invitar mientras el flujo revisado suma a la misma persona: queda en el equipo y sin invitación", async () => {
    const vistos = new Set<string>();
    for (let n = 0; n < VUELTAS; n++) {
      const lucia = await persona();
      const [invito, sumo] = await aLaVez(
        desfase(n),
        () => comoTermino(invitar(una, marta, lucia.correo)),
        () =>
          comoTermino(
            prepararCuentas(
              ejecutorDe(flujo),
              { invitadas: [], administra: lucia.correo },
              () => {},
            ),
          ),
      );
      vistos.add(invito);
      expect(sumo, `vuelta ${n}`).toBe("hecho");
      expect(await pendientesDe(lucia.correo), `vuelta ${n}: ${invito}`).toBe(0);
      const [f] = await b.dueno<{ n: number }[]>`
        select count(*)::int as n from control.equipo_coddvisor where cuenta_id = ${lucia.cuenta} and vigente_hasta is null`;
      expect(f?.n).toBe(1);
    }
    expect([...vistos].sort()).toEqual(["CV461", "hecho"]);
  });

  it("RF-TAL-52, RF-TAL-16: cien vueltas de aceptar mientras se olvida a la persona: o entra y no se olvida, o se olvida y no entra", async () => {
    const vistos = new Set<string>();
    for (let n = 0; n < VUELTAS; n++) {
      const lucia = await persona();
      const i = await invitar(una, marta, lucia.correo);
      const [acepto, olvido] = await aLaVez(
        desfase(n),
        () => comoTermino(aceptar(una, lucia, i)),
        () => comoTermino(olvidar(otra, lucia)),
      );
      vistos.add(`${acepto} / ${olvido}`);
      const [f] = await b.dueno<{ olvidada: boolean; nombres: number }[]>`
        select c.estado = 'eliminado' as olvidada,
               (select count(*)::int from control.nombre_del_equipo n where n.cuenta_id = c.id and n.nombre is not null) as nombres
          from control.cuenta c where c.id = ${lucia.cuenta}`;
      const entro = acepto === "hecho";
      expect(f, `vuelta ${n}: ${acepto} / ${olvido}`).toEqual({
        olvidada: !entro,
        nombres: entro ? 1 : 0,
      });
      expect(await quedo(i, lucia)).toMatchObject({
        situacion: entro ? "aceptada" : "vencida",
        lugares: entro ? 1 : 0,
      });
    }
    // Si se olvidó antes de que el portero la abriera, el portero ya no la abre.
    for (const v of vistos)
      expect(["hecho / CV072", "CV100 / hecho", "CV052 / hecho"]).toContain(v);
    expect(vistos).toContain("hecho / CV072");
    expect(vistos.size).toBeGreaterThan(1);
  });

  it("RF-TAL-52, RF-TAL-16: cien vueltas de invitar a un correo mientras se olvida a esa persona: ninguna traba, y nada suyo queda", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      const lucia = await persona();
      const [invito, olvido] = await aLaVez(
        desfase(n),
        () => comoTermino(invitar(una, marta, lucia.correo)),
        () => comoTermino(olvidar(otra, lucia)),
      );
      expect([invito, olvido], `vuelta ${n}`).toEqual(["hecho", "hecho"]);
      const [f] = await b.dueno<
        { c: string }[]
      >`select correo as c from control.cuenta where id = ${lucia.cuenta}`;
      expect(f?.c).toMatch(/^olvidado:/);
      // Invitada después de olvidada, es una invitación nueva a un correo sin cuenta: vale.
      expect(await pendientesDe(lucia.correo)).toBeLessThanOrEqual(1);
    }
  });

  it("RF-TAL-52, RF-NEG-12: cien vueltas de aceptar un pedido mientras quien lo pidió la invita: ninguna traba, y queda en el equipo sin invitación", async () => {
    await b.dueno.unsafe(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
        ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, now() - interval '1 day', 'sistema', true);
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
        ('cifras_de_sistema', 'cifras', now() - interval '1 day');`);
    const vistos = new Set<string>();
    for (let n = 0; n < VUELTAS; n++) {
      const lucia = await persona();
      const pedido = crypto.randomUUID();
      await b.dueno.begin(async (t) => {
        await t`insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
          values (gen_random_uuid(), ${lucia.cuenta}, 'cifras_de_sistema', now() - interval '1 hour', 'sistema', 'piso')`;
        await t`insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, vence_en)
          values (${pedido}, ${lucia.cuenta}, 'sistema', 'talento', ${marta.cuenta}, now() + interval '7 days')`;
        await t`update control.pedido_de_acceso set situacion = 'pendiente_persona', rol_dado = 'revisor',
          decidio_por = ${marta.cuenta}, decidio_en = now() where id = ${pedido}`;
      });
      const [respondio, invito] = await aLaVez(
        desfase(n),
        () =>
          comoTermino(
            enPersona(
              una,
              lucia,
              (t) =>
                t`select identidad.responder_pedido(gen_random_uuid(), ${pedido}, true, ${lucia.sesion}, null)`,
            ),
          ),
        () => comoTermino(invitar(otra, marta, lucia.correo)),
      );
      vistos.add(invito);
      expect(respondio, `vuelta ${n}: ${invito}`).toBe("hecho");
      expect(await pendientesDe(lucia.correo), `vuelta ${n}: ${invito}`).toBe(0);
    }
    expect([...vistos].sort()).toEqual(["CV461", "hecho"]);
  });
});

describe("R44, T23: el correo de una invitación sale una sola vez", () => {
  interface PorMandar {
    readonly id: string;
    readonly intento: number;
    readonly invitacion_id: string;
  }
  // Dos copias de la función de los trabajos, cada una con su conexión.
  let copiaA: postgres.Sql;
  let copiaB: postgres.Sql;
  beforeAll(async () => {
    await b.dueno.unsafe(
      "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls; grant coddvisor_trabajos to prueba_trabajos",
    );
    await b.dueno`insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
      values ('XA', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Lima', null, 'zona de prueba') on conflict do nothing`;
    copiaA = await conectar(`postgres://prueba_trabajos:prueba@${b.base}`);
    copiaB = await conectar(`postgres://prueba_trabajos:prueba@${b.base}`);
  });
  afterAll(async () => {
    await copiaA?.end();
    await copiaB?.end();
  });
  const comoElTrabajo = <T>(sql: postgres.Sql, fn: (t: Tx) => Promise<T>) =>
    sql.begin(async (t) => {
      await t`set local role coddvisor_trabajos`;
      return fn(t);
    });
  const tomar = (sql: postgres.Sql) =>
    comoElTrabajo(sql, async (t) => {
      const [f] = await t<
        PorMandar[]
      >`select * from identidad.tomar_correo_al_equipo('talento', 120, 86400, 'XA')`;
      return f;
    });
  const anotar = (sql: postgres.Sql, c: PorMandar) =>
    comoElTrabajo(sql, async (t) => {
      const [f] = await t<{ si: boolean }[]>`
        select identidad.anotar_correo_al_equipo(${c.id}, ${c.intento}, 'enviado', null, null) as si`;
      return f?.si;
    });
  const limpiar = () =>
    b.dueno`update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null where situacion = 'pendiente'`;
  const comoVa = async (i: Invitacion) =>
    (
      await b.dueno<{ situacion: string; intentos: number }[]>`
        select situacion, intentos from control.envio_de_correo where invitacion_id = ${i.id}`
    )[0];

  it("RF-TAL-52: cien vueltas de dos trabajadores con dos correos: cada uno toma uno distinto", async () => {
    await limpiar();
    for (let n = 0; n < VUELTAS; n++) {
      const invitadas = [
        await invitar(una, marta, correoNuevo()),
        await invitar(una, marta, correoNuevo()),
      ];
      const [x, y] = await aLaVez(
        desfase(n),
        () => tomar(copiaA),
        () => tomar(copiaB),
      );
      // Si el otro tenía tomada la única que esperaba, vuelve sin nada y no la repite.
      const tomados = [x, y, await tomar(copiaA), await tomar(copiaA)].flatMap((c) =>
        c ? [c.invitacion_id] : [],
      );
      expect(tomados.sort(), `vuelta ${n}`).toEqual(invitadas.map((i) => i.id).sort());
      await limpiar();
    }
  });

  it("RF-TAL-52: cien vueltas de cancelar mientras el trabajo la toma y anota que salió: ninguna traba, y lo cancelado no sale después", async () => {
    await limpiar();
    const vistos = new Set<string>();
    for (let n = 0; n < VUELTAS; n++) {
      const i = await invitar(una, marta, correoNuevo());
      const mandar = async () => {
        const c = await tomar(copiaA);
        return c === undefined ? "no estaba" : (await anotar(copiaA, c)) ? "enviado" : "tarde";
      };
      const [mando, cancelo] = await aLaVez(desfase(n), mandar, () =>
        comoTermino(cancelar(otra, ana, i)),
      );
      vistos.add(mando);
      expect(cancelo, `vuelta ${n}`).toBe("hecho");
      expect((await comoVa(i))?.situacion, `vuelta ${n}: ${mando}`).toBe(
        mando === "enviado" ? "enviado" : "sin_efecto",
      );
      expect(await tomar(copiaA)).toBeUndefined();
    }
    expect(vistos).toContain("enviado");
    expect(vistos).toContain("no estaba");
  });
});
