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
import { LO_DEL_CORREO_DEL_EQUIPO } from "../src/entorno.ts";
import {
  type Ejecutor,
  guardarElCorreoDelEquipo,
  leerEntornoDePreparar,
  prepararClaves,
  prepararCuentas,
  prepararRolesDeLosFlujos,
  ROLES_DE_ENTRADA,
  ROLES_DE_LOS_FLUJOS,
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
    const bueno = "un-secreto-de-trabajos-de-mas-de-32-signos";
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

  it("RF-TAL-52, RNF-SEG-02: la llave de Resend y la dirección de las invitaciones van juntas; una mal escrita se detiene sin repetirla", () => {
    const bien = {
      TALENTO_CORREO_DEL_EQUIPO_LLAVE: "re_llave_de_prueba_0123",
      TALENTO_CORREO_DEL_EQUIPO_DIRECCION: " Equipo@Avisos.example.com ",
    };
    assert.deepStrictEqual(
      leerEntornoDePreparar({ ...BUEN_ENTORNO, ...bien }, []).correoDelEquipo,
      { llave: "re_llave_de_prueba_0123", direccion: "equipo@avisos.example.com" },
    );
    assert.isUndefined(leerEntornoDePreparar(BUEN_ENTORNO, []).correoDelEquipo);
    // Una sola: el correo queda apagado, y no se niega a preparar lo demás.
    for (const [variable, valor] of Object.entries(bien))
      assert.isUndefined(
        leerEntornoDePreparar({ ...BUEN_ENTORNO, [variable]: valor }, []).correoDelEquipo,
        variable,
      );
    for (const [variable, mal] of [
      ["TALENTO_CORREO_DEL_EQUIPO_LLAVE", 're_con"comillas y espacios'],
      ["TALENTO_CORREO_DEL_EQUIPO_DIRECCION", "Equipo <equipo@avisos.example.com>"],
    ] as const) {
      const m = falla({ ...BUEN_ENTORNO, ...bien, [variable]: mal });
      assert.include(m, variable);
      assert.notInclude(m, mal);
      assert.match(m, /No se tocó la base/);
    }
  });

  it("RF-TAL-52: lo del correo se guarda en las funciones de Supabase con los nombres que ellas leen, y sin repetir los valores", async () => {
    const guardados: Record<string, string>[] = [];
    const dicho: string[] = [];
    const guardar = async (s: Record<string, string>) => void guardados.push(s);
    const entrada = (extra: Record<string, string>) =>
      leerEntornoDePreparar({ ...BUEN_ENTORNO, ...extra }, []);
    await guardarElCorreoDelEquipo(
      entrada({
        TALENTO_CORREO_DEL_EQUIPO_LLAVE: "re_llave_de_prueba_0123",
        TALENTO_CORREO_DEL_EQUIPO_DIRECCION: "equipo@avisos.example.com",
      }),
      guardar,
      (l) => dicho.push(l),
    );
    assert.deepStrictEqual(guardados, [
      {
        CORREO_DEL_EQUIPO_LLAVE: "re_llave_de_prueba_0123",
        CORREO_DEL_EQUIPO_DIRECCION: "equipo@avisos.example.com",
      },
    ]);
    assert.deepStrictEqual(
      Object.keys(guardados[0] ?? {}).filter((k) => !(k in LO_DEL_CORREO_DEL_EQUIPO)),
      [],
    );
    // Sin algo, no guarda nada y dice que ese correo no sale.
    await guardarElCorreoDelEquipo(entrada({}), guardar, (l) => dicho.push(l));
    assert.lengthOf(guardados, 1);
    assert.include(dicho.at(-1) ?? "", "TALENTO_CORREO_DEL_EQUIPO_LLAVE");
    for (const valor of ["re_llave_de_prueba_0123", "equipo@avisos.example.com"])
      assert.notInclude(dicho.join("\n"), valor);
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

// El flujo del padrón (padron-sunat.yml) entra desde GitHub con dos direcciones
// que alguien tiene que poder escribir: la clave la elige el administrador, la
// guarda como secreto y la preparación se la pone al rol (RF-TAL-04).
// La forma de `openssl rand -hex 32`, inventadas para la prueba.
const CLAVE_DEL_FLUJO = "0123456789abcdef".repeat(4);
const OTRA_CLAVE = "fedcba9876543210".repeat(4);
const direccionDelFlujo = (rol: string, clave = CLAVE_DEL_FLUJO) =>
  `postgresql://${rol}.${REF}:${clave}@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`;

describe("RNF-SEG-05: las direcciones de los flujos de GitHub", () => {
  const [PADRON, VIGIA] = ROLES_DE_LOS_FLUJOS;

  it("RF-TAL-04: el padrón y la vigía tienen cada uno su rol y su secreto", () => {
    assert.deepStrictEqual(
      ROLES_DE_LOS_FLUJOS.map((r) => [r.rol, r.toma, r.secreto]),
      [
        ["coddvisor_entrada_padron", "coddvisor_padron", "BASE_DE_DATOS_URL_PADRON"],
        ["coddvisor_entrada_vigia", "coddvisor_trabajos", "BASE_DE_DATOS_URL_TRABAJOS"],
      ],
    );
  });

  it("RF-TAL-04: lee la clave de cada dirección, y sin secreto no pide nada", () => {
    const e = leerEntornoDePreparar(
      {
        ...BUEN_ENTORNO,
        [PADRON.secreto]: direccionDelFlujo(PADRON.rol),
        [VIGIA.secreto]: `${direccionDelFlujo(VIGIA.rol, OTRA_CLAVE)}?sslmode=require`,
      },
      [],
    );
    assert.deepStrictEqual(e.clavesDeLosFlujos, {
      [PADRON.rol]: CLAVE_DEL_FLUJO,
      [VIGIA.rol]: OTRA_CLAVE,
    });
    assert.deepStrictEqual(leerEntornoDePreparar(BUEN_ENTORNO, []).clavesDeLosFlujos, {});
  });

  it("RNF-SEG-05: una dirección que no cuadra detiene todo, dice cuál y no la repite", () => {
    const buena = direccionDelFlujo(VIGIA.rol);
    for (const [mala, que] of [
      [buena.replace(VIGIA.rol, "postgres"), /usuario/],
      [buena.replace("aws-0-sa-east-1", "aws-0-us-east-1"), /servidor/],
      [buena.replace(":5432/", ":9999/"), /puerto/],
      [direccionDelFlujo(VIGIA.rol, "corta"), /clave/],
      [direccionDelFlujo(VIGIA.rol, "a".repeat(32)), /clave/],
      [direccionDelFlujo(VIGIA.rol, CLAVE_DEL_FLUJO.toUpperCase()), /clave/],
      [buena.replace("/postgres", ""), /\/postgres/],
      // Con estos, quien conecta leería otra cosa que quien revisa.
      [buena.replace("/postgres", "\n/postgres"), /espacios/],
      [buena.replace("postgresql://", "postgresql:/\t/"), /espacios/],
      [`${buena}?sslmode=x://otro:clave@otro.example.com`, /sslmode/],
      [`${buena}?host=otro.example.com`, /sslmode/],
      [`no-es-una-direccion-${CLAVE_DEL_FLUJO}`, /forma/],
    ] as const) {
      const m = falla({ ...BUEN_ENTORNO, [VIGIA.secreto]: mala });
      assert.match(m, /BASE_DE_DATOS_URL_TRABAJOS/);
      assert.match(m, que);
      assert.notInclude(m, CLAVE_DEL_FLUJO);
      assert.notInclude(m, "corta");
    }
  });
});

describe("RNF-SEG-05: las claves de los flujos no se repiten", () => {
  const [PADRON, VIGIA] = ROLES_DE_LOS_FLUJOS;

  it("RNF-SEG-05: el padrón y la vigía no comparten clave", () => {
    const m = falla({
      ...BUEN_ENTORNO,
      [PADRON.secreto]: direccionDelFlujo(PADRON.rol),
      [VIGIA.secreto]: direccionDelFlujo(VIGIA.rol),
    });
    assert.match(m, /distinta/);
    assert.notInclude(m, CLAVE_DEL_FLUJO);
  });

  it("RNF-SEG-05: ninguna es la de quien migra", () => {
    const m = falla({
      ...BUEN_ENTORNO,
      TALENTO_MIGRAR_CONEXION: DEL_REPARTIDOR.replace(CLAVE, CLAVE_DEL_FLUJO),
      [PADRON.secreto]: direccionDelFlujo(PADRON.rol),
    });
    assert.match(m, /distinta/);
    assert.notInclude(m, CLAVE_DEL_FLUJO);
  });
});

describe("RNF-SEG-05: los roles con que entran los flujos de GitHub", () => {
  const informadas: string[] = [];
  const informar = (l: string) => informadas.push(l);
  const AMBAS = Object.fromEntries(ROLES_DE_LOS_FLUJOS.map((r) => [r.rol, CLAVE_DEL_FLUJO]));
  const verificadores = async () =>
    (
      await db.query<{ rol: string; clave: string; miembro: string }>(
        `select r.rolname as rol, a.rolpassword as clave,
                (select string_agg(g.rolname, ',') from pg_auth_members m join pg_roles g on g.oid = m.roleid where m.member = r.oid) as miembro
           from pg_roles r join pg_authid a on a.oid = r.oid
          where r.rolname = any($1) order by 1`,
        [ROLES_DE_LOS_FLUJOS.map((r) => r.rol)],
      )
    ).rows;

  it("RF-TAL-04: sin sus secretos no crea ningún rol y dice cuáles faltan", async () => {
    await prepararRolesDeLosFlujos(ejecutorDe(db), {}, informar);
    assert.deepStrictEqual(await verificadores(), []);
    for (const { secreto } of ROLES_DE_LOS_FLUJOS) assert.include(informadas.join(" "), secreto);
  });

  it("RF-TAL-04: con ellos, cada rol nace con su clave en forma SCRAM y solo toma lo suyo", async () => {
    await prepararRolesDeLosFlujos(ejecutorDe(db), AMBAS, informar);
    const filas = await verificadores();
    assert.deepStrictEqual(
      filas.map((f) => [f.rol, f.miembro]),
      ROLES_DE_LOS_FLUJOS.map((r) => [r.rol, r.toma]),
    );
    for (const f of filas) assert.match(f.clave, /^SCRAM-SHA-256\$4096:/);
    for (const l of informadas) {
      assert.notInclude(l, CLAVE_DEL_FLUJO);
      assert.notMatch(l, /SCRAM-SHA-256|postgres(ql)?:\/\//);
    }
  });

  it("RF-TAL-04: el rol del padrón puede tomar el de la carga, como lo hace la carga", async () => {
    const r = await db.query<{ puede: boolean }>(
      "select pg_has_role('coddvisor_entrada_padron', 'coddvisor_padron', 'SET') as puede",
    );
    assert.isTrue(r.rows[0]?.puede);
  });

  it("RNF-SEG-05: repetirlo con los mismos secretos no cambia nada de lo guardado", async () => {
    const antes = await verificadores();
    await prepararRolesDeLosFlujos(ejecutorDe(db), AMBAS, informar);
    assert.deepStrictEqual(await verificadores(), antes);
  });

  it("RNF-SEG-05: con otra clave en el secreto, el rol queda con ella: así se rota", async () => {
    const antes = await verificadores();
    await prepararRolesDeLosFlujos(
      ejecutorDe(db),
      { ...AMBAS, coddvisor_entrada_padron: OTRA_CLAVE },
      informar,
    );
    const despues = await verificadores();
    assert.notStrictEqual(despues[0]?.clave, antes[0]?.clave);
    assert.strictEqual(despues[1]?.clave, antes[1]?.clave);
  });

  it("RNF-SEG-05: uno con permisos de más detiene los flujos, sin frenar las claves del servidor", async () => {
    const antes = await verificadores();
    // Lo que puede hacer sobre sí mismo quien tenga esa clave.
    await db.exec("alter role coddvisor_entrada_vigia set statement_timeout = '1s'");
    let dijo = "";
    let guardado: Record<string, string> = {};
    try {
      await prepararRolesDeLosFlujos(ejecutorDe(db), AMBAS, informar).catch((e: Error) => {
        dijo = e.message;
      });
      await prepararClaves(
        ejecutorDe(db),
        {
          modo: "rotar",
          conexion: DEL_REPARTIDOR,
          proyecto: REF,
          cifrado: "require",
          guardarSecretos: async (s) => {
            guardado = s;
          },
        },
        informar,
      );
    } finally {
      await db.exec("alter role coddvisor_entrada_vigia reset statement_timeout");
    }
    assert.match(dijo, /coddvisor_entrada_vigia.*permisos de más/);
    assert.property(guardado, "BASE_DE_DATOS_URL");
    assert.deepStrictEqual(await verificadores(), antes);
  });
});
