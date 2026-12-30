// Revisión adversaria de R44 S1 (RF-TAL-52, RF-TAL-06, RF-NEG-12): las carreras que se
// lograron contra la lista del equipo de Coddvisor. Ninguna depende de la suerte: una tercera conexión tiene un candado que otro
// pedido real también toma, y lo suelta cuando las dos órdenes ya están donde se cruzan.
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ejecutorDe } from "../../src/conexion-de-talento.ts";
import { prepararCuentas } from "../../src/preparar-talento.ts";
import { entornoDePrueba, resumen } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;
let b: BaseDeSupabase;
let app: postgres.Sql;
let flujo: postgres.Sql;
let marta: Equipo;
let ana: Equipo;

interface Equipo {
  readonly cuenta: string;
  readonly sesion: string;
  readonly correo: string;
}
interface Invitacion {
  readonly id: string;
  readonly enlace: string;
}
type Tx = postgres.TransactionSql;

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  app = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  flujo = await conectar(`postgres://postgres:postgres@${b.base}`);
  await b.dueno.unsafe(`
    insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
      values ('administrador', 'sumar_al_equipo', now() - interval '1 hour');
    update identidad.regla set valor = 1000000 where clave = 'identidad.invitaciones_al_equipo_por_dia';
    insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
      ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, now() - interval '1 day', 'sistema', true);
    insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
      values ('cifras_de_sistema', 'cifras', now() - interval '1 day');`);
  marta = await delEquipo("administrador");
  ana = await delEquipo("administrador");
}, 300_000);
afterAll(async () => {
  await app?.end();
  await flujo?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

/** «hecho», o el código de la base con su detalle. */
const comoTermino = (p: Promise<unknown>): Promise<string> =>
  p.then(
    () => "hecho",
    (e: unknown) => {
      const { code, detail, message } = e as { code?: string; detail?: string; message?: string };
      return code === "CV467" ? `CV467 ${detail}` : (code ?? String(message));
    },
  );

async function persona(correo = `persona-${crypto.randomUUID()}@example.com`): Promise<Equipo> {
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
async function delEquipo(rol: string): Promise<Equipo> {
  const p = await persona();
  await b.dueno`insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
    values (gen_random_uuid(), ${p.cuenta}, ${rol}, now() - interval '1 hour', 'talento', 'piso')`;
  return p;
}
const enEquipo = <T>(quien: Equipo, fn: (t: Tx) => Promise<T>) =>
  app.begin(async (t) => {
    await t`select portero.abrir_equipo(${LLAVE}, ${quien.cuenta}, ${quien.sesion})`;
    return fn(t);
  });
const enPersona = <T>(quien: Equipo, fn: (t: Tx) => Promise<T>) =>
  app.begin(async (t) => {
    await t`select portero.abrir_persona(${LLAVE}, ${quien.cuenta})`;
    return fn(t);
  });
let ultimoPaso = 1000;
const paso = () => ++ultimoPaso;

const invitar = (quien: Equipo, correo: string, rol = "revisor") =>
  enEquipo(quien, async (t) => {
    const [f] = await t<Invitacion[]>`
      select id, enlace from identidad.invitar_al_equipo(gen_random_uuid(), ${paso()}, ${correo}, 'Lucía', ${rol})`;
    return f as Invitacion;
  });
const enviarOtraVez = (quien: Equipo, i: Invitacion, envio = 1) =>
  enEquipo(quien, async (t) => {
    const [f] = await t<Invitacion[]>`
      select id, enlace from identidad.enviar_otra_vez_al_equipo(gen_random_uuid(), ${paso()}, ${i.id}, ${envio})`;
    return f as Invitacion;
  });
const cancelar = (quien: Equipo, i: Invitacion) =>
  enEquipo(
    quien,
    (t) => t`select identidad.cancelar_invitacion_al_equipo(gen_random_uuid(), ${i.id}, 1)`,
  );
const aceptar = (quien: Equipo, i: Invitacion) =>
  enPersona(quien, async (t) => {
    const [f] = await t<{ a: string }[]>`
      select identidad.aceptar_invitacion_al_equipo(${i.id}, ${resumen(i.enlace)}, ${quien.sesion}) as a`;
    return f?.a as string;
  });
const quitar = (quien: Equipo, lugar: string) =>
  enEquipo(quien, (t) => t`select identidad.quitar_del_equipo(gen_random_uuid(), ${lugar})`);
const corregirNombre = (quien: Equipo, lugar: string, nombre: string) =>
  enEquipo(
    quien,
    (t) =>
      t`select identidad.corregir_nombre_del_equipo(gen_random_uuid(), ${lugar}, null, ${nombre})`,
  );
const responder = (quien: Equipo, pedido: string) =>
  enPersona(
    quien,
    (t) =>
      t`select identidad.responder_pedido(gen_random_uuid(), ${pedido}, true, ${quien.sesion}, null)`,
  );

/** Alguien que entró por una invitación de Marta, con su lugar. */
async function invitada(rol = "revisor") {
  const p = await persona();
  return { ...p, lugar: await aceptar(p, await invitar(marta, p.correo, rol)) };
}
const lugarDe = async (p: Equipo) =>
  (
    await b.dueno<{ id: string }[]>`
    select id from control.equipo_coddvisor where cuenta_id = ${p.cuenta} and sistema = 'talento' and vigente_hasta is null`
  )[0]?.id as string;
const situacion = async (i: Invitacion) =>
  (
    await b.dueno<
      { s: string }[]
    >`select situacion as s from control.invitacion_al_equipo where id = ${i.id}`
  )[0]?.s;
const comoLaVe = (quien: Equipo, i: Invitacion) =>
  enPersona(quien, async (t) => {
    const [f] = await t<{ situacion: string }[]>`
      select situacion from identidad.ver_invitacion_al_equipo(${i.id}, ${resumen(i.enlace)})`;
    return f?.situacion;
  });
/** Un pedido desde el sistema que Marta ya aceptó en Talento y espera a la persona. */
async function pedidoQueEspera(p: Equipo): Promise<string> {
  const id = crypto.randomUUID();
  await b.dueno.begin(async (t) => {
    await t`insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
      values (gen_random_uuid(), ${p.cuenta}, 'cifras_de_sistema', now() - interval '1 hour', 'sistema', 'piso')`;
    await t`insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, vence_en)
      values (${id}, ${p.cuenta}, 'sistema', 'talento', ${marta.cuenta}, now() + interval '7 days')`;
    await t`update control.pedido_de_acceso set situacion = 'pendiente_persona', rol_dado = 'revisor',
      decidio_por = ${marta.cuenta}, decidio_en = now() where id = ${id}`;
  });
  return id;
}

/** Una tercera conexión tiene algo tomado hasta que se suelta. */
async function conAlgoTomado(tomar: (t: postgres.ReservedSql) => Promise<unknown>) {
  const t = await b.dueno.reserve();
  await t`begin`;
  await tomar(t);
  return async () => {
    await t`commit`;
    t.release();
  };
}
const candado = (clave: string) => (t: postgres.ReservedSql) =>
  t`select pg_advisory_xact_lock(hashtextextended(${clave}, 0))`;
const TOPE = "identidad.equipo.tope_de_invitaciones|talento";
/** Hasta que haya n conexiones esperando un candado. */
async function esperando(n: number) {
  for (let k = 0; k < 600; k++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(distinct pid)::int as n from pg_locks where not granted`;
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`Nunca hubo ${n} esperando`);
}

describe("R44 S1, revisión adversaria: trabas en círculo", () => {
  it("RF-TAL-52, RF-NEG-12: aceptar un pedido mientras quien lo decidió envía otra vez la invitación de esa persona no se traba (40P01)", async () => {
    const lucia = await persona();
    const i = await invitar(marta, lucia.correo);
    const pedido = await pedidoQueEspera(lucia);
    // Otra invitación en curso tiene el candado del tope.
    const soltar = await conAlgoTomado(candado(TOPE));
    const reenvio = comoTermino(enviarOtraVez(marta, i));
    await esperando(1);
    const respuesta = comoTermino(responder(lucia, pedido));
    await esperando(2);
    await soltar();
    expect([await reenvio, await respuesta]).not.toContain("40P01");
  });

  it("RF-TAL-52, RF-TAL-06: el flujo revisado, con quien administra y quien atiende la cola, no se traba con quien administra moviendo a quien atiende la cola (40P01)", async () => {
    const rosa = await delEquipo("administrador");
    const bruno = await delEquipo("revisor");
    const lugar = await lugarDe(bruno);
    // Better Auth guarda la cuenta de Rosa, que acaba de entrar.
    const soltar = await conAlgoTomado(
      (t) => t`select 1 from control.cuenta where id = ${rosa.cuenta} for update`,
    );
    const corrida = comoTermino(
      prepararCuentas(
        ejecutorDe(flujo),
        { invitadas: [], administra: rosa.correo, cola: bruno.correo },
        () => {},
      ),
    );
    await esperando(1);
    const nombre = comoTermino(corregirNombre(rosa, lugar, "Bruno"));
    await esperando(2);
    await soltar();
    expect([await corrida, await nombre]).toEqual(["hecho", "hecho"]);
  });
});

describe("R44 S1, revisión adversaria: a quien se le quitó el acceso mientras su orden esperaba", () => {
  it("RF-TAL-52: su invitación en espera ya no sale (CV052)", async () => {
    const eva = await invitada("administrador");
    const soltar = await conAlgoTomado(candado(TOPE));
    const orden = comoTermino(
      invitar(eva, `complice-${crypto.randomUUID()}@example.com`, "administrador"),
    );
    await esperando(1);
    await quitar(ana, eva.lugar);
    await soltar();
    expect(await orden).toBe("CV052");
  });

  it("RF-TAL-52: su envío en espera no deja sin efecto la invitación que mandó otra persona (CV052)", async () => {
    const eva = await invitada("administrador");
    const lucia = await persona();
    const i = await invitar(ana, lucia.correo);
    const soltar = await conAlgoTomado(candado(TOPE));
    let nueva: Invitacion | undefined;
    const orden = comoTermino(
      enviarOtraVez(eva, i).then((f) => {
        nueva = f;
      }),
    );
    await esperando(1);
    await quitar(ana, eva.lugar);
    await soltar();
    const como = await orden;
    // Lo que ve Lucía con el enlace que vale hoy.
    expect([como, await comoLaVe(lucia, nueva ?? i)]).toEqual(["CV052", "pendiente"]);
  });

  it("RF-TAL-52: su cancelación en espera no cancela la invitación de otra persona (CV052)", async () => {
    const eva = await invitada("administrador");
    const lucia = await persona();
    const i = await invitar(ana, lucia.correo);
    const soltar = await conAlgoTomado(
      (t) => t`select 1 from control.invitacion_al_equipo where id = ${i.id} for update`,
    );
    const orden = comoTermino(cancelar(eva, i));
    await esperando(1);
    await quitar(ana, eva.lugar);
    await soltar();
    expect([await orden, await situacion(i)]).toEqual(["CV052", "pendiente"]);
  });

  it("RF-TAL-52: a quien invitó no entra con su invitación si le quitaron el acceso mientras aceptaba (CV467 sin_efecto)", async () => {
    const eva = await invitada("administrador");
    const lucia = await persona();
    const i = await invitar(eva, lucia.correo, "administrador");
    // Un código que Eva está dando en otra pestaña tiene el candado de su app.
    const soltar = await conAlgoTomado(candado(`segundo_paso|${eva.cuenta}`));
    const acepto = comoTermino(aceptar(lucia, i));
    await esperando(1);
    await quitar(ana, eva.lugar);
    await soltar();
    const como = await acepto;
    const [f] = await b.dueno<{ despues: boolean }[]>`
      select l.vigente_desde > e.vigente_hasta as despues from control.equipo_coddvisor l, control.equipo_coddvisor e
       where l.cuenta_id = ${lucia.cuenta} and l.sistema = 'talento' and e.id = ${eva.lugar}`;
    expect([como, f?.despues ?? false]).toEqual(["CV467 sin_efecto", false]);
  });
});

describe("R44 S1, revisión adversaria: la hora del comienzo y no la del reloj", () => {
  it("RF-NEG-12: quien acepta su invitación y su pedido a la vez lee que ya tiene acceso (CV103), no un error de la base", async () => {
    const lucia = await persona();
    const i = await invitar(marta, lucia.correo);
    const pedido = await pedidoQueEspera(lucia);
    const soltar = await conAlgoTomado(candado(`segundo_paso|${lucia.cuenta}`));
    const acepto = comoTermino(aceptar(lucia, i));
    await esperando(1);
    const respondio = comoTermino(responder(lucia, pedido));
    await esperando(2);
    await soltar();
    expect([await acepto, await respondio]).toEqual(["hecho", "CV103"]);
  });

  it("RF-TAL-06: el flujo que nombra a quien atiende la cola mientras le quitan su lugar no dice que todavía no entró", async () => {
    const bruno = await invitada("revisor");
    const soltar = await conAlgoTomado(candado(`identidad.invitacion_al_equipo|${bruno.correo}`));
    const quito = comoTermino(quitar(marta, bruno.lugar));
    await esperando(1);
    const dicho: string[] = [];
    const corrida = prepararCuentas(ejecutorDe(flujo), { invitadas: [], cola: bruno.correo }, (l) =>
      dicho.push(l),
    );
    await esperando(2);
    await soltar();
    expect(await quito).toBe("hecho");
    const { cola } = await corrida;
    expect([
      cola,
      (await lugarDe(bruno)) !== undefined,
      dicho.some((d) => d.includes("todavía no entró")),
    ]).toEqual([
      // Al empezar la corrida todavía tenía el lugar que le quitaron, y terminó con el del piso.
      "ya",
      true,
      false,
    ]);
  });
});

describe("R44 S1, revisión adversaria: olvidar y aceptar un pedido", () => {
  it("RF-TAL-16, RF-NEG-12: con el lugar de origen por terminar, quien se olvida no queda con un lugar abierto en Talento", async () => {
    const lucia = await persona();
    const pedido = await pedidoQueEspera(lucia);
    await b.dueno`update control.equipo_coddvisor set vigente_hasta = clock_timestamp() + interval '1500 milliseconds'
      where cuenta_id = ${lucia.cuenta} and sistema = 'sistema'`;
    const soltar = await conAlgoTomado(candado(`segundo_paso|${marta.cuenta}`));
    const respondio = comoTermino(responder(lucia, pedido));
    await esperando(1);
    await new Promise((r) => setTimeout(r, 1600));
    const olvido = comoTermino(
      enPersona(lucia, (t) => t`select empleo.olvidar_persona(gen_random_uuid())`),
    );
    await esperando(2);
    await soltar();
    await Promise.all([respondio, olvido]);
    const [f] = await b.dueno<{ olvidada: boolean }[]>`
      select estado = 'eliminado' as olvidada from control.cuenta where id = ${lucia.cuenta}`;
    expect(f?.olvidada && (await lugarDe(lucia)) !== undefined).toBe(false);
  });
});

describe("R44 S1, revisión adversaria: una detrás de otra", () => {
  it("RF-TAL-52: a quien le quitaron el acceso no vuelve a entrar sola con un pedido que quedó esperándola", async () => {
    const lucia = await persona();
    const pedido = await pedidoQueEspera(lucia);
    const lugar = await aceptar(lucia, await invitar(marta, lucia.correo));
    await quitar(ana, lugar);
    const como = await comoTermino(responder(lucia, pedido));
    expect([como, await lugarDe(lucia)]).toEqual([expect.stringMatching(/^CV/), undefined]);
  });

  it("RF-TAL-52: el op_id de un cambio de rol que no cambió nada tampoco sirve para otro cambio (CV051)", async () => {
    const lucia = await invitada("revisor");
    const op = crypto.randomUUID();
    const cambiar = (rol: string) =>
      enEquipo(
        marta,
        (t) => t`select identidad.cambiar_rol_del_equipo(${op}, ${paso()}, ${lucia.lugar}, ${rol})`,
      );
    expect(await comoTermino(cambiar("revisor"))).toBe("hecho");
    expect(await comoTermino(cambiar("administrador"))).toBe("CV051");
  });
});
