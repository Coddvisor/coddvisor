// Una cuenta para cada lado (RF-TAL-60, R53): la de quien trabaja en un negocio
// no busca trabajo, y la de quien busca trabajo no registra un negocio. La
// regla nace apagada: aquí se enciende con su política, como lo hará su
// migración. Las cuentas que ya tenían las dos cosas se arman con la regla
// apagada, que es como nacieron.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, beforeEach, describe, it } from "vitest";
import { baseMigrada, cuentaDePrueba } from "./apoyo.ts";
import { comoElFlujo, copiar, listaDe, restaurar } from "./restaurar.ts";
import {
  aceptar as aceptarEntrevista,
  avisoVisible,
  conAppQueVale,
  type Equipo,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  guardarPerfil,
  integrante,
  leer,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postular,
  postularComo,
  proponer,
  responder,
  resumen,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
let otro: Negocio;
let aviso: string;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  otro = await negocioNuevo(db);
  aviso = await avisoVisible(db, otro, t);
});
afterAll(async () => {
  await db?.close();
});
beforeEach(() => regla(true));

/** Enciende o apaga la regla, como dueño de la base. */
async function regla(encendida: boolean): Promise<void> {
  await db.query("update empleo.politica set valor = $1 where clave = $2 and estado = 'activo'", [
    encendida ? 1 : 0,
    "talento.una_cuenta_por_lado",
  ]);
}

/** Corre algo con la regla apagada: así nacieron las cuentas con las dos cosas. */
async function antesDeLaRegla<T>(fn: () => Promise<T>): Promise<T> {
  await regla(false);
  try {
    return await fn();
  } finally {
    await regla(true);
  }
}

const uno = async <T>(sql: string, datos: unknown[] = []): Promise<T> =>
  Object.values((await db.query<Record<string, T>>(sql, datos)).rows[0] ?? {})[0] as T;

/** El código con que falla algo que abre y deshace su propia transacción, o null si no falla. */
async function codigoDe(fn: () => Promise<unknown>): Promise<string | null> {
  try {
    await fn();
    return null;
  } catch (e) {
    return (e as { code?: string }).code ?? String(e);
  }
}
const falla = (cuenta: string, fn: () => Promise<unknown>) =>
  codigoDe(() => enPersona(db, cuenta, fn));

const abrirNegocio = (ruc: string = `ruc-${crypto.randomUUID()}`, op = crypto.randomUUID()) =>
  uno<string>(
    "select identidad.abrir_negocio($1, 'N', $2, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
    [op, ruc],
  );

/** El negocio lee la postulación y la responde. */
const responderComo = (g: Negocio, id: string, toque: string) =>
  enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, toque);
  });

const situacionDe = (id: string) =>
  uno<string>("select situacion from empleo.postulacion where id = $1", [id]);
/** El aviso llega a su fin, como dueño de la base. */
async function vencerAviso(id: string): Promise<void> {
  for (const tabla of ["empleo.aviso", "empleo.aviso_publicado"])
    await db.query(
      `update ${tabla} set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 minute' where id = $1`,
      [id],
    );
}
const membresiaDe = (g: Negocio, cuenta: string) =>
  uno<string | undefined>(
    "select situacion from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
    [g.negocio, cuenta],
  );
const cambiar = (g: Negocio, cuenta: string, a: string) =>
  db.query(
    "update identidad.membresia set situacion = $3 where tenant_id = $1 and cuenta_id = $2",
    [g.negocio, cuenta, a],
  );

/** Una invitación de la dueña al correo de esa cuenta. Devuelve la huella de su enlace. */
async function invitar(g: Negocio, cuenta: string): Promise<string> {
  const token = resumen(crypto.randomUUID());
  await conAppQueVale(db, g.cuenta);
  // En el plan gratis solo entra la dueña.
  await db.query(
    `insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde)
       select $1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 minute'
        where not exists (select 1 from configuracion.plan_del_negocio where tenant_id = $1 and plan_codigo = 'contrata_seguido')`,
    [g.negocio],
  );
  await db.query(
    `insert into identidad.invitacion (tenant_id, id, correo, token_resumen, rol_codigo, vence_en, invito_membresia_id)
       select $1, nucleo.uuid_nuevo(), c.correo, $3, 'encargado', now() + interval '7 days', m.id
         from control.cuenta c, identidad.membresia m
        where c.id = $2 and m.tenant_id = $1 and m.cuenta_id = $4`,
    [g.negocio, cuenta, token, g.cuenta],
  );
  return token;
}

interface AlAceptar {
  retira: number;
  entrevistas: number;
  guardaElPerfil: boolean;
  enterado: string;
}
const alAceptar = (cuenta: string, g: Negocio) =>
  enPersona(db, cuenta, () => uno<AlAceptar>("select empleo.al_aceptar($1) as r", [g.negocio]));

/** Acepta como la ruta: deja lo leído en la transacción y llama a la puerta de identidad. */
const aceptar = (cuenta: string, g: Negocio, token: string, enterado: string | null) =>
  enPersona(db, cuenta, async () => {
    if (enterado !== null)
      await db.query("select set_config('coddvisor.enterado', $1, true)", [enterado]);
    return uno<string>("select identidad.aceptar_invitacion($1, $2) as m", [g.negocio, token]);
  });

