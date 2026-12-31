// RF-TAL-47 (R39, T7 a T9): escribirle a Coddvisor por las rutas. Quien entró envía; el equipo que revisa lo ve en la
// cola, lo abre y lo marca. Las reglas (tope, repetir, vaciar) las prueba la base; aquí, lo que responde cada ruta.
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import type { Catalogos } from "../contratos/aviso.ts";
import type { MensajeACoddvisor } from "../contratos/escribanos.ts";
import { type Quien, type ServidorDeEmpleo, servidorDeEmpleo } from "./apoyo.ts";

let s: ServidorDeEmpleo;
let revisa: Quien;
beforeAll(async () => {
  s = await servidorDeEmpleo();
  await s.pg.exec(`
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
    values ('XA', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Lima', null, 'zona de prueba') on conflict do nothing`);
  revisa = await s.equipo();
});
afterAll(async () => {
  await s?.pg.close();
});

const RUTA = "/api/talento/mensajes";
const EQUIPO = "/api/equipo/talento/mensajes";
const TEXTO = "No puedo guardar mi perfil desde ayer.";
const pedido = (cambios: object = {}) => ({
  opId: crypto.randomUUID(),
  pais: "XA",
  asunto: "algo_no_funciona",
  texto: TEXTO,
  ...cambios,
});
const enviar = (
  quien: Quien | null,
  cambios: object = {},
  cabeceras: Record<string, string> = {},
) => s.pedir(RUTA, quien, { metodo: "POST", cuerpo: pedido(cambios), cabeceras });
const problemaDe = async (r: Response) => (await r.json()) as { clave: string; detalle?: string[] };
const guardados = async (quien: Quien) =>
  (
    await s.pg.query<{ id: string }>(
      "select id from control.mensaje_a_coddvisor where cuenta_id = $1 order by enviado_en, id",
      [quien.cuenta],
    )
  ).rows.map((f) => f.id);
const enviado = async (quien: Quien) => {
  assert.strictEqual((await enviar(quien)).status, 201);
  return (await guardados(quien)).at(-1) as string;
};
const anotadas = async (id: string) =>
  (
    await s.pg.query<{ puerta: string }>(
      "select puerta from control.lectura_del_equipo where mensaje_id = $1 order by id",
      [id],
    )
  ).rows.map((f) => f.puerta);

