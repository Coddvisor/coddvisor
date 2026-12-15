// RNF-PRO-05 y RNF-SEG-05 (R9, T39 a T41): preparar la base de Talento.
//
// Lo que el equipo no puede hacer a mano (nadie escribe en la base de Talento)
// va por un flujo revisado:
// - las cuentas invitadas: quien está en la lista puede crear su cuenta con
//   Google (el alta permitida que ya existe), y nadie más;
// - quien atiende la cola: la persona del equipo que lee la cola de revisión,
//   que solo puede ser alguien que ya entró una vez;
// - las claves de los roles con que entra el servidor, y la llave del portero.
//
// Repetido, no duplica nada. Se niega fuera del proyecto de Talento. Ningún
// correo ni ninguna clave sale en lo que dice: el registro de la corrida es
// público. Lo que hace con roles que entran de verdad lo prueba
// carreras/preparar-talento.test.ts, en la imagen de Supabase.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { baseMigrada } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  type Ejecutor,
  leerEntornoDePreparar,
  prepararClaves,
  prepararCuentas,
  ROLES_DE_ENTRADA,
} from "../src/preparar-talento.ts";

const REF = "abcdefghijklmnopqrst";
const CLAVE = "LaClaveSecretaDeEstaPrueba";
const DEL_REPARTIDOR = `postgresql://postgres.${REF}:${CLAVE}@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`;
const DE_OTRO = `postgresql://postgres.otroproyectoxxxxxxxxx:${CLAVE}@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`;
const LOCAL = `postgresql://postgres:${CLAVE}@localhost:5432/postgres?sslmode=disable`;
const BUEN_ENTORNO = { TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR, TALENTO_SUPABASE_PROYECTO: REF };