interface MiLado {
  rige: boolean;
  trabaja: boolean;
  tienePerfil: boolean;
  enCurso: number;
  puedeRegistrar: boolean;
  porAvisar: boolean;
  seBorraEn: string | null;
}
const miLado = (cuenta: string) =>
  enPersona(db, cuenta, () => uno<MiLado>("select empleo.mi_lado() as l"));

describe("RF-TAL-60: de qué lado está una cuenta", () => {
  const trabaja = (cuenta: string) =>
    uno<boolean>("select identidad.trabaja_en_un_negocio($1)", [cuenta]);
  const esDuena = (cuenta: string) =>
    uno<boolean>("select identidad.es_duena_de_alguno($1)", [cuenta]);

  it("RF-TAL-60: activa y suspendida cuentan; de baja, no", async () => {
    const cuenta = await integrante(db, otro, "encargado");
    assert.isTrue(await trabaja(cuenta));
    await cambiar(otro, cuenta, "suspendida");
    assert.isTrue(await trabaja(cuenta));
    await cambiar(otro, cuenta, "de_baja");
    assert.isFalse(await trabaja(cuenta));
    assert.isFalse(await trabaja(await cuentaDePrueba(db)));
  });

  it("RF-TAL-60: la principal se reconoce sin ningún negocio abierto, y quien aceptó una invitación no lo es", async () => {
    assert.isTrue(await esDuena(otro.cuenta));
    assert.isFalse(await esDuena(await integrante(db, otro, "dueno")));
  });

  it("RF-TAL-20, RF-TAL-60: a quien suspenden no se le olvida el perfil por falta de uso", async () => {
    const cuenta = await integrante(db, otro, "encargado");
    await cambiar(otro, cuenta, "suspendida");
    assert.isTrue(await uno<boolean>("select identidad.es_integrante($1)", [cuenta]));
  });
});

describe("RF-TAL-60: buscar trabajo", () => {
  it("RF-TAL-60: con la regla apagada, nada cambia", async () => {
    await antesDeLaRegla(async () => {
      const g = await negocioNuevo(db);
      await enPersona(db, g.cuenta, () => guardarPerfil(db));
      assert.isString(await postularComo(db, g.cuenta, aviso));
      const persona = await personaConPerfil(db);
      const id = await postularComo(db, persona, aviso);
      const token = await invitar(g, persona);
      const leido = await alAceptar(persona, g);
      assert.deepEqual([leido.retira, leido.guardaElPerfil], [0, false]);
      await aceptar(persona, g, token, null);
      assert.equal(await situacionDe(id), "enviada");
      const conPerfil = await personaConPerfil(db);
      assert.isString(await enPersona(db, conPerfil, () => abrirNegocio()));
      assert.isFalse((await miLado(conPerfil)).rige);
    });
  });

  it("RF-TAL-60, RF-TAL-08: ni la dueña, ni el encargado, ni quien está suspendido postulan o guardan perfil", async () => {
    const encargado = await integrante(db, otro, "encargado");
    const suspendido = await integrante(db, otro, "encargado");
    await cambiar(otro, suspendido, "suspendida");
    const g = await negocioNuevo(db);
    for (const cuenta of [g.cuenta, encargado, suspendido]) {
      assert.equal(await falla(cuenta, () => guardarPerfil(db)), "CV480");
      assert.equal(await falla(cuenta, () => postular(db, aviso)), "CV480");
    }
  });

  it("RF-TAL-60: quien ya tenía las dos cosas responde lo suyo y no postula a otra; repetir lo ya enviado da lo mismo", async () => {
    const op = crypto.randomUUID();
    const g = await negocioNuevo(db);
    const id = await antesDeLaRegla(async () => {
      await enPersona(db, g.cuenta, () => guardarPerfil(db));
      return enPersona(db, g.cuenta, () => postular(db, aviso, op));
    });
    assert.equal(await enPersona(db, g.cuenta, () => postular(db, aviso, op)), id);
    const segundo = await avisoVisible(db, await negocioNuevo(db), t);
    assert.equal(await falla(g.cuenta, () => postular(db, segundo)), "CV480");
    const quedo = await enPersona(db, g.cuenta, () =>
      uno<string>("select empleo.retirar_postulacion($1, $2, 'enviada')", [
        crypto.randomUUID(),
        id,
      ]),
    );
    assert.equal(quedo, "retirada");
  });
});