describe("RF-TAL-47: enviar un mensaje a Coddvisor", () => {
  it("RF-TAL-47: los catálogos públicos traen los asuntos en su orden y el largo que pide la política", async () => {
    const c = (await (await s.pedir("/api/talento/publico/catalogos")).json()) as Catalogos;
    assert.deepStrictEqual(
      c.escribanos?.asuntos.map((a) => a.codigo),
      [
        "una_consulta",
        "algo_no_funciona",
        "una_sugerencia",
        "algo_sospechoso",
        "cerrar_mi_negocio",
      ],
    );
    assert.deepStrictEqual(c.escribanos?.largos, [{ pais: null, minimo: 5, maximo: 1000 }]);
  });

  it("RF-TAL-47, RF-TAL-62: un asunto aparte no sale en la lista de Escríbanos, se puede enviar y el equipo lo recibe", async () => {
    await s.pg.query(
      "insert into empleo.asunto_de_mensaje (codigo, clave_de_texto, orden, es_elegible) values ('de_otra_pantalla', 'x.y', 9, false)",
    );
    const c = (await (await s.pedir("/api/talento/publico/catalogos")).json()) as Catalogos;
    assert.notInclude(c.escribanos?.asuntos.map((a) => a.codigo) ?? [], "de_otra_pantalla");
    assert.deepStrictEqual(c.escribanos?.asuntosAparte, [
      { codigo: "de_otra_pantalla", clave: "x.y" },
    ]);
    const quien = await s.persona();
    const r = await enviar(quien, { asunto: "de_otra_pantalla" });
    assert.strictEqual(r.status, 201, await r.clone().text());
    const [id] = await guardados(quien);
    const abierto = (await (await s.pedir(`${EQUIPO}/${id}`, revisa)).json()) as MensajeACoddvisor;
    assert.strictEqual(abierto.asunto, "de_otra_pantalla");
  });

  it("RF-TAL-47: un país con su propio largo lo dice, y lo que no cambia sigue el de todo país", async () => {
    await s.pg.query(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XZ', 'talento.letras_maximas_del_mensaje', '2026-12-02', 300, 'prueba')",
    );
    const c = (await (await s.pedir("/api/talento/publico/catalogos")).json()) as Catalogos;
    assert.deepInclude(c.escribanos?.largos ?? [], { pais: "XZ", minimo: 5, maximo: 300 });
  });

  it("RF-TAL-47: quien entró lo envía y repetirlo no guarda otro", async () => {
    const quien = await s.persona();
    const opId = crypto.randomUUID();
    const r = await enviar(quien, { opId });
    assert.strictEqual(r.status, 201);
    assert.strictEqual(r.headers.get("cache-control"), "private, no-store");
    assert.deepStrictEqual(await r.json(), { recibido: true });
    assert.strictEqual((await enviar(quien, { opId })).status, 201);
    assert.lengthOf(await guardados(quien), 1);
    const otro = await enviar(quien, { opId, texto: "Otro mensaje distinto" });
    assert.strictEqual(otro.status, 409);
  });

  it("RF-TAL-47, RF-TAL-25: sin haber entrado, o desde otro sitio, no se envía", async () => {
    assert.strictEqual((await enviar(null)).status, 403);
    const quien = await s.persona();
    for (const sitio of ["cross-site", "same-site"])
      assert.strictEqual((await enviar(quien, {}, { "sec-fetch-site": sitio })).status, 403);
    assert.deepStrictEqual(await guardados(quien), []);
  });

  it("RF-TAL-47: corto, largo, en blanco o con un asunto ajeno responde 400 y dice qué falta", async () => {
    const quien = await s.persona();
    const con = async (cambios: object) => {
      const r = await enviar(quien, cambios);
      assert.strictEqual(r.status, 400);
      return problemaDe(r);
    };
    // Los espacios de adentro y las letras que no se ven no cuentan.
    for (const texto of ["", "hola", "   hola   ", "a b c", "\u200bhola", "\u200b".repeat(6)]) {
      const p = await con({ texto });
      assert.strictEqual(p.clave, "talento.errores.mensaje_corto");
      assert.deepStrictEqual(p.detalle, ["5"]);
    }
    const mil = "a".repeat(1000);
    for (const texto of [`${mil}a`, `\u00a0${mil}\u00a0`, mil.repeat(21)]) {
      const largo = await con({ texto });
      assert.strictEqual(largo.clave, "talento.errores.mensaje_largo");
      assert.deepStrictEqual(largo.detalle, ["1000"]);
    }
    for (const cambios of [
      { asunto: "otra_cosa" },
      { asunto: "" },
      { pais: "peru" },
      { opId: "1" },
    ])
      assert.strictEqual((await con(cambios)).clave, "talento.errores.datos_invalidos");
    assert.deepStrictEqual(await guardados(quien), []);
    // Mil letras que ocupan dos lugares cada una siguen siendo mil letras.
    assert.strictEqual((await enviar(quien, { texto: "😀".repeat(1000) })).status, 201);
  });

  it("RF-TAL-47: el reintento de uno ya guardado se reconoce aunque el largo que se pide haya cambiado", async () => {
    const quien = await s.persona();
    const repetido = { opId: crypto.randomUUID(), pais: "XY", texto: "a".repeat(400) };
    await s.pg.exec(`
      insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
      values ('XY', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Lima', null, 'zona de prueba')`);
    assert.strictEqual((await enviar(quien, repetido)).status, 201);
    await s.pg.exec(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XY', 'talento.letras_maximas_del_mensaje', '2026-12-02', 300, 'prueba')",
    );
    assert.strictEqual((await enviar(quien, repetido)).status, 201);
    assert.lengthOf(await guardados(quien), 1);
    const nuevo = await enviar(quien, { ...repetido, opId: crypto.randomUUID() });
    assert.deepStrictEqual((await problemaDe(nuevo)).detalle, ["300"]);
  });

  it("RF-TAL-47: pasado el tope del día responde 429 y dice desde cuándo puede volver a escribir", async () => {
    const quien = await s.persona();
    for (let i = 0; i < 5; i++) assert.strictEqual((await enviar(quien)).status, 201);
    const r = await enviar(quien);
    assert.strictEqual(r.status, 429);
    const p = await problemaDe(r);
    assert.strictEqual(p.clave, "talento.errores.tope_de_mensajes_a_coddvisor");
    assert.lengthOf(p.detalle ?? [], 1);
    assert.isAbove(Date.parse(p.detalle?.[0] as string), Date.now());
  });

  it("RF-TAL-47: un país donde no está Talento responde 503 y habla de escribir, no de publicar", async () => {
    const r = await enviar(await s.persona(), { pais: "ZZ" });
    assert.strictEqual(r.status, 503);
    assert.strictEqual((await problemaDe(r)).clave, "talento.errores.escribir_no_disponible");
  });
});

