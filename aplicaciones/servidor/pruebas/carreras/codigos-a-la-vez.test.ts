// RF-TAL-55 (R47 de Talento, T13): entrar con un código, con dos cosas a la vez, en
// una base de verdad y con el rol de Better Auth. Cien vueltas de cada una:
// - El mismo código en dos pantallas: una sola sesión viva.
// - La misma operación dos veces: una sola sesión viva.
// - Decir el nombre dos veces: una sola cuenta.
// - Dos pedidos a la vez: un solo código.
// - Muchos pedidos a la vez: nunca más códigos que el tope.
// Y además: probar varios códigos a la vez no gasta de menos, entrar mientras se
// olvida no deja huella ni sesión, dos Google a la vez no quedan los dos, y el que
// volvía mientras un código lo sacaba no deja una sesión abierta. Corre sobre la imagen
// de Supabase.
import { createHash } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const VUELTAS = 100;
const entorno = entornoDePrueba();
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const nuevo = () => crypto.randomUUID();
let b: BaseDeSupabase;
/** El servidor, con el rol de Better Auth. */
let s: postgres.Sql;
/** El servidor, con el rol de la aplicación. */
let app: postgres.Sql;

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  const opciones = { max: 8, onnotice: () => {} };
  s = postgres(`postgres://prueba_autenticacion:prueba@${b.base}`, opciones);
  app = postgres(`postgres://prueba_servidor:prueba@${b.base}`, opciones);
});
afterAll(async () => {
  await s?.end();
  await app?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

interface Respuesta {
  resultado: string;
  id: string;
  cuentaId?: string;
}
type Tx = postgres.TransactionSql;
const resumenDe = (id: string, codigo: string) => sha(`${id}|${codigo}`);
const BIEN = "482913";

interface QuePido {
  correo: string;
  op?: string;
  anterior?: string | null;
  conexion?: string;
}
async function pedir({ correo, op = nuevo(), anterior = null, conexion = sha(nuevo()) }: QuePido) {
  const id = nuevo();
  const [f] = await s<{ r: Respuesta }[]>`
    select identidad.pedir_codigo(${op}, ${id}, 'entrar', ${correo}, ${conexion}, ${resumenDe(id, BIEN)}, ${anterior}) as r`;
  return f?.r as Respuesta;
}
async function abrirSesion(tx: Tx, id: string, op: string, cuenta: string) {
  const sesion = nuevo();
  await tx`insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con)
    values (${sesion}, ${cuenta}, ${sha(sesion)}, now() + interval '7 days', 'codigo')`;
  await tx`select identidad.anotar_sesion_del_codigo(${id}, ${op}, ${sesion})`;
}
/** La ruta de comprobar, entera: comprobar, resolver y abrir la sesión, en una transacción. */
const entrar = (id: string, correo: string, op = nuevo(), codigo = BIEN): Promise<string> =>
  s.begin(async (tx) => {
    const [c] = await tx<{ r: Respuesta }[]>`
      select identidad.comprobar_codigo(${id}, ${op}, 'entrar', ${resumenDe(id, codigo)}) as r`;
    if (c?.r.resultado !== "acertado") return c?.r.resultado as string;
    const [r] = await tx<{ r: Respuesta }[]>`
      select identidad.resolver_codigo(${id}, ${op}, ${correo}, false) as r`;
    if (r?.r.cuentaId) {
      await tx`select identidad.soltar_google(${r.r.cuentaId})`;
      await abrirSesion(tx, id, op, r.r.cuentaId);
    }
    return r?.r.resultado as string;
  }) as Promise<string>;
/** La ruta del nombre, entera. */
const decirElNombre = (id: string, correo: string, op = nuevo()): Promise<string> =>
  s.begin(async (tx) => {
    const [r] = await tx<{ r: Respuesta }[]>`
      select identidad.resolver_codigo(${id}, ${op}, ${correo}, true) as r`;
    let cuenta = r?.r.cuentaId;
    if (r?.r.resultado === "nace") {
      cuenta = nuevo();
      await tx`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado)
        values (${cuenta}, 'Rosa Quispe', ${correo}, true)`;
    }
    if (r?.r.cuentaId) await tx`select identidad.soltar_google(${r.r.cuentaId})`;
    if (cuenta) await abrirSesion(tx, id, op, cuenta);
    return r?.r.resultado as string;
  }) as Promise<string>;

const invitar = (correo: string) =>
  b.dueno`insert into control.alta_permitida (id, correo, vigente_desde)
    values (nucleo.uuid_nuevo(), ${correo}, now() - interval '1 minute')`;
/** Un correo con su cuenta. */
async function conCuenta(): Promise<{ correo: string; cuenta: string }> {
  const cuenta = nuevo();
  const correo = `rosa-${cuenta}@example.com`;
  await invitar(correo);
  await b.dueno`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado)
    values (${cuenta}, 'Rosa Quispe', ${correo}, true)`;
  return { correo, cuenta };
}
const contar = async (consulta: postgres.PendingQuery<postgres.Row[]>) =>
  (await consulta)[0]?.n as number;
const sesionesVivas = (correo: string) =>
  contar(b.dueno`select count(*)::int as n from control.sesion s join control.cuenta c on c.id = s.cuenta_id
    where c.correo = ${correo} and s.estado = 'activo'`);
const codigosDe = (correo: string) =>
  contar(b.dueno`select count(*)::int as n from control.codigo_de_entrada
    where huella_del_correo = identidad.huella_del_correo(${correo})`);
/** Corre la vuelta cien veces. */
async function cienVueltas(vuelta: () => Promise<void>) {
  for (let i = 0; i < VUELTAS; i++) await vuelta();
}

describe("RF-TAL-55: entrar con un código, a la vez", () => {
  it("RF-TAL-55: el mismo código en dos pantallas abre una sola sesión", async () => {
    await cienVueltas(async () => {
      const { correo } = await conCuenta();
      const { id } = await pedir({ correo });
      const r = await Promise.all([entrar(id, correo), entrar(id, correo)]);
      expect(r.sort()).toEqual(["entra", "usado"]);
      expect(await sesionesVivas(correo)).toBe(1);
    });
  });

  it("RF-TAL-55: la misma operación dos veces deja una sola sesión viva", async () => {
    await cienVueltas(async () => {
      const { correo } = await conCuenta();
      const { id } = await pedir({ correo });
      const op = nuevo();
      const r = await Promise.all([entrar(id, correo, op), entrar(id, correo, op)]);
      expect(r).toEqual(["entra", "entra"]);
      expect(await sesionesVivas(correo)).toBe(1);
    });
  });

  it("RF-TAL-55, RF-TAL-01: decir el nombre dos veces deja una cuenta y una sesión", async () => {
    await cienVueltas(async () => {
      const correo = `rosa-${nuevo()}@example.com`;
      await invitar(correo);
      const { id } = await pedir({ correo });
      expect(await entrar(id, correo)).toBe("falta_nombre");
      const r = await Promise.all([decirElNombre(id, correo), decirElNombre(id, correo)]);
      expect(r.sort()).toEqual(["nace", "usado"]);
      expect(await sesionesVivas(correo)).toBe(1);
    });
  });

  it("RF-TAL-55: dos pedidos a la vez dejan un código: con la misma operación, y desde dos pestañas", async () => {
    await cienVueltas(async () => {
      const correo = `rosa-${nuevo()}@example.com`;
      const op = nuevo();
      const [uno, dos] = await Promise.all([pedir({ correo, op }), pedir({ correo, op })]);
      expect(uno.id).toBe(dos.id);
      expect(await codigosDe(correo)).toBe(1);
      // Las dos traen el código viejo, que ya se podía reemplazar.
      await b.dueno.begin(async (tx) => {
        await tx`alter table control.codigo_de_entrada disable trigger solo_avanza`;
        await tx`update control.codigo_de_entrada set pedido_en = pedido_en - interval '2 minutes' where id = ${uno.id}`;
        await tx`alter table control.codigo_de_entrada enable always trigger solo_avanza`;
      });
      const pestanas = await Promise.all([
        pedir({ correo, anterior: uno.id }),
        pedir({ correo, anterior: uno.id }),
      ]);
      expect(pestanas.map((p) => p.resultado).sort()).toEqual(["espera", "pedido"]);
      expect(await codigosDe(correo)).toBe(2);
    });
  });

  it("RF-TAL-55: muchos pedidos a la vez no pasan el tope del correo ni el de la conexión", async () => {
    await cienVueltas(async () => {
      const correo = `rosa-${nuevo()}@example.com`;
      const r = await Promise.all(Array.from({ length: 8 }, () => pedir({ correo })));
      expect(r.filter((x) => x.resultado === "pedido")).toHaveLength(5);
      expect(await codigosDe(correo)).toBe(5);
    });
    const conexion = sha(nuevo());
    const r = await Promise.all(
      Array.from({ length: 120 }, () => pedir({ correo: `rosa-${nuevo()}@example.com`, conexion })),
    );
    expect(r.filter((x) => x.resultado === "pedido")).toHaveLength(100);
  });

  it("RF-TAL-55: probar varios códigos a la vez gasta un intento cada uno: después de cinco, ni el correcto abre", async () => {
    await cienVueltas(async () => {
      const { correo } = await conCuenta();
      const { id } = await pedir({ correo });
      const r = await Promise.all(
        Array.from({ length: 7 }, (_, i) => entrar(id, correo, nuevo(), `00000${i}`)),
      );
      expect(r.filter((x) => x === "no_coincide")).toHaveLength(4);
      expect(r.filter((x) => x === "agotado")).toHaveLength(3);
      expect(await entrar(id, correo)).toBe("agotado");
      expect(await sesionesVivas(correo)).toBe(0);
    });
  });
});

describe("RF-TAL-55: lo que halló la revisión adversaria", () => {
  it("RF-TAL-55: suspender una cuenta mientras entra no deja una sesión viva", async () => {
    await cienVueltas(async () => {
      const { correo, cuenta } = await conCuenta();
      const { id } = await pedir({ correo });
      const [resultado] = await Promise.all([
        entrar(id, correo),
        b.dueno.begin(async (tx) => {
          await tx`update control.cuenta set situacion = 'suspendida' where id = ${cuenta}`;
          await tx`update control.sesion set estado = 'eliminado' where cuenta_id = ${cuenta}`;
        }),
      ]);
      expect(["entra", "suspendida"]).toContain(resultado);
      expect(await sesionesVivas(correo)).toBe(0);
    });
  });

  it("RF-TAL-55: corregir el correo en dos pestañas a la vez deja un solo código", async () => {
    await cienVueltas(async () => {
      const mal = await pedir({ correo: `mal-${nuevo()}@example.com` });
      const correo = `bien-${nuevo()}@example.com`;
      const r = await Promise.all([
        pedir({ correo, anterior: mal.id }),
        pedir({ correo, anterior: mal.id }),
      ]);
      expect(r.map((x) => x.resultado).sort()).toEqual(["espera", "pedido"]);
    });
  });

  it("RF-TAL-55: el mismo op_id con dos correos a la vez responde CV051", async () => {
    await cienVueltas(async () => {
      const op = nuevo();
      const r = await Promise.allSettled([
        pedir({ correo: `una-${op}@example.com`, op }),
        pedir({ correo: `otra-${op}@example.com`, op }),
      ]);
      const errores = r.flatMap((x) => (x.status === "rejected" ? [x.reason.code] : []));
      expect(errores).toEqual(["CV051"]);
    });
  });
});

describe("RF-TAL-55, RF-TAL-16: entrar mientras se olvida", () => {
  it("RF-TAL-55, RF-TAL-16: no queda ninguna huella ni una sesión viva, gane quien gane", async () => {
    await cienVueltas(async () => {
      const { correo, cuenta } = await conCuenta();
      const { id } = await pedir({ correo });
      const olvidar = app.begin(async (tx) => {
        await tx`select portero.abrir_persona(${entorno.PORTERO_LLAVE}, ${cuenta})`;
        await tx`select empleo.olvidar_persona(${nuevo()})`;
      });
      const [resultado] = await Promise.all([entrar(id, correo), olvidar]);
      expect(["entra", "no_vale"]).toContain(resultado);
      expect(await codigosDe(correo)).toBe(0);
      expect(
        await contar(b.dueno`select count(*)::int as n from control.sesion
          where cuenta_id = ${cuenta} and estado = 'activo'`),
      ).toBe(0);
    });
  });
});

describe("RF-TAL-01, RF-TAL-55: dos Google a la vez", () => {
  it("RF-TAL-01: a la misma cuenta se suma uno solo, y el mismo Google queda en una sola cuenta", async () => {
    const sumar = async (cuenta: string, google: string) => {
      const [f] = await s<{ ok: boolean }[]>`
        select identidad.sumar_google(${cuenta}, ${google}, 'openid') as ok`;
      return f?.ok;
    };
    await cienVueltas(async () => {
      const [una, otra] = [await conCuenta(), await conCuenta()];
      const dos = await Promise.all([sumar(una.cuenta, nuevo()), sumar(una.cuenta, nuevo())]);
      expect(dos.sort()).toEqual([false, true]);
      const tercera = await conCuenta();
      const google = nuevo();
      const mismo = await Promise.all([sumar(otra.cuenta, google), sumar(tercera.cuenta, google)]);
      expect(mismo.sort()).toEqual([false, true]);
    });
  });
});

describe("RF-TAL-55, RF-TAL-01: volver de Google mientras un código lo saca", () => {
  /** Una cuenta con un Google que no asegura su correo. */
  async function conGoogle() {
    const { correo, cuenta } = await conCuenta();
    const google = nuevo();
    await s`select identidad.sumar_google(${cuenta}, ${google}, 'openid')`;
    return { correo, cuenta, google };
  }
  /** Lo que hace Better Auth: ya encontró la cuenta, y abre su sesión. */
  const abreGoogle = (cuenta: string) => {
    const id = nuevo();
    return s`insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con)
      values (${id}, ${cuenta}, ${sha(id)}, now() + interval '7 days', 'google')`.then(
      () => "abrió",
      (e: { code?: string }) => e.code,
    );
  };
  const vivasPor = async (cuenta: string) =>
    (
      await b.dueno<{ entro_con: string }[]>`select entro_con from control.sesion
        where cuenta_id = ${cuenta} and estado = 'activo'`
    ).map((f) => f.entro_con);

  it("RF-TAL-55: gane quien gane, queda viva solo la del código", async () => {
    await cienVueltas(async () => {
      const { correo, cuenta } = await conGoogle();
      const { id } = await pedir({ correo });
      const [codigo, google] = await Promise.all([entrar(id, correo), abreGoogle(cuenta)]);
      expect(codigo).toBe("entra");
      expect(["abrió", "CV381"]).toContain(google);
      expect(await vivasPor(cuenta)).toEqual(["codigo"]);
    });
  });

  // identidad.olvidar_cuenta sola sí se trabaría con soltar el Google: toma las sesiones antes que la
  // cuenta. Olvidar espera primero en la fila del código, y por eso no llega a pasar.
  it("RF-TAL-55, RF-TAL-16: olvidar a la persona mientras un código saca su Google no se traba", async () => {
    await cienVueltas(async () => {
      const { correo, cuenta } = await conGoogle();
      expect(await abreGoogle(cuenta)).toBe("abrió");
      await b.dueno`update control.sesion set agente = 'Un navegador' where cuenta_id = ${cuenta}`;
      const { id } = await pedir({ correo });
      const olvidar = app.begin(async (tx) => {
        await tx`select portero.abrir_persona(${entorno.PORTERO_LLAVE}, ${cuenta})`;
        await tx`select empleo.olvidar_persona(${nuevo()})`;
      });
      const [resultado] = await Promise.all([entrar(id, correo), olvidar]);
      expect(["entra", "no_vale"]).toContain(resultado);
      expect(await vivasPor(cuenta)).toEqual([]);
    });
  });

  it("RF-TAL-55: con dos códigos a la vez y el Google de una organización que se vuelve a sumar, nadie se traba", async () => {
    await cienVueltas(async () => {
      const { correo, cuenta, google } = await conGoogle();
      const [uno, dos] = [await pedir({ correo }), await pedir({ correo })];
      const r = await Promise.all([
        entrar(uno.id, correo),
        entrar(dos.id, correo),
        s`select identidad.sumar_google(${cuenta}, ${google}, 'openid')`,
        abreGoogle(cuenta),
      ]);
      expect(r.slice(0, 2)).toEqual(["entra", "entra"]);
      const vivos = await contar(b.dueno`select count(*)::int as n from control.proveedor_cuenta
        where cuenta_id = ${cuenta} and estado = 'activo'`);
      expect(vivos).toBeLessThanOrEqual(1);
      // Sin un Google vivo no queda una sesión suya.
      if (vivos === 0) expect(await vivasPor(cuenta)).not.toContain("google");
    });
  });
});