describe("RF-TAL-60, RF-TAL-02: registrar un negocio", () => {
  const cuantos = () => uno<number>("select count(*)::int from nucleo.tenant");

  it("RF-TAL-60, RF-TAL-02: con perfil o una postulación no nace nada", async () => {
    const cuenta = await personaConPerfil(db);
    const antes = await cuantos();
    assert.equal(await falla(cuenta, () => abrirNegocio()), "CV481");
    await postularComo(db, cuenta, aviso);
    assert.equal(await falla(cuenta, () => abrirNegocio()), "CV481");
    assert.equal(await cuantos(), antes);
    assert.isFalse((await miLado(cuenta)).puedeRegistrar);
  });

  it("RF-TAL-60, RF-TAL-02: un RUC tomado y uno libre responden lo mismo", async () => {
    const ruc = `ruc-${crypto.randomUUID()}`;
    await enPersona(db, await cuentaDePrueba(db), () => abrirNegocio(ruc));
    const cuenta = await personaConPerfil(db);
    assert.equal(await falla(cuenta, () => abrirNegocio(ruc)), "CV481");
    assert.equal(await falla(cuenta, () => abrirNegocio()), "CV481");
  });

  it("RF-TAL-60, RF-TAL-02: sin nada, nace; olvidada, nace con la misma cuenta", async () => {
    assert.isString(await enPersona(db, await cuentaDePrueba(db), () => abrirNegocio()));
    // Integrante de otro negocio: olvidarse vacía lo de Talento y la cuenta sigue.
    const cuenta = await antesDeLaRegla(async () => {
      const c = await integrante(db, otro, "encargado");
      await enPersona(db, c, () => guardarPerfil(db));
      return c;
    });
    assert.equal(await falla(cuenta, () => abrirNegocio()), "CV481");
    await enPersona(db, cuenta, () =>
      db.query("select empleo.olvidar_persona($1)", [crypto.randomUUID()]),
    );
    assert.isString(await enPersona(db, cuenta, () => abrirNegocio()));
  });

  it("RF-TAL-60: una dueña que ya tenía las dos cosas sí registra otro", async () => {
    const g = await negocioNuevo(db);
    await antesDeLaRegla(() => enPersona(db, g.cuenta, () => guardarPerfil(db)));
    assert.isTrue((await miLado(g.cuenta)).puedeRegistrar);
    assert.isString(await enPersona(db, g.cuenta, () => abrirNegocio()));
  });

  it("RF-TAL-60: el disparador corre después de la copia, que es la que traba a la persona", async () => {
    const { rows } = await db.query<{ tgname: string }>(
      `select tgname from pg_trigger where tgrelid = 'identidad.membresia'::regclass
          and tgname in ('copia_en_el_indice', 'el_lado_de_la_cuenta') order by tgname`,
    );
    assert.deepEqual(
      rows.map((r) => r.tgname),
      ["copia_en_el_indice", "el_lado_de_la_cuenta"],
    );
  });
});

describe("RF-TAL-02: lo que no pasa las reglas al registrar", () => {
  it("RF-TAL-02: un distrito fuera de la lista se rechaza antes que nada", async () => {
    const ruc = `ruc-${crypto.randomUUID()}`;
    await enPersona(db, await cuentaDePrueba(db), () => abrirNegocio(ruc));
    await db.query(
      "insert into nucleo.division_territorial (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente) values ('XB', 'XB-01', 'Uno', 'Uno', 'prueba', '2026-01-01')",
    );
    const cuenta = await cuentaDePrueba(db);
    const pais = (r: string) =>
      falla(cuenta, () =>
        db.query(
          "select identidad.abrir_negocio($1, 'N', $2, 'XB', 'L', 'D', 'Distrito', 'XB-99', 'UTC')",
          [crypto.randomUUID(), r],
        ),
      );
    await enPersona(db, await cuentaDePrueba(db), () =>
      db.query(
        "select identidad.abrir_negocio($1, 'N', $2, 'XB', 'L', 'D', 'Distrito', 'XB-01', 'UTC')",
        [crypto.randomUUID(), ruc],
      ),
    );
    assert.equal(await pais(ruc), "CV192");
    assert.equal(await pais(`ruc-${crypto.randomUUID()}`), "CV192");
  });
});