describe("RF-TAL-47, RF-TAL-25: el equipo lee y marca", () => {
  it("RF-TAL-47: la cola trae los mensajes, el más antiguo primero, sin quién ni qué; y no se anota como leído", async () => {
    const [a, b] = [await enviado(await s.persona()), await enviado(await s.persona())];
    const r = await s.pedir("/api/equipo/talento/revisiones", revisa);
    const { mensajes, casos } = (await r.json()) as {
      mensajes: { id: string }[];
      casos: unknown[];
    };
    assert.isArray(casos);
    const ids = mensajes.map((m) => m.id);
    assert.isBelow(ids.indexOf(a), ids.indexOf(b));
    assert.isAtLeast(ids.indexOf(a), 0);
    for (const m of mensajes) assert.sameMembers(Object.keys(m), ["id", "asunto", "enviadoEn"]);
    assert.deepStrictEqual(await anotadas(a), []);
  });

  it("RF-TAL-47: abrir uno da el texto tal cual, a quién responder y su negocio, sin caché, y queda anotado", async () => {
    const g = await s.negocioNuevo();
    const texto = "<script>alert(1)</script> & «hola»";
    assert.strictEqual((await enviar(g.dueno, { texto })).status, 201);
    const id = (await guardados(g.dueno))[0] as string;
    const r = await s.pedir(`${EQUIPO}/${id}`, revisa);
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.headers.get("cache-control"), "private, no-store");
    const m = (await r.json()) as MensajeACoddvisor;
    assert.strictEqual(m.texto, texto);
    assert.strictEqual(m.situacion, "pendiente");
    assert.deepStrictEqual(m.negocios, ["N"]);
    assert.include(m.correo ?? "", "@");
    assert.strictEqual(new Date(m.enviadoEn).toISOString(), m.enviadoEn);
    assert.deepStrictEqual(await anotadas(id), ["mensaje"]);
  });

  it("RF-TAL-47: marcarlo lo saca de la cola; repetirlo da lo mismo y a otra persona le dice que ya se respondió", async () => {
    const id = await enviado(await s.persona());
    const marcar = (t: Quien) => s.pedir(`${EQUIPO}/${id}/respondido`, t, { metodo: "POST" });
    for (let i = 0; i < 2; i++) {
      const r = await marcar(revisa);
      assert.strictEqual(r.status, 200);
      assert.deepStrictEqual(await r.json(), { id, situacion: "respondido" });
    }
    const otra = await marcar(await s.equipo());
    assert.strictEqual(otra.status, 409);
    assert.strictEqual((await problemaDe(otra)).clave, "talento.errores.mensaje_ya_respondido");
    const cola = await s.pedir("/api/equipo/talento/revisiones", revisa);
    const { mensajes } = (await cola.json()) as { mensajes: { id: string }[] };
    assert.notInclude(
      mensajes.map((m) => m.id),
      id,
    );
    assert.deepStrictEqual(await anotadas(id), ["mensaje_respondido"]);
  });

  it("RF-TAL-47: uno que no existe o ya se vació responde 404 con su propio texto", async () => {
    const quien = await s.persona();
    const id = await enviado(quien);
    await s.pg.query("select empleo.olvidar_persona_de($1, false)", [quien.cuenta]);
    for (const cual of [id, crypto.randomUUID()])
      for (const r of [
        await s.pedir(`${EQUIPO}/${cual}`, revisa),
        await s.pedir(`${EQUIPO}/${cual}/respondido`, revisa, { metodo: "POST" }),
      ]) {
        assert.strictEqual(r.status, 404);
        assert.strictEqual((await problemaDe(r)).clave, "talento.errores.mensaje_no_encontrado");
      }
  });

  it("RF-TAL-47, RF-TAL-25: solo cifras, un negocio, una persona o un pedido de otro sitio no lo leen ni lo marcan", async () => {
    const quien = await s.persona();
    const id = await enviado(quien);
    const cifras = await s.equipo("solo_cifras");
    const g = await s.negocioNuevo();
    const sinPaso = { ...(await s.equipo()), sesion: crypto.randomUUID() };
    for (const t of [cifras, g.dueno, quien, sinPaso]) {
      for (const existe of [id, crypto.randomUUID()]) {
        const r = await s.pedir(`${EQUIPO}/${existe}`, t);
        assert.strictEqual(r.status, 404);
        // La misma respuesta exista o no: no dice qué hay.
        assert.strictEqual((await problemaDe(r)).clave, "talento.errores.panel_no_encontrado");
      }
      const m = await s.pedir(`${EQUIPO}/${id}/respondido`, t, { metodo: "POST" });
      assert.strictEqual(m.status, 404);
    }
    const cabeceras = { "sec-fetch-site": "cross-site" };
    assert.strictEqual((await s.pedir(`${EQUIPO}/${id}`, revisa, { cabeceras })).status, 403);
    assert.strictEqual(
      (await s.pedir(`${EQUIPO}/${id}/respondido`, revisa, { metodo: "POST", cabeceras })).status,
      403,
    );
    assert.deepStrictEqual(await anotadas(id), []);
  });

  it("RF-TAL-47: lo anotado nombra el mensaje", async () => {
    const id = await enviado(await s.persona());
    await s.pedir(`${EQUIPO}/${id}`, revisa);
    const r = await s.pedir("/api/equipo/talento/anotado", await s.equipo("administrador"));
    const { filas } = (await r.json()) as { filas: { mensajeId: string | null; puerta: string }[] };
    assert.strictEqual(filas.find((f) => f.mensajeId === id)?.puerta, "mensaje");
  });
});
