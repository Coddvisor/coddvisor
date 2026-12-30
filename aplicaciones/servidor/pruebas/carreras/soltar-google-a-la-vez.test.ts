// RF-TAL-55, RF-TAL-01, RF-TAL-28 (R47 de Talento, T42 y T43): soltar el Google de una
// cuenta con otra cosa a la vez, con el orden forzado, en la imagen de Supabase. Las escribió la revisión adversaria.
import { correoFalso } from "@coddvisor/correo/pruebas";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { sembrarPeru } from "@coddvisor/pais-pe";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import { entornoDePrueba, Navegador, perfil, type QuienAtiende, resumen } from "../apoyo.ts";
import { Persona } from "../entrar-con-codigo-apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const entorno = entornoDePrueba();
const correo = correoFalso();
const nuevo = () => crypto.randomUUID();
let b: BaseDeSupabase;
let conexion: Conexion;
let app: QuienAtiende;
let google: GoogleFalso;
let auth: postgres.Sql;
let servidor: postgres.Sql;

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  await sembrarPeru(async (q, v) => {
    await b.dueno.unsafe(q, v as never[]);
  });
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  const urlAuth = `postgres://prueba_autenticacion:prueba@${b.base}`;
  conexion = await conexionPostgres(url, urlAuth);
  app = crearApp({
    entorno: { ...entorno, BASE_DE_DATOS_URL: url, BASE_DE_DATOS_URL_AUTENTICACION: urlAuth },
    conexion,
    correo,
  });
  auth = await conectar(urlAuth);
  servidor = await conectar(url);
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
}, 300_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
  await auth?.end();
  await servidor?.end();
  await conexion?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

/** Conexiones reservadas; al terminar deshacen lo que quede abierto. */
async function con<T>(
  de: postgres.Sql[],
  fn: (...c: postgres.ReservedSql[]) => Promise<T>,
): Promise<T> {
  const abiertas = await Promise.all(de.map((s) => s.reserve()));
  try {
    return await fn(...abiertas);
  } finally {
    for (const c of abiertas) {
      await c.unsafe("rollback").catch(() => {});
      c.release();
    }
  }
}
const codigoDe = (p: Promise<unknown>): Promise<string | null> =>
  p.then(
    () => null,
    (e: { code?: string; message?: string }) => e.code ?? e.message ?? "error",
  );