describe("RF-TAL-60, RF-TAL-18: dejar un negocio", () => {
  interface Lugar {
    negocio_id: string;
    nombre: string;
    situacion: string;
    es_principal: boolean;
    version: number;
    roles: string[];
  }
  const misLugares = (cuenta: string) =>
    enPersona(
      db,
      cuenta,
      async () => (await db.query<Lugar>("select * from identidad.mis_lugares()")).rows,
    );
  const versionDe = async (cuenta: string, g: Negocio) =>
    (await misLugares(cuenta)).find((l) => l.negocio_id === g.negocio)?.version ?? 0;
  const dejar = (cuenta: string, g: Negocio, version: number, op = crypto.randomUUID()) =>
    enPersona(db, cuenta, () =>
      uno<number>("select identidad.dejar_negocio($1, $2, $3) as v", [op, g.negocio, version]),
    );

  it("RF-TAL-60, RF-TAL-18: queda de baja, activo o suspendido, y sin sus roles ni las invitaciones que mandó", async () => {
    for (const situacion of ["activa", "suspendida"]) {
      const g = await negocioNuevo(db);
      const cuenta = await integrante(db, g, "encargado");
      if (situacion === "suspendida") await cambiar(g, cuenta, "suspendida");
      const [lugar] = await misLugares(cuenta);
      assert.deepInclude(lugar, {
        negocio_id: g.negocio,
        situacion,
        es_principal: false,
        roles: ["identidad.roles.encargado"],
      });
      await db.query(
        `insert into identidad.invitacion (tenant_id, id, correo, token_resumen, rol_codigo, vence_en, invito_membresia_id)
           select $1, nucleo.uuid_nuevo(), 'otra@ejemplo.com', $3, 'vendedor', now() + interval '7 days', m.id
             from identidad.membresia m where m.tenant_id = $1 and m.cuenta_id = $2`,
        [g.negocio, cuenta, resumen(crypto.randomUUID())],
      );
      await dejar(cuenta, g, lugar?.version ?? 0);
      assert.equal(await membresiaDe(g, cuenta), "de_baja");
      assert.deepEqual(await misLugares(cuenta), []);
      assert.equal(
        await uno<number>(
          `select (select count(*)::int from identidad.asignacion a join identidad.membresia m on m.tenant_id = a.tenant_id and m.id = a.membresia_id
                    where m.tenant_id = $1 and m.cuenta_id = $2 and a.estado = 'activo')
                + (select count(*)::int from identidad.invitacion i where i.tenant_id = $1 and i.situacion = 'pendiente')`,
          [g.negocio, cuenta],
        ),
        0,
      );
      // Los sellos dicen que fue ella.
      assert.equal(
        await uno<string>(
          "select actualizado_por from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
          [g.negocio, cuenta],
        ),
        cuenta,
      );
    }
  });

  it("RF-TAL-60, RF-NEG-04: la dueña principal no puede, y sigue siéndolo", async () => {
    const g = await negocioNuevo(db);
    const [lugar] = await misLugares(g.cuenta);
    assert.isTrue(lugar?.es_principal);
    assert.equal(await codigoDe(() => dejar(g.cuenta, g, lugar?.version ?? 0)), "CV483");
    assert.equal(await membresiaDe(g, g.cuenta), "activa");
  });

  it("RF-TAL-60: repetirlo da lo mismo, con el mismo número o con otro", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await integrante(db, g, "encargado");
    const version = await versionDe(cuenta, g);
    const op = crypto.randomUUID();
    const quedo = await dejar(cuenta, g, version, op);
    assert.isAbove(quedo, version);
    assert.equal(await dejar(cuenta, g, version, op), quedo);
    assert.equal(await dejar(cuenta, g, version), quedo);
    assert.equal(await codigoDe(() => dejar(cuenta, g, version + 1, op)), "CV051");
  });

  it("RF-TAL-60: un pedido atrasado no saca a quien volvió", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await integrante(db, g, "encargado");
    const version = await versionDe(cuenta, g);
    const op = crypto.randomUUID();
    await dejar(cuenta, g, version, op);
    await aceptar(cuenta, g, await invitar(g, cuenta), null);
    // El mismo pedido, repetido, y otro que vio el negocio antes de irse.
    await dejar(cuenta, g, version, op);
    assert.equal(await codigoDe(() => dejar(cuenta, g, version)), "CV057");
    assert.equal(await membresiaDe(g, cuenta), "activa");
  });

  it("RF-TAL-60: de baja del único negocio vuelve su perfil; con dos, no", async () => {
    const [g, h] = [await negocioNuevo(db), await negocioNuevo(db)];
    const cuenta = await personaConPerfil(db);
    await aceptar(cuenta, g, await invitar(g, cuenta), null);
    await aceptar(cuenta, h, await invitar(h, cuenta), null);
    assert.lengthOf(await misLugares(cuenta), 2);
    const aviso2 = await avisoVisible(db, otro, t);
    await dejar(cuenta, g, await versionDe(cuenta, g));
    assert.equal(await falla(cuenta, () => postular(db, aviso2)), "CV480");
    await dejar(cuenta, h, await versionDe(cuenta, h));
    assert.deepInclude(await miLado(cuenta), { trabaja: false, tienePerfil: true });
    assert.isString(await postularComo(db, cuenta, aviso2));
  });

  it("RF-TAL-60: de un negocio donde nunca estuvo o que no existe, lo mismo; y nunca saca a otra persona", async () => {
    const g = await negocioNuevo(db);
    const suya = await integrante(db, g, "encargado");
    const ajena = await cuentaDePrueba(db);
    assert.equal(await codigoDe(() => dejar(ajena, g, 1)), "CV090");
    assert.equal(
      await codigoDe(() => dejar(ajena, { ...g, negocio: crypto.randomUUID() }, 1)),
      "CV090",
    );
    assert.deepEqual(await misLugares(ajena), []);
    assert.equal(await membresiaDe(g, suya), "activa");
    // Con un negocio abierto no se llama: es de la persona.
    assert.equal(
      await codigoDe(() =>
        enNegocio(db, g, () => db.query("select * from identidad.mis_lugares()")),
      ),
      "CV090",
    );
  });
});

