// RF-TAL-23 y RF-TAL-17: un pedido repetido con el mismo op_id da lo mismo que
// uno solo (principio 7 de Talento). Cerrar un aviso (RF-TAL-23) y reportarlo
// (RF-TAL-17) se pueden mandar dos veces sin duplicar nada: la web los reintenta
// cuando se corta la red. Guardar un aviso también (principio 7), pero ningún
// caso de RF-TAL-03 pide el op_id repetido: su código va en el nombre porque el
// principio 1 de Talento pide uno, y la solicitud lo dice. Aquí corre el módulo
// solo sobre PGlite, que atiende una conexión: son pedidos seguidos, y NO prueban
// una carrera. Las carreras de verdad, con dos conexiones, van en
// aplicaciones/servidor/pruebas/carreras/ sobre PostgreSQL (hoy solo para
// publicar, postular y el perfil: guardar, cerrar y reportar a la vez no tienen
// prueba de carrera en ningún lado).
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  type Negocio,
  OPCION,
  type Quien,
  type ServidorDeEmpleo,
  servidorDeEmpleo,
} from "./apoyo.ts";

let s: ServidorDeEmpleo;
let n: Negocio;
let equipo: Quien;

const cuenta = async (sql: string, params: unknown[] = []) =>
  (await s.pg.query<{ n: number }>(sql, params)).rows[0]?.n;

beforeAll(async () => {
  s = await servidorDeEmpleo();
  n = await s.negocioNuevo();
  equipo = await s.equipo();
});
afterAll(async () => {
  await s.pg.close();
});

describe("RF-TAL-03 y principio 7: guardar un aviso con el mismo op_id", () => {
  const nuevo = () => ({
    id: crypto.randomUUID(),
    opId: crypto.randomUUID(),
    establecimientoId: n.local,
    oficio: "cocina",
    puesto: "Ayudante de cocina",
    tareas: "Picar y ordenar.",
    pideExperiencia: false,
    opciones: [OPCION],
  });
  const guardar = (cuerpo: object) =>
    s.pedir("/api/talento/avisos", n.dueno, { metodo: "POST", cuerpo });

  it("RF-TAL-03: dos veces seguidas responde lo mismo y deja un solo aviso con una sola opción", async () => {
    const cuerpo = nuevo();
    const primera = await guardar(cuerpo);
    const segunda = await guardar(cuerpo);
    assert.strictEqual(primera.status, 201);
    assert.strictEqual(segunda.status, 201);
    assert.deepStrictEqual(await segunda.json(), await primera.json());
    assert.strictEqual(
      await cuenta("select count(*)::int as n from empleo.aviso where id = $1", [cuerpo.id]),
      1,
    );
    assert.strictEqual(
      await cuenta(
        "select count(*)::int as n from empleo.aviso_opcion where aviso_id = $1 and estado = 'activo'",
        [cuerpo.id],
      ),
      1,
    );
    assert.strictEqual(
      await cuenta("select count(*)::int as n from empleo.operacion where op_id = $1", [
        cuerpo.opId,
      ]),
      1,
    );
  });

  it("RF-TAL-03: el mismo op_id de un negocio no se confunde con el de otro", async () => {
    const otro = await s.negocioNuevo();
    const cuerpo = nuevo();
    assert.strictEqual((await guardar(cuerpo)).status, 201);
    // El op_id es del negocio: otro negocio que lo repita por casualidad guarda lo suyo.
    const suyo = { ...nuevo(), opId: cuerpo.opId, establecimientoId: otro.local };
    const r = await s.pedir("/api/talento/avisos", otro.dueno, { metodo: "POST", cuerpo: suyo });
    assert.strictEqual(r.status, 201);
    assert.strictEqual(
      await cuenta("select count(*)::int as n from empleo.aviso where id = $1", [suyo.id]),
      1,
    );
  });
});

describe("RF-TAL-23: cerrar un aviso con el mismo op_id", () => {
  it("RF-TAL-23: cerrar dos veces con el mismo op_id responde lo mismo y cierra una vez", async () => {
    const id = await s.avisoVisible(n, equipo);
    const opId = crypto.randomUUID();
    const cerrar = () =>
      s.pedir(`/api/talento/avisos/${id}/cerrar`, n.dueno, {
        metodo: "POST",
        cuerpo: { opId, motivo: "termino", desde: "publicado" },
      });
    const primera = await cerrar();
    const segunda = await cerrar();
    assert.strictEqual(primera.status, 200);
    assert.strictEqual(segunda.status, 200);
    assert.deepStrictEqual(await segunda.json(), {
      id,
      situacion: "cerrado",
      avisadas: 0,
      yaEstaba: false,
    });
    assert.strictEqual(
      await cuenta("select count(*)::int as n from empleo.operacion where op_id = $1", [opId]),
      1,
    );
    const publico = await s.pedir(`/api/talento/publico/avisos/${id}`);
    assert.strictEqual(publico.status, 404, "un aviso cerrado ya no está a la vista");
  });
});

describe("RF-TAL-17: reportar un aviso con el mismo op_id", () => {
  let aviso: string;
  let motivo: string;
  const reportar = (opId: string, motivoDelReporte: string) =>
    s.pedir(`/api/talento/publico/avisos/${aviso}/reportes`, null, {
      metodo: "POST",
      cuerpo: { opId, motivo: motivoDelReporte },
    });
  const reportes = () =>
    cuenta(
      "select count(*)::int as n from control.reporte_de_aviso where aviso_publicado_id = $1",
      [aviso],
    );

  beforeAll(async () => {
    aviso = await s.avisoVisible(n, equipo);
    const catalogos = (await (await s.pedir("/api/talento/publico/catalogos")).json()) as {
      motivosDeReporte: { codigo: string }[];
    };
    assert.isAtLeast(
      catalogos.motivosDeReporte.length,
      2,
      "se necesitan dos motivos para probar otros datos",
    );
    motivo = catalogos.motivosDeReporte[0]?.codigo as string;
  });

  it("RF-TAL-17: repetir el reporte responde «recibido» las dos veces y suma uno solo", async () => {
    const opId = crypto.randomUUID();
    const antes = await reportes();
    const primera = await reportar(opId, motivo);
    const segunda = await reportar(opId, motivo);
    assert.strictEqual(primera.status, 202);
    assert.strictEqual(segunda.status, 202);
    assert.deepStrictEqual(await segunda.json(), { recibido: true });
    assert.strictEqual(await reportes(), (antes ?? 0) + 1);
  });

  it("RF-TAL-17: el mismo op_id con otro motivo se rechaza con 409 y no suma", async () => {
    const catalogos = (await (await s.pedir("/api/talento/publico/catalogos")).json()) as {
      motivosDeReporte: { codigo: string }[];
    };
    const otro = catalogos.motivosDeReporte.find((m) => m.codigo !== motivo)?.codigo as string;
    const opId = crypto.randomUUID();
    assert.strictEqual((await reportar(opId, motivo)).status, 202);
    const antes = await reportes();
    const r = await reportar(opId, otro);
    assert.strictEqual(r.status, 409);
    assert.strictEqual(
      ((await r.json()) as { clave: string }).clave,
      "talento.errores.operacion_repetida",
    );
    assert.strictEqual(await reportes(), antes);
  });
});