/** Espera a que n conexiones estén detenidas en un candado. */
async function esperan(n: number) {
  for (let i = 0; i < 600; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(distinct pid)::int as n from pg_locks where not granted`;
    if (f?.n === n) return;
    await new Promise((r) => setTimeout(r, 5));
  }
  throw new Error(`No llegaron ${n} esperas`);
}
const invitar = (para: string) =>
  b.dueno`insert into control.alta_permitida (id, correo, vigente_desde)
    values (nucleo.uuid_nuevo(), ${para}, now() - interval '1 minute')`;
async function conGoogle() {
  const cuenta = nuevo();
  const para = `rosa-${cuenta}@example.com`;
  const sub = `sub-${nuevo()}`;
  await invitar(para);
  await b.dueno`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado)
    values (${cuenta}, 'Rosa Quispe', ${para}, true)`;
  await auth`select identidad.sumar_google(${cuenta}, ${sub}, 'openid')`;
  return { cuenta, para, sub };
}
const nacer = (
  c: postgres.Sql | postgres.ReservedSql,
  cuenta: string,
  medio: "web" | "app" = "web",
  id: string = nuevo(),
) =>
  c.unsafe(
    `insert into control.sesion (id, cuenta_id, token_resumido, vence_en, agente, medio, entro_con)
     values ($1, $2, $3, now() + interval '7 days', 'Un aparato', $4, 'google')`,
    [id, cuenta, resumen(id), medio],
  );
const googlesVivos = async (para: string) =>
  (
    await b.dueno<{ sub: string }[]>`select p.id_en_proveedor as sub from control.proveedor_cuenta p
      join control.cuenta c on c.id = p.cuenta_id where c.correo = ${para} and p.estado = 'activo'`
  ).map((f) => f.sub);
const sesionesVivas = async (para: string) =>
  (
    await b.dueno<{ entro_con: string }[]>`select s.entro_con from control.sesion s
      join control.cuenta c on c.id = s.cuenta_id where c.correo = ${para} and s.estado = 'activo'`
  ).map((f) => f.entro_con);

describe("soltar el Google, a la vez", () => {
  it("RF-TAL-55: si la cuenta nace con Google mientras la dueña del buzón dice su nombre, ese Google sale", async () => {
    const p = perfil();
    await invitar(p.email);
    const rosa = new Persona(app);
    expect((await rosa.pedirCodigo(p.email)).status).toBe(202);
    const codigo =
      /^\d{6}$/m.exec(correo.enviados.findLast((c) => c.para === p.email)?.texto ?? "")?.[0] ?? "";
    expect(await (await rosa.comprobar(codigo)).json()).toEqual({ falta: "nombre" });

    const elDeAntes = new Navegador(app);
    const [nombre] = await con([b.dueno], async (freno) => {
      // El candado con que se crea una cuenta: primero llega Google, después el código,
      // que ya leyó que no había cuenta.
      await freno?.unsafe("begin");
      await freno?.unsafe("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
        `cuenta|${p.email}`,
      ]);
      const vuelta = elDeAntes.entrar(google, p);
      await esperan(1);
      const dice = rosa.decirNombre("Rosa Quispe");
      await esperan(2);
      await freno?.unsafe("commit");
      return Promise.all([dice, vuelta]);
    });
    expect(nombre?.status).toBe(200);
    expect(await googlesVivos(p.email)).toEqual([]);
    expect((await elDeAntes.pedir("/api/cuenta")).status).toBe(401);
  });

  it("RF-TAL-55, EX-04: a quien volvía y la base frena (CV381), la vuelta lo lleva a la entrada", async () => {
    const { cuenta, para, sub } = await conGoogle();
    const r = await con([b.dueno], async (tx) => {
      await tx?.unsafe("begin");
      await tx?.unsafe("lock table control.sesion in share row exclusive mode");
      const vuelta = new Navegador(app).entrar(google, perfil({ sub, email: para }));
      await esperan(1);
      await tx?.unsafe("select identidad.soltar_google($1)", [cuenta]);
      await tx?.unsafe("commit");
      return vuelta;
    });
    expect(await sesionesVivas(para)).toEqual([]);
    expect(r?.status).toBe(302);
    expect(r?.headers.get("location")).toContain("error=correo_pide_codigo");
  });

  it("RF-TAL-28, RF-TAL-16: entrar con la app mientras se olvida a la persona no se traba en círculo (40P01)", async () => {
    const { cuenta } = await conGoogle();
    const abierta = nuevo();
    await nacer(auth, cuenta, "web", abierta);
    const codigos = await con([b.dueno, auth, servidor], async (freno, entra, olvida) => {
      // Olvidar ya tiene el candado de las sesiones y espera una que se está renovando.
      await freno?.unsafe("begin");
      await freno?.unsafe("select 1 from control.sesion where id = $1 for update", [abierta]);
      await olvida?.unsafe("begin");
      await olvida?.unsafe("select portero.abrir_persona($1, $2)", [entorno.PORTERO_LLAVE, cuenta]);
      const olvido = codigoDe(
        olvida?.unsafe("select empleo.olvidar_persona($1)", [nuevo()]) as Promise<unknown>,
      ).then(async (c) => {
        await olvida?.unsafe(c ? "rollback" : "commit");
        return c;
      });
      await esperan(1);
      const entrada = codigoDe(nacer(entra as postgres.ReservedSql, cuenta, "app"));
      await esperan(2);
      await freno?.unsafe("commit");
      return Promise.all([olvido, entrada]);
    });
    expect(codigos).not.toContain("40P01");
  });

  it("RF-TAL-55, RF-TAL-06: soltar el Google mientras alguien del equipo prueba quién es no se traba en círculo (40P01)", async () => {
    const { cuenta } = await conGoogle();
    const [antes, nueva] = ["1", "2"].map((n) => `0000000${n}${nuevo().slice(8)}`) as [
      string,
      string,
    ];
    await nacer(auth, cuenta, "web", antes);
    await nacer(auth, cuenta, "web", nueva);
    // La de antes se usó después de que naciera la nueva: Better Auth la alarga.
    await auth`update control.sesion set vence_en = now() + interval '8 days' where id = ${antes}`;
    const codigos = await con([b.dueno, auth], async (freno, a) => {
      const otra = await conectar(`postgres://prueba_autenticacion:prueba@${b.base}`);
      try {
        await freno?.unsafe("begin");
        await freno?.unsafe("select 1 from control.sesion where id = $1 for update", [antes]);
        const prueba = codigoDe(
          a?.unsafe("select identidad.anotar_prueba($1, $2, 'preparar_app')", [
            nueva,
            antes,
          ]) as Promise<unknown>,
        );
        await esperan(1);
        const suelta = codigoDe(otra.unsafe("select identidad.soltar_google($1)", [cuenta]));
        await esperan(2);
        await freno?.unsafe("commit");
        return await Promise.all([prueba, suelta]);
      } finally {
        await otra.end();
      }
    });
    expect(codigos).not.toContain("40P01");
  });
});