describe("RF-TAL-60, RF-TAL-18: aceptar una invitación", () => {
  /** Una persona con su postulación al negocio que la invita y a otros dos. */
  async function invitada() {
    const g = await negocioNuevo(db);
    const cuenta = await personaConPerfil(db);
    const aqui = await postularComo(db, cuenta, await avisoVisible(db, g, t));
    const fuera = [
      await postularComo(db, cuenta, aviso),
      await postularComo(db, cuenta, await avisoVisible(db, await negocioNuevo(db), t)),
    ];
    return { g, cuenta, aqui, fuera, token: await invitar(g, cuenta) };
  }

  it("RF-TAL-60, RF-TAL-18, RF-TAL-09: se retiran las otras y la de ese negocio queda", async () => {
    const { g, cuenta, aqui, fuera, token } = await invitada();
    await responderComo(otro, fuera[0] as string, "para_la_proxima");
    const leido = await alAceptar(cuenta, g);
    assert.deepEqual([leido.retira, leido.guardaElPerfil], [2, true]);
    const m = await aceptar(cuenta, g, token, leido.enterado);
    for (const id of fuera) assert.equal(await situacionDe(id), "retirada");
    assert.equal(await situacionDe(aqui), "enviada");
    assert.equal(await falla(cuenta, () => postular(db, aviso)), "CV480");
    assert.deepInclude(await miLado(cuenta), { trabaja: true, tienePerfil: true, enCurso: 1 });
    // Repetirlo da lo mismo.
    assert.equal(await aceptar(cuenta, g, token, leido.enterado), m);
    assert.equal(await situacionDe(aqui), "enviada");
  });

  it("RF-TAL-60, EX-04: aceptar sin haber leído lo que se retira se rechaza, también si cambió", async () => {
    const { g, cuenta, fuera, token } = await invitada();
    const intentar = (enterado: string | null) =>
      codigoDe(() => aceptar(cuenta, g, token, enterado));
    assert.equal(await intentar(null), "CV482");
    const leido = await alAceptar(cuenta, g);
    const nueva = await postularComo(db, cuenta, await avisoVisible(db, await negocioNuevo(db), t));
    assert.equal(await intentar(leido.enterado), "CV482");
    for (const id of [...fuera, nueva]) assert.equal(await situacionDe(id), "enviada");
    assert.isUndefined(await membresiaDe(g, cuenta));
    await aceptar(cuenta, g, token, (await alAceptar(cuenta, g)).enterado);
    assert.equal(await situacionDe(nueva), "retirada");
  });

  it("RF-TAL-60: si aceptar falla, no se retira nada", async () => {
    const { g, cuenta, fuera, token } = await invitada();
    const leido = await alAceptar(cuenta, g);
    const codigo = await codigoDe(() =>
      enPersona(db, cuenta, async () => {
        await db.query("select set_config('coddvisor.enterado', $1, true)", [leido.enterado]);
        await db.query("select identidad.aceptar_invitacion($1, $2)", [g.negocio, token]);
        await db.query("select 1/0");
      }),
    );
    assert.equal(codigo, "22012");
    for (const id of fuera) assert.equal(await situacionDe(id), "enviada");
  });

  it("RF-TAL-60: sin nada que retirar, se acepta sin haber leído nada", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await personaConPerfil(db);
    assert.isString(await aceptar(cuenta, g, await invitar(g, cuenta), null));
  });

  it("RF-TAL-60: quien ya estaba del lado del negocio no pierde ninguna", async () => {
    const { cuenta, id } = await antesDeLaRegla(async () => {
      const c = await integrante(db, otro, "encargado");
      await enPersona(db, c, () => guardarPerfil(db));
      const ajeno = await avisoVisible(db, await negocioNuevo(db), t);
      return { cuenta: c, id: await postularComo(db, c, ajeno) };
    });
    const g = await negocioNuevo(db);
    const token = await invitar(g, cuenta);
    assert.equal((await alAceptar(cuenta, g)).retira, 0);
    await aceptar(cuenta, g, token, null);
    assert.equal(await situacionDe(id), "enviada");
  });

  it("RF-TAL-60: volver después de una baja también retira, y reactivar a un suspendido no", async () => {
    const { g, cuenta, aqui, token } = await invitada();
    await aceptar(cuenta, g, token, (await alAceptar(cuenta, g)).enterado);
    await cambiar(g, cuenta, "suspendida");
    await cambiar(g, cuenta, "activa");
    assert.equal(await situacionDe(aqui), "enviada");
    await db.query(
      "select identidad.quitar_acceso_de(tenant_id, id, 'de_baja') from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
      [g.negocio, cuenta],
    );
    const id = await postularComo(db, cuenta, await avisoVisible(db, await negocioNuevo(db), t));
    const otraVez = await invitar(g, cuenta);
    const leido = await alAceptar(cuenta, g);
    assert.equal(leido.retira, 1);
    await aceptar(cuenta, g, otraVez, leido.enterado);
    assert.equal(await situacionDe(id), "retirada");
  });
});