function falla(entorno: Record<string, string>, argumentos: string[] = []): string {
  try {
    leerEntornoDePreparar(entorno, argumentos);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error("debió fallar y no falló");
}

describe("RNF-PRO-05: la entrada de preparar se niega fuera del proyecto de Talento", () => {
  it("RNF-PRO-05: con la conexión y el proyecto de Talento, lee la lista y quien atiende la cola", () => {
    const e = leerEntornoDePreparar(
      {
        ...BUEN_ENTORNO,
        TALENTO_CUENTAS_INVITADAS: " Ana@Example.com,\nluis@example.com ,, ",
        TALENTO_CORREO_COLA: "Rosa@Example.com",
      },
      [],
    );
    assert.deepStrictEqual(e.invitadas, ["ana@example.com", "luis@example.com"]);
    assert.strictEqual(e.cola, "rosa@example.com");
    assert.strictEqual(e.conexion, DEL_REPARTIDOR);
    assert.strictEqual(e.proyecto, REF);
    assert.isFalse(e.ensayo);
    assert.strictEqual(e.claves, "crear");
  });

  it("RNF-PRO-05: --rotar-claves pide claves nuevas, --ensayo vale con una base de esta computadora", () => {
    const e = leerEntornoDePreparar({ TALENTO_MIGRAR_CONEXION: LOCAL }, [
      "--ensayo",
      "--rotar-claves",
    ]);
    assert.isTrue(e.ensayo);
    assert.strictEqual(e.claves, "rotar");
    assert.isUndefined(e.proyecto);
    assert.deepStrictEqual(e.invitadas, []);
  });

  it("RNF-PRO-05: otro proyecto, sin proyecto, una base de afuera en ensayo o una opción rara detienen todo", () => {
    assert.match(falla({}), /Falta TALENTO_MIGRAR_CONEXION/);
    assert.match(falla({ TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR }), /TALENTO_SUPABASE_PROYECTO/);
    assert.match(
      falla({ TALENTO_MIGRAR_CONEXION: DE_OTRO, TALENTO_SUPABASE_PROYECTO: REF }),
      /no es la del proyecto de Talento/,
    );
    assert.match(falla(BUEN_ENTORNO, ["--ensayo"]), /ensayo.*esta computadora/i);
    assert.match(falla(BUEN_ENTORNO, ["--aplicar"]), /No conozco --aplicar.*No se tocó la base/);
    assert.match(
      falla({ TALENTO_MIGRAR_CONEXION: LOCAL, TALENTO_SUPABASE_PROYECTO: REF }),
      /proyecto de Talento/,
    );
  });

  it("RNF-PRO-05: un correo mal escrito se detiene sin repetirlo", () => {
    const m = falla({
      ...BUEN_ENTORNO,
      TALENTO_CUENTAS_INVITADAS: "ana@example.com, esto-no-es-un-correo",
    });
    assert.match(m, /TALENTO_CUENTAS_INVITADAS/);
    assert.notInclude(m, "esto-no-es-un-correo");
    const c = falla({ ...BUEN_ENTORNO, TALENTO_CORREO_COLA: "tampoco-es-un-correo" });
    assert.match(c, /TALENTO_CORREO_COLA/);
    assert.notInclude(c, "tampoco-es-un-correo");
  });

  it("RNF-PRO-05: el cifrado es uno de los dos conocidos", () => {
    assert.strictEqual(leerEntornoDePreparar(BUEN_ENTORNO, []).cifrado, "require");
    assert.strictEqual(
      leerEntornoDePreparar({ ...BUEN_ENTORNO, TALENTO_CIFRADO: "verify-full" }, []).cifrado,
      "verify-full",
    );
    assert.match(falla({ ...BUEN_ENTORNO, TALENTO_CIFRADO: "disable" }), /TALENTO_CIFRADO/);
  });

  it("RNF-PRO-05: el secreto de los trabajos se lee, y uno corto se detiene sin repetirlo", () => {
    const bueno = "un-secreto-de-trabajos-de-mas-de-32-signos!";
    assert.strictEqual(
      leerEntornoDePreparar({ ...BUEN_ENTORNO, TALENTO_TRABAJOS_SECRETO: bueno }, [])
        .secretoDeTrabajos,
      bueno,
    );
    assert.isUndefined(leerEntornoDePreparar(BUEN_ENTORNO, []).secretoDeTrabajos);
    const m = falla({ ...BUEN_ENTORNO, TALENTO_TRABAJOS_SECRETO: "corto y con espacios" });
    assert.match(m, /TALENTO_TRABAJOS_SECRETO/);
    assert.notInclude(m, "corto y con espacios");
  });

  it("RNF-PRO-05: ningún mensaje repite la conexión ni su clave", () => {
    const mensajes = [
      falla({ TALENTO_MIGRAR_CONEXION: DE_OTRO, TALENTO_SUPABASE_PROYECTO: REF }),
      falla({ TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR }),
      falla(BUEN_ENTORNO, ["--ensayo"]),
      falla({
        TALENTO_MIGRAR_CONEXION: `esto no es una conexión con clave ${CLAVE}`,
        TALENTO_SUPABASE_PROYECTO: REF,
      }),
    ];
    for (const m of mensajes) assert.notInclude(m, CLAVE);
  });

  it("RNF-PRO-05: desde la línea de órdenes se niega con código 1 ante otro proyecto, sin repetir la conexión", () => {
    const entrada = fileURLToPath(new URL("../src/preparar-talento.ts", import.meta.url));
    const r = spawnSync(process.execPath, [entrada], {
      env: {
        PATH: process.env.PATH ?? "",
        TALENTO_MIGRAR_CONEXION: DE_OTRO,
        TALENTO_SUPABASE_PROYECTO: REF,
        TALENTO_CUENTAS_INVITADAS: "ana@example.com",
      },
      encoding: "utf8",
    });
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /no es la del proyecto de Talento/);
    assert.notInclude(r.stdout + r.stderr, CLAVE);
    assert.notInclude(r.stdout + r.stderr, "ana@example.com");
  });
});

let db: PGlite;

/** Lo que el preparador necesita de una base, sobre PGlite. */
function ejecutorDe(pg: PGlite): Ejecutor {
  return {
    async consultar(sql, params = []) {
      const r = await pg.query<unknown[]>(sql, [...params], { rowMode: "array" });
      return r.rows.map((fila) => fila.map((v) => (v === null ? null : String(v))));
    },
    async aplicar(guion) {
      try {
        await pg.exec(guion);
      } catch (e) {
        await pg.exec("rollback");
        throw e;
      }
    },
  };
}

const cuenta = async (correo: string) =>
  (
    await db.query<{ id: string }>(
      "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (gen_random_uuid(), 'Persona de Prueba', $1, true) returning id",
      [correo],
    )
  ).rows[0]?.id as string;

const cuantas = async (sql: string, params: unknown[] = []) =>
  Number((await db.query<{ n: string }>(sql, params)).rows[0]?.n);

beforeAll(async () => {
  db = await baseMigrada();
}, 120_000);

afterAll(async () => {
  await db?.close();
});