describe("RF-TAL-60: lo que se lee antes de aceptar", () => {
  it("RF-TAL-60, EX-04: si entre leer y aceptar hay una entrevista, lo leído ya no vale; al leerlo otra vez lo dice, y aceptar la cancela", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    const token = await invitar(g, cuenta);
    const antes = await alAceptar(cuenta, g);
    assert.deepInclude(antes, { retira: 1, entrevistas: 0 });
    await responderComo(otro, id, "me_interesa");
    const cita = await enNegocio(db, otro, () => proponer(db, id));
    await enPersona(db, cuenta, () => aceptarEntrevista(db, cita));
    assert.equal(await codigoDe(() => aceptar(cuenta, g, token, antes.enterado)), "CV482");
    assert.equal((await entrevista(db, cita)).situacion, "aceptada");
    const ahora = await alAceptar(cuenta, g);
    assert.deepInclude(ahora, { retira: 1, entrevistas: 1 });
    await aceptar(cuenta, g, token, ahora.enterado);
    assert.deepInclude(await entrevista(db, cita), {
      situacion: "cancelada",
      lado_que_cancelo: "persona",
    });
  });

  it("RF-TAL-60, RF-TAL-09: la que terminó con su aviso también se retira: sale de su lista y su copia se vacía", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await personaConPerfil(db);
    const vencido = await avisoVisible(db, await negocioNuevo(db), t);
    const id = await postularComo(db, cuenta, vencido);
    await vencerAviso(vencido);
    const token = await invitar(g, cuenta);
    await aceptar(cuenta, g, token, (await alAceptar(cuenta, g)).enterado);
    const { rows } = await db.query<{ situacion: string; quitada: boolean; vacia: boolean }>(
      "select situacion, quitada_en is not null as quitada, copia is null as vacia from empleo.postulacion where id = $1",
      [id],
    );
    assert.deepEqual(rows, [{ situacion: "aviso_vencido", quitada: true, vacia: true }]);
  });

  it("RF-TAL-60: sin una invitación vigente a su correo no dice nada, exista o no el negocio", async () => {
    const cuenta = await personaConPerfil(db);
    await postularComo(db, cuenta, aviso);
    const pedir = (negocio: string) =>
      falla(cuenta, () => db.query("select empleo.al_aceptar($1)", [negocio]));
    assert.equal(await pedir(otro.negocio), "CV043");
    assert.equal(await pedir(crypto.randomUUID()), "CV043");
    await invitar(otro, await cuentaDePrueba(db));
    assert.equal(await pedir(otro.negocio), "CV043");
  });

  it("RF-TAL-60: el id de su rol nace antes de retirar lo de otros: la distancia entre los ids no lo cuenta", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await personaConPerfil(db);
    await postularComo(db, cuenta, aviso);
    const token = await invitar(g, cuenta);
    const m = await aceptar(cuenta, g, token, (await alAceptar(cuenta, g)).enterado);
    const antes = await uno<boolean>(
      `select a.id < (select min(e.id::text) from empleo.postulacion_evento e
                       where e.cuenta_id = $2 and e.hacia = 'retirada')::uuid
         from identidad.asignacion a where a.membresia_id = $1`,
      [m, cuenta],
    );
    assert.isTrue(antes);
  });
});

describe("RF-TAL-60, RF-TAL-20: el perfil de la dueña se borra", () => {
  const leerAviso = (cuenta: string) =>
    enPersona(db, cuenta, () => uno<Date>("select empleo.leer_aviso_de_borrado()"));
  /** El trabajo, como lo llama el servidor. */
  async function trabajo(): Promise<number> {
    await db.exec("begin");
    await db.exec("set local role coddvisor_trabajos");
    const n = await uno<number>("select empleo.trabajo_borrar_perfiles(100)");
    await db.exec("commit");
    return n;
  }
  const vencer = (cuenta: string) =>
    db.query(
      "update empleo.perfil_postulante set se_borra_en = now() - interval '1 minute' where cuenta_id = $1",
      [cuenta],
    );
  const tienePerfil = async (cuenta: string) => (await miLado(cuenta)).tienePerfil;
  async function duenaConPerfil() {
    const g = await negocioNuevo(db);
    await antesDeLaRegla(() => enPersona(db, g.cuenta, () => guardarPerfil(db)));
    return g;
  }

  it("RF-TAL-60, RF-TAL-20: se borra pasado el plazo desde que lo leyó, y repetir la lectura no corre la fecha", async () => {
    const { cuenta } = await duenaConPerfil();
    assert.deepInclude(await miLado(cuenta), { porAvisar: true, seBorraEn: null });
    const fecha = await leerAviso(cuenta);
    const dias = (fecha.getTime() - Date.now()) / 86_400_000;
    assert.isTrue(dias > 29.9 && dias < 30.1, `a los ${dias} días`);
    assert.deepEqual(await leerAviso(cuenta), fecha);
    assert.equal(await trabajo(), 0);
    assert.isTrue(await tienePerfil(cuenta));
    await vencer(cuenta);
    assert.equal(await trabajo(), 1);
    assert.isFalse(await tienePerfil(cuenta));
    const quedo = await uno<number>(
      "select count(*)::int from empleo.perfil_postulante where cuenta_id = $1",
      [cuenta],
    );
    assert.equal(quedo, 0);
    // Su cuenta y su negocio siguen.
    assert.equal(await uno("select estado from control.cuenta where id = $1", [cuenta]), "activo");
    assert.equal(await trabajo(), 0);
  });

  it("RF-TAL-60: sin leerlo, con algo en curso o si es de un integrante, no", async () => {
    const sinLeer = await duenaConPerfil();
    await trabajo();
    assert.isTrue(await tienePerfil(sinLeer.cuenta));

    const conAlgo = await duenaConPerfil();
    await leerAviso(conAlgo.cuenta);
    await antesDeLaRegla(() => postularComo(db, conAlgo.cuenta, aviso));
    await vencer(conAlgo.cuenta);
    assert.equal(await trabajo(), 0);
    // La fecha se quita: el plazo empieza otra vez cuando vuelva a leer el aviso.
    assert.deepInclude(await miLado(conAlgo.cuenta), { tienePerfil: true, seBorraEn: null });
    assert.equal(
      await falla(conAlgo.cuenta, () => db.query("select empleo.leer_aviso_de_borrado()")),
      "CV484",
    );

    const empleado = await antesDeLaRegla(async () => {
      const c = await integrante(db, otro, "dueno");
      await enPersona(db, c, () => guardarPerfil(db));
      return c;
    });
    assert.isFalse((await miLado(empleado)).porAvisar);
    assert.equal(
      await falla(empleado, () => db.query("select empleo.leer_aviso_de_borrado()")),
      "CV484",
    );
  });

  it("RF-TAL-60: si algo volvió a estar en curso después de leer el aviso, el plazo empieza otra vez", async () => {
    const { cuenta } = await duenaConPerfil();
    const g = await negocioNuevo(db);
    const suyo = await avisoVisible(db, g, t);
    const id = await antesDeLaRegla(() => postularComo(db, cuenta, suyo));
    await vencerAviso(suyo);
    assert.deepInclude(await miLado(cuenta), { enCurso: 0, porAvisar: true });
    await leerAviso(cuenta);
    // El negocio publica otra vez su aviso vencido, y recién entonces responde.
    await enNegocio(db, g, () =>
      db.query("select empleo.publicar_aviso($1, $2, 'publicado')", [crypto.randomUUID(), suyo]),
    );
    assert.deepInclude(await miLado(cuenta), { enCurso: 1, seBorraEn: null });
    await responderComo(g, id, "para_la_proxima");
    assert.deepInclude(await miLado(cuenta), { porAvisar: true, seBorraEn: null });
    await vencer(cuenta);
    assert.equal(await trabajo(), 0);
    assert.deepInclude(await miLado(cuenta), { tienePerfil: true, porAvisar: true });
    // Leerlo otra vez da un plazo entero.
    assert.isAbove((await leerAviso(cuenta)).getTime(), Date.now() + 29 * 86_400_000);
  });

  it("RF-TAL-60: el trabajo quita la fecha apenas algo vuelve a estar en curso, sin esperar a que venza", async () => {
    const { cuenta } = await duenaConPerfil();
    await leerAviso(cuenta);
    await antesDeLaRegla(() => postularComo(db, cuenta, aviso));
    assert.equal(await trabajo(), 0);
    assert.isNull(
      await uno("select se_borra_en from empleo.perfil_postulante where cuenta_id = $1", [cuenta]),
    );
  });

  it("RF-TAL-60: si la regla se apaga y se enciende, la fecha vieja no borra un perfil guardado después", async () => {
    const { cuenta } = await duenaConPerfil();
    await leerAviso(cuenta);
    await vencer(cuenta);
    await antesDeLaRegla(() =>
      enPersona(db, cuenta, async () => {
        const version = await uno<number>("select (empleo.mi_perfil() ->> 'version')::int");
        await guardarPerfil(db, { presentacion: "Lo escribí después" }, version);
      }),
    );
    assert.equal(await trabajo(), 0);
    assert.isTrue(await tienePerfil(cuenta));
  });

  it("RF-TAL-60, RF-TAL-20: quien deja su trabajo después de años sin entrar recupera su perfil, y no se le olvida esa noche", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await personaConPerfil(db);
    await aceptar(cuenta, g, await invitar(g, cuenta), null);
    await db.exec("alter table control.cuenta disable trigger all");
    await db.query(
      "update control.cuenta set creado_en = now() - interval '900 days' where id = $1",
      [cuenta],
    );
    await db.exec("alter table control.cuenta enable trigger all");
    await db.query(
      "select identidad.quitar_acceso_de(tenant_id, id, 'de_baja') from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
      [g.negocio, cuenta],
    );
    await db.exec("begin; set local role coddvisor_trabajos");
    await db.query("select empleo.trabajo_anonimizar_vencidos(500, null, true)");
    await db.exec("commit");
    assert.isTrue(await tienePerfil(cuenta));
  });

  it("RF-TAL-60: con la regla apagada, el trabajo no borra", async () => {
    const { cuenta } = await duenaConPerfil();
    await leerAviso(cuenta);
    await vencer(cuenta);
    await antesDeLaRegla(async () => assert.equal(await trabajo(), 0));
    assert.isTrue(await tienePerfil(cuenta));
    await trabajo();
  });

  it("RF-TAL-60: «Para la próxima» no está en curso y «Me interesa» sí", async () => {
    const { cuenta } = await duenaConPerfil();
    const id = await antesDeLaRegla(() => postularComo(db, cuenta, aviso));
    assert.equal((await miLado(cuenta)).enCurso, 1);
    await responderComo(otro, id, "me_interesa");
    assert.deepInclude(await miLado(cuenta), { enCurso: 1, porAvisar: false });
    const g = await negocioNuevo(db);
    const segunda = await duenaConPerfil();
    const suya = await antesDeLaRegla(async () =>
      postularComo(db, segunda.cuenta, await avisoVisible(db, g, t)),
    );
    await responderComo(g, suya, "para_la_proxima");
    assert.deepInclude(await miLado(segunda.cuenta), { enCurso: 0, porAvisar: true });
  });

  it("RF-TAL-16, RF-TAL-60: olvidar vacía también la fecha del borrado", async () => {
    const { cuenta } = await duenaConPerfil();
    await leerAviso(cuenta);
    const id = await uno<string>("select id from empleo.perfil_postulante where cuenta_id = $1", [
      cuenta,
    ]);
    await enPersona(db, cuenta, () =>
      db.query("select empleo.olvidar_persona($1)", [crypto.randomUUID()]),
    );
    const fila = (
      await db.query<{ estado: string; se_borra_en: Date | null; nombre: string | null }>(
        "select estado, se_borra_en, nombre from empleo.perfil_postulante where id = $1",
        [id],
      )
    ).rows[0];
    assert.deepEqual(fila, { estado: "eliminado", se_borra_en: null, nombre: null });
  });
});