describe("RNF-PRO-05: las cuentas invitadas", () => {
  const lineas: string[] = [];
  const informar = (l: string) => lineas.push(l);

  it("RNF-PRO-05: cada correo de la lista queda con su alta vigente, en minúsculas", async () => {
    const r = await prepararCuentas(
      ejecutorDe(db),
      { invitadas: ["ana@example.com", "luis@example.com"] },
      informar,
    );
    assert.deepStrictEqual(
      { nuevas: r.nuevas, yaEstaban: r.yaEstaban },
      { nuevas: 2, yaEstaban: 0 },
    );
    const altas = await db.query<{ correo: string; estado: string; hasta: string | null }>(
      "select correo, estado, vigente_hasta as hasta from control.alta_permitida where correo in ('ana@example.com','luis@example.com') order by correo",
    );
    assert.deepStrictEqual(
      altas.rows.map((a) => [a.correo, a.estado, a.hasta]),
      [
        ["ana@example.com", "activo", null],
        ["luis@example.com", "activo", null],
      ],
    );
  });

  it("RNF-PRO-05: repetirlo no duplica nada", async () => {
    const r = await prepararCuentas(
      ejecutorDe(db),
      { invitadas: ["ana@example.com", "luis@example.com", "ana@example.com"] },
      informar,
    );
    assert.deepStrictEqual(
      { nuevas: r.nuevas, yaEstaban: r.yaEstaban },
      { nuevas: 0, yaEstaban: 2 },
    );
    assert.strictEqual(
      await cuantas(
        "select count(*) as n from control.alta_permitida where correo = 'ana@example.com'",
      ),
      1,
    );
  });

  it("RNF-PRO-05: una alta ya vencida no cuenta: se invita de nuevo", async () => {
    await db.query(
      "insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta) values (nucleo.uuid_nuevo(), 'vieja@example.com', now() - interval '2 days', now() - interval '1 day')",
    );
    const r = await prepararCuentas(ejecutorDe(db), { invitadas: ["vieja@example.com"] }, informar);
    assert.strictEqual(r.nuevas, 1);
  });

  it("RNF-PRO-05: nadie más entra: sin su alta, un correo no tiene cuenta", async () => {
    assert.strictEqual(
      await cuantas(
        "select count(*) as n from control.alta_permitida where correo = 'intruso@example.com'",
      ),
      0,
    );
  });

  it("RNF-PRO-05: lo que dice la corrida no lleva ningún correo", () => {
    for (const l of lineas) assert.notMatch(l, /@/);
  });
});

describe("RNF-PRO-05: quien atiende la cola", () => {
  const lineas: string[] = [];
  const informar = (l: string) => lineas.push(l);
  const CORREO = "rosa@example.com";
  const equipo = () =>
    cuantas(
      "select count(*) as n from control.equipo_coddvisor e join control.cuenta c on c.id = e.cuenta_id where c.correo = $1 and e.sistema = 'talento' and e.estado = 'activo' and e.vigente_hasta is null",
      [CORREO],
    );

  it("RNF-PRO-05: si todavía no entró, queda invitada y espera: no se inventa una cuenta", async () => {
    const r = await prepararCuentas(ejecutorDe(db), { invitadas: [], cola: CORREO }, informar);
    assert.strictEqual(r.cola, "espera");
    assert.strictEqual(
      await cuantas(
        "select count(*) as n from control.alta_permitida where correo = $1 and estado = 'activo'",
        [CORREO],
      ),
      1,
    );
    assert.strictEqual(await equipo(), 0);
  });

  it("RNF-PRO-05: cuando ya entró, queda como quien lee la cola; repetirlo no duplica", async () => {
    await cuenta(CORREO);
    const r = await prepararCuentas(ejecutorDe(db), { invitadas: [], cola: CORREO }, informar);
    assert.strictEqual(r.cola, "atendida");
    assert.strictEqual(await equipo(), 1);
    const otra = await prepararCuentas(ejecutorDe(db), { invitadas: [], cola: CORREO }, informar);
    assert.strictEqual(otra.cola, "ya");
    assert.strictEqual(await equipo(), 1);
    assert.strictEqual(
      await cuantas(
        "select count(*) as n from control.alta_permitida where correo = $1 and estado = 'activo'",
        [CORREO],
      ),
      1,
    );
  });

  it("RNF-PRO-05: su rol es uno que ve la cola, y el acceso es del piso, con segundo paso", async () => {
    const f = (
      await db.query<{ rol: string; origen: string; segundo: boolean; parte: string }>(
        `select e.rol_del_equipo as rol, e.origen, e.requiere_segundo_paso as segundo, p.parte
           from control.equipo_coddvisor e
           join control.cuenta c on c.id = e.cuenta_id
           join control.parte_del_rol_del_equipo p on p.rol_codigo = e.rol_del_equipo and p.parte = 'cola'
          where c.correo = $1`,
        [CORREO],
      )
    ).rows[0];
    assert.strictEqual(f?.parte, "cola");
    assert.strictEqual(f?.origen, "piso");
    assert.isTrue(f?.segundo);
  });

  it("RNF-PRO-05: lo que dice la corrida no lleva ningún correo", () => {
    for (const l of lineas) assert.notMatch(l, /@/);
  });
});