describe("RF-TAL-60: lo que se dice de una cuenta", () => {
  it("RF-TAL-60: mi_lado habla solo de quien pregunta, y no se llama con un negocio abierto por otra persona", async () => {
    const cuenta = await personaConPerfil(db);
    assert.deepInclude(await miLado(cuenta), {
      rige: true,
      trabaja: false,
      tienePerfil: true,
      puedeRegistrar: false,
      porAvisar: false,
    });
    assert.deepInclude(await miLado(await cuentaDePrueba(db)), {
      trabaja: false,
      tienePerfil: false,
      puedeRegistrar: true,
    });
    // Con el negocio abierto, la dueña lee lo suyo y nada de su equipo.
    const encargado = await integrante(db, otro, "encargado");
    await antesDeLaRegla(() => enPersona(db, encargado, () => guardarPerfil(db)));
    const suyo = await enNegocio(db, otro, () => uno<MiLado>("select empleo.mi_lado()"));
    assert.isFalse(suyo.tienePerfil);
  });
});

describe("RF-TAL-16, RF-TAL-60: restaurar una copia", () => {
  it("RF-TAL-16, RF-TAL-60: al restaurar, ninguna cuenta queda con las dos cosas", async () => {
    // Una aceptó la invitación después de la copia; a la otra le dieron de baja después.
    const g = await negocioNuevo(db);
    const acepta = await personaConPerfil(db);
    const id = await postularComo(db, acepta, aviso);
    const token = await invitar(g, acepta);
    const seVa = await integrante(db, g, "encargado");
    const copia = await copiar(db);

    await aceptar(acepta, g, token, (await alAceptar(acepta, g)).enterado);
    await db.query(
      "select identidad.quitar_acceso_de(tenant_id, id, 'de_baja') from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
      [g.negocio, seVa],
    );
    await enPersona(db, seVa, () => guardarPerfil(db));
    const lista = await listaDe(db);

    const otra = await restaurar(copia);
    try {
      await comoElFlujo(otra, () =>
        otra.query("select empleo.volver_a_olvidar($1::jsonb)", [JSON.stringify(lista)]),
      );
      const { rows } = await otra.query<{ trabaja: boolean; vivas: number; perfil: boolean }>(
        `select identidad.trabaja_en_un_negocio(c) as trabaja,
                (select count(*)::int from empleo.postulacion where cuenta_id = c and situacion = 'enviada') as vivas,
                exists (select 1 from empleo.perfil_postulante where cuenta_id = c) as perfil
           from unnest($1::uuid[]) with ordinality as x(c, n) order by n`,
        [[acepta, seVa]],
      );
      assert.deepEqual(rows, [
        // Se perdió su invitación aceptada: vuelve a buscar trabajo, y lo retirado sigue retirado.
        { trabaja: false, vivas: 0, perfil: true },
        { trabaja: false, vivas: 0, perfil: false },
      ]);
      const quedo = await otra.query<{ situacion: string }>(
        "select situacion from empleo.postulacion where id = $1",
        [id],
      );
      assert.equal(quedo.rows[0]?.situacion, "retirada");
    } finally {
      await otra.close();
    }
  });
});