describe("RNF-SEG-05: las claves de los roles de entrada y la llave del portero", () => {
  /** Lo que se guardaría en los secretos de las funciones: lo ve la prueba, nunca el registro. */
  const guardados: Record<string, string>[] = [];
  const informadas: string[] = [];
  const informar = (l: string) => informadas.push(l);
  const CONEXION = DEL_REPARTIDOR;
  const opciones = (modo: "crear" | "rotar") => ({
    modo,
    conexion: CONEXION,
    proyecto: REF as string | undefined,
    cifrado: "require" as const,
    guardarSecretos: async (s: Record<string, string>) => {
      guardados.push(s);
    },
  });
  const nombresDeSecretos = ROLES_DE_ENTRADA.map((r) => r.secreto).sort();
  const todo = () => guardados.flatMap((g) => Object.entries(g));

  it("RNF-SEG-05: crea los tres roles con su clave en forma SCRAM, que solo toman lo suyo", async () => {
    await prepararClaves(ejecutorDe(db), opciones("crear"), informar);
    for (const { rol, toma } of ROLES_DE_ENTRADA) {
      const f = (
        await db.query<{
          entra: boolean;
          super: boolean;
          salta: boolean;
          clave: string;
          miembro: string;
        }>(
          `select r.rolcanlogin as entra, r.rolsuper as super, r.rolbypassrls as salta,
                  a.rolpassword as clave,
                  (select string_agg(g.rolname, ',') from pg_auth_members m join pg_roles g on g.oid = m.roleid where m.member = r.oid) as miembro
             from pg_roles r join pg_authid a on a.oid = r.oid where r.rolname = $1`,
          [rol],
        )
      ).rows[0];
      assert.isTrue(f?.entra, `${rol} entra`);
      assert.isFalse(f?.super, `${rol} no es superusuario`);
      assert.isFalse(f?.salta, `${rol} no se salta la seguridad por fila`);
      assert.match(f?.clave ?? "", /^SCRAM-SHA-256\$4096:/, `${rol} guarda solo la forma SCRAM`);
      assert.strictEqual(f?.miembro, toma, `${rol} solo toma ${toma}`);
    }
  });

  it("RNF-SEG-05: cada dirección y la llave se guardan una vez, con los nombres que lee el servidor", () => {
    assert.strictEqual(guardados.length > 0, true);
    assert.deepStrictEqual(
      todo()
        .map(([n]) => n)
        .sort(),
      [...nombresDeSecretos, "PORTERO_LLAVE"].sort(),
    );
    const direcciones = todo().filter(([n]) => n.startsWith("BASE_DE_DATOS_URL"));
    for (const [nombre, valor] of direcciones) {
      const u = new URL(valor);
      const rol = ROLES_DE_ENTRADA.find((r) => r.secreto === nombre)?.rol;
      assert.strictEqual(
        u.username,
        `${rol}.${REF}`,
        "el usuario del repartidor lleva el proyecto",
      );
      assert.strictEqual(u.port, "6543", "el servicio entra por el modo transacción");
      assert.strictEqual(u.hostname, "aws-0-sa-east-1.pooler.supabase.com");
      assert.strictEqual(u.searchParams.get("sslmode"), "require");
      assert.match(decodeURIComponent(u.password), /^[0-9a-f]{64}$/);
    }
  });

  it("RNF-SEG-05: la llave guardada es la que abre el portero", async () => {
    const llave = todo().find(([n]) => n === "PORTERO_LLAVE")?.[1] ?? "";
    assert.isAtLeast(llave.length, 32);
    const r = await db.query<{ sistema: string }>(
      "select portero.sistema_de_la_llave($1) as sistema",
      [llave],
    );
    assert.strictEqual(r.rows[0]?.sistema, "talento");
  });

  it("RNF-SEG-05: ni las claves, ni las direcciones, ni la llave salen en lo que dice la corrida", () => {
    assert.isAbove(informadas.length, 0);
    const secretos = todo().map(([, v]) => v);
    const claves = secretos.flatMap((v) =>
      v.startsWith("postgres") ? [decodeURIComponent(new URL(v).password)] : [],
    );
    for (const l of informadas) {
      for (const s of [...secretos, ...claves]) assert.notInclude(l, s);
      assert.notMatch(l, /SCRAM-SHA-256|postgres(ql)?:\/\//);
    }
  });

  it("RNF-SEG-05: repetirlo sin pedir claves nuevas no cambia ninguna clave ni guarda nada más", async () => {
    const antes = (
      await db.query<{ rol: string; clave: string }>(
        "select r.rolname as rol, a.rolpassword as clave from pg_roles r join pg_authid a on a.oid = r.oid where r.rolname like 'coddvisor_entrada_%' order by 1",
      )
    ).rows;
    const guardadosAntes = guardados.length;
    await prepararClaves(ejecutorDe(db), opciones("crear"), informar);
    const despues = (
      await db.query<{ rol: string; clave: string }>(
        "select r.rolname as rol, a.rolpassword as clave from pg_roles r join pg_authid a on a.oid = r.oid where r.rolname like 'coddvisor_entrada_%' order by 1",
      )
    ).rows;
    assert.deepStrictEqual(despues, antes);
    assert.strictEqual(guardados.length, guardadosAntes);
    assert.strictEqual(
      await cuantas(
        "select count(*) as n from control.llave_del_portero where estado = 'activo' and sistema_codigo = 'talento'",
      ),
      1,
    );
  });

  it("RNF-SEG-05: pedir claves nuevas cambia las de los roles y suma una llave, sin cortar la que servía", async () => {
    const antes = (
      await db.query<{ clave: string }>(
        "select a.rolpassword as clave from pg_roles r join pg_authid a on a.oid = r.oid where r.rolname = 'coddvisor_entrada_servidor'",
      )
    ).rows[0]?.clave;
    const llaveVieja = todo().find(([n]) => n === "PORTERO_LLAVE")?.[1] ?? "";
    await prepararClaves(ejecutorDe(db), opciones("rotar"), informar);
    const despues = (
      await db.query<{ clave: string }>(
        "select a.rolpassword as clave from pg_roles r join pg_authid a on a.oid = r.oid where r.rolname = 'coddvisor_entrada_servidor'",
      )
    ).rows[0]?.clave;
    assert.notStrictEqual(despues, antes);
    const llaveNueva = guardados.at(-1)?.PORTERO_LLAVE ?? "";
    assert.notStrictEqual(llaveNueva, llaveVieja);
    assert.strictEqual(
      (await db.query<{ s: string }>("select portero.sistema_de_la_llave($1) as s", [llaveNueva]))
        .rows[0]?.s,
      "talento",
    );
    assert.strictEqual(
      (await db.query<{ s: string }>("select portero.sistema_de_la_llave($1) as s", [llaveVieja]))
        .rows[0]?.s,
      "talento",
    );
  });

  it("RNF-SEG-05: si no se pueden guardar en Supabase, lo dice sin ningún valor y cómo seguir", async () => {
    let mensaje = "";
    const intentados: string[] = [];
    try {
      await prepararClaves(
        ejecutorDe(db),
        {
          ...opciones("rotar"),
          guardarSecretos: async (s) => {
            intentados.push(...Object.values(s));
            throw new Error(`Supabase dijo no con ${Object.values(s)[0]}`);
          },
        },
        informar,
      );
    } catch (e) {
      mensaje = (e as Error).message;
    }
    assert.match(mensaje, /--rotar-claves/);
    for (const v of intentados) assert.notInclude(mensaje, v);
  });

  it("RNF-SEG-05: un rol que ya existe con permisos de más detiene todo antes de cambiar ninguna clave", async () => {
    const clave = async (rol: string) =>
      (
        await db.query<{ clave: string }>(
          "select a.rolpassword as clave from pg_roles r join pg_authid a on a.oid = r.oid where r.rolname = $1",
          [rol],
        )
      ).rows[0]?.clave;
    const antes = {
      servidor: await clave("coddvisor_entrada_servidor"),
      llaves: await cuantas("select count(*) as n from control.llave_del_portero"),
    };
    await db.exec("alter role coddvisor_entrada_trabajos createdb");
    let dijo = "";
    try {
      await prepararClaves(ejecutorDe(db), opciones("rotar"), informar);
    } catch (e) {
      dijo = (e as Error).message;
    } finally {
      await db.exec("alter role coddvisor_entrada_trabajos nocreatedb");
    }
    assert.match(dijo, /coddvisor_entrada_trabajos.*permisos de más/);
    assert.strictEqual(await clave("coddvisor_entrada_servidor"), antes.servidor);
    assert.strictEqual(
      await cuantas("select count(*) as n from control.llave_del_portero"),
      antes.llaves,
    );
  });
});
