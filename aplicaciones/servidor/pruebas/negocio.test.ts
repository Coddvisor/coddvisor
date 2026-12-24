// Abrir el negocio por el servidor, y elegirlo como negocio activo.

import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { ENCABEZADO_DE_LA_CUENTA, ENCABEZADO_DEL_NEGOCIO } from "@coddvisor/identidad/servidor";
import { PAIS, RUC_DE_PRUEBA, rucDePrueba } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Navegador,
  negocioDePrueba,
  negocioEnPeru,
  perfil,
  permitirAlta,
  type Servidor,
  servidorEnPGlite,
} from "./apoyo.ts";
import {
  avisoEnviado,
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  olvidarLocales,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let s: Servidor & { pg: PGlite };

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  s = await servidorEnPGlite();
});

async function comoDueno<T>(fn: () => Promise<T>): Promise<T> {
  await s.pg.exec("reset role");
  try {
    return await fn();
  } finally {
    await s.pg.exec("set role coddvisor_autenticacion");
  }
}
const contar = (sql: string, params: unknown[] = []) =>
  comoDueno(async () =>
    Number((await s.pg.query<{ n: string }>(`select count(*) as n ${sql}`, params)).rows[0]?.n),
  );

async function personaQueEntro(): Promise<Navegador> {
  const p = perfil();
  await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
  const n = new Navegador(s.app);
  await n.entrar(google, p);
  return n;
}

describe("RF-TAL-02: abrir mi negocio por el servidor", () => {
  it("RF-TAL-02: abrir mi negocio crea la empresa, el local y el dueño principal; el mismo op_id no abre dos", async () => {
    const n = await personaQueEntro();
    const pedido = negocioDePrueba();
    const primera = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(pedido),
    });
    expect(primera.status).toBe(201);
    const cuerpo = (await primera.json()) as { negocioId: string };
    // Repetir con el mismo op_id responde lo mismo y no abre otro.
    const segunda = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(pedido),
    });
    expect(segunda.status).toBe(201);
    expect(await segunda.json()).toEqual(cuerpo);
    expect(await contar("from nucleo.tenant")).toBe(1);
    expect(await contar("from nucleo.empresa where tenant_id = $1", [cuerpo.negocioId])).toBe(1);
    expect(
      await contar("from nucleo.establecimiento where tenant_id = $1", [cuerpo.negocioId]),
    ).toBe(1);
    expect(
      await contar("from identidad.membresia where tenant_id = $1 and es_principal", [
        cuerpo.negocioId,
      ]),
    ).toBe(1);
    // Queda como su negocio activo, y lo ve.
    const cuenta = (await (await n.pedir("/api/cuenta")).json()) as { negocioActivo: string };
    expect(cuenta.negocioActivo).toBe(cuerpo.negocioId);
    const mio = await n.pedir("/api/negocio");
    expect(mio.status).toBe(200);
    expect(await mio.json()).toMatchObject({
      id: cuerpo.negocioId,
      nombre: pedido.nombre,
      empresa: pedido.empresa,
      locales: [
        {
          nombre: pedido.local.nombre,
          direccion: pedido.local.direccion,
          distrito: pedido.local.distrito,
        },
      ],
    });
  });

  it("RF-TAL-02: el local se abre con el nombre de su distrito, sin su código", async () => {
    const n = await personaQueEntro();
    const pedido = negocioDePrueba();
    const r = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify({
        ...pedido,
        local: { ...pedido.local, distrito: "San Juan de Lurigancho" },
      }),
    });
    expect(r.status).toBe(201);
    const { negocioId } = (await r.json()) as { negocioId: string };
    const local = await comoDueno(() =>
      s.pg.query<{ distrito: string; division_territorial: string | null }>(
        "select distrito, division_territorial from nucleo.establecimiento where tenant_id = $1",
        [negocioId],
      ),
    );
    expect(local.rows).toEqual([
      { distrito: "San Juan de Lurigancho", division_territorial: null },
    ]);
  });

  it("RF-TAL-02: sin distrito no abre nada y responde con su clave", async () => {
    const n = await personaQueEntro();
    const pedido = negocioDePrueba();
    const r = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify({ ...pedido, local: { ...pedido.local, distrito: " " } }),
    });
    expect(r.status).toBe(400);
    expect(((await r.json()) as { clave: string }).clave).toBe("identidad.errores.datos_invalidos");
    expect(await contar("from nucleo.tenant")).toBe(0);
  });

  it("RF-TAL-02: un pedido inválido no abre nada y responde con su clave", async () => {
    const n = await personaQueEntro();
    const r = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify({ ...negocioDePrueba(), opId: "no-es-un-uuid" }),
    });
    expect(r.status).toBe(400);
    expect(((await r.json()) as { clave: string }).clave).toBe("identidad.errores.datos_invalidos");
    expect(await contar("from nucleo.tenant")).toBe(0);
  });

  it("RF-TAL-02: elegir un negocio ajeno responde 404, como si no existiera", async () => {
    const duena = await personaQueEntro();
    const { negocioId } = (await (
      await duena.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify(negocioDePrueba()),
      })
    ).json()) as { negocioId: string };
    const ajena = await personaQueEntro();
    const r = await ajena.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId }),
    });
    expect(r.status).toBe(404);
    expect(((await r.json()) as { clave: string }).clave).toBe("identidad.errores.no_encontrado");
    const sinNegocio = await ajena.pedir("/api/negocio");
    expect(sinNegocio.status).toBe(404);
    // La dueña sí lo elige.
    const ok = await duena.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId }),
    });
    expect(ok.status).toBe(200);
  });
});

describe("RF-TAL-02: al volver a entrar, el negocio sigue ahí", () => {
  /** La misma persona de Google, desde un navegador sin cookies. */
  async function entrarDeNuevo(p: ReturnType<typeof perfil>): Promise<Navegador> {
    const n = new Navegador(s.app);
    await n.entrar(google, p);
    return n;
  }
  async function conAlta(): Promise<{ p: ReturnType<typeof perfil>; n: Navegador }> {
    const p = perfil();
    await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
    return { p, n: await entrarDeNuevo(p) };
  }
  async function abrir(n: Navegador): Promise<string> {
    const r = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(negocioDePrueba()),
    });
    expect(r.status, await r.clone().text()).toBe(201);
    return ((await r.json()) as { negocioId: string }).negocioId;
  }
  const activo = async (n: Navegador) =>
    ((await (await n.pedir("/api/cuenta")).json()) as { negocioActivo: string | null })
      .negocioActivo;

  it("RF-TAL-02: quien ya abrió su negocio y entra otra vez lo ve sin volver a registrarlo", async () => {
    const { p, n } = await conAlta();
    const negocioId = await abrir(n);
    const otro = await entrarDeNuevo(p);
    expect(await activo(otro)).toBe(negocioId);
    const mio = await otro.pedir("/api/negocio");
    expect(mio.status).toBe(200);
    expect(await mio.json()).toMatchObject({ id: negocioId });
  });

  it("RF-TAL-02: con dos negocios, al volver no se elige ninguno", async () => {
    const { p, n } = await conAlta();
    await abrir(n);
    await abrir(n);
    expect(await activo(await entrarDeNuevo(p))).toBeNull();
  });

  it("RF-TAL-02: sin negocio no se elige ninguno, ni el de otra persona", async () => {
    const duena = await conAlta();
    await abrir(duena.n);
    const { n } = await conAlta();
    expect(await activo(n)).toBeNull();
    expect((await n.pedir("/api/negocio")).status).toBe(404);
  });

  it("RF-TAL-02: con la sesión abierta antes de abrir el negocio en otro equipo, también lo ve", async () => {
    const { p, n: celular } = await conAlta();
    expect(await activo(celular)).toBeNull();
    const negocioId = await abrir(await entrarDeNuevo(p));
    expect(await activo(celular)).toBe(negocioId);
  });
});

describe("RF-TAL-02: el RUC se revisa al abrir el negocio, antes de tocar la base", () => {
  /** El pedido de un negocio del país del padrón, con el RUC que se le dé. */
  const pedidoConRuc = (ruc: string, pais: string = PAIS) => {
    const p = negocioDePrueba();
    return { ...p, empresa: { identificadorTributario: ruc, paisCodigo: pais } };
  };
  const abrir = (n: Navegador, pedido: unknown) =>
    n.pedir("/api/negocios", { method: "POST", body: JSON.stringify(pedido) });
  /** Todo lo que abrir un negocio escribe: ninguna fila queda si el RUC no pasa. */
  const filas = async () => ({
    tenant: await contar("from nucleo.tenant"),
    empresa: await contar("from nucleo.empresa"),
    local: await contar("from nucleo.establecimiento"),
    membresia: await contar("from identidad.membresia"),
    alta: await contar("from control.alta_de_negocio"),
  });
  const NADA = { tenant: 0, empresa: 0, local: 0, membresia: 0, alta: 0 };

  it("RF-TAL-02: un RUC con el dígito mal no deja nada en la base y el error nombra el campo RUC", async () => {
    const n = await personaQueEntro();
    const r = await abrir(n, pedidoConRuc("20131312956"));
    expect(r.status).toBe(422);
    expect(r.headers.get("content-type")).toContain("application/problem+json");
    expect(await r.json()).toEqual({
      type: "about:blank",
      title: "identidad.errores.ruc_mal_escrito",
      status: 422,
      clave: "identidad.errores.ruc_mal_escrito",
      detalle: ["ruc"],
    });
    expect(await filas()).toEqual(NADA);
  });

  it("RF-TAL-02: diez números, un prefijo desconocido, letras o un guion suelto tampoco registran nada", async () => {
    const n = await personaQueEntro();
    // «30131312951» cierra su dígito, pero la SUNAT no da el prefijo 30.
    for (const ruc of ["2013131295", "30131312951", "2013131295x", "20-", "000000000000"]) {
      const r = await abrir(n, pedidoConRuc(ruc));
      expect(r.status, ruc).toBe(422);
      expect(((await r.json()) as { detalle: string[] }).detalle, ruc).toEqual(["ruc"]);
    }
    expect(await filas()).toEqual(NADA);
  });

  it("RF-TAL-02: un RUC con espacios o guiones se registra limpio", async () => {
    const n = await personaQueEntro();
    const r = await abrir(n, pedidoConRuc(" 20 131312955\n"));
    expect(r.status, await r.clone().text()).toBe(201);
    const guardado = await comoDueno(() =>
      s.pg.query<{ identificador_tributario: string }>(
        "select identificador_tributario from nucleo.empresa",
      ),
    );
    expect(guardado.rows).toEqual([{ identificador_tributario: "20131312955" }]);
    const mio = (await (await n.pedir("/api/negocio")).json()) as {
      empresa: { identificadorTributario: string };
    };
    expect(mio.empresa.identificadorTributario).toBe("20131312955");
  });

  it("RF-TAL-02: repetir el pedido con el mismo op_id, con espacios, devuelve el mismo negocio", async () => {
    const n = await personaQueEntro();
    const pedido = pedidoConRuc("20 131312955");
    const primera = await abrir(n, pedido);
    expect(primera.status).toBe(201);
    const segunda = await abrir(n, pedido);
    expect(segunda.status).toBe(201);
    expect(await segunda.json()).toEqual(await primera.json());
    expect((await filas()).tenant).toBe(1);
  });

  it("RF-TAL-02: escribir el RUC de otro negocio con espacios no esquiva «un RUC, un negocio»", async () => {
    const duena = await personaQueEntro();
    expect((await abrir(duena, pedidoConRuc("20131312955"))).status).toBe(201);
    const otra = await personaQueEntro();
    const r = await abrir(otra, pedidoConRuc("20 1313 12955"));
    expect(r.status).toBe(409);
    expect(((await r.json()) as { clave: string }).clave).toBe(
      "identidad.errores.identificador_con_otro_negocio",
    );
    expect((await filas()).tenant).toBe(1);
  });

  it("RF-TAL-02: un RUC bien escrito que nadie consultó pasa: registrar no depende del padrón", async () => {
    const n = await personaQueEntro();
    // Ninguna consulta del padrón corre aquí: el padrón de la prueba está vacío.
    for (const ruc of [
      RUC_DE_PRUEBA.activo,
      rucDePrueba("noHabido"),
      rucDePrueba("personaNatural"),
    ]) {
      const r = await abrir(n, pedidoConRuc(ruc));
      expect(r.status, ruc).toBe(201);
    }
  });

  it("RF-TAL-02: un país sin regla de identificador no abre negocios, aunque el RUC esté bien escrito", async () => {
    const n = await personaQueEntro();
    // El país lo manda quien pide y la base no lo revisa: sin esto, cambiar el
    // código de país bastaría para esquivar la regla del RUC.
    const r = await abrir(n, pedidoConRuc("20131312955", "ZZ"));
    expect(r.status).toBe(422);
    const cuerpo = (await r.json()) as { clave: string; detalle?: string[] };
    expect(cuerpo.clave).toBe("identidad.errores.pais_sin_regla_de_identificador");
    expect(cuerpo.detalle).toBeUndefined();
    expect(await filas()).toEqual(NADA);
  });

  it("RF-TAL-02: llegado al tope de negocios de la cuenta, el siguiente no se registra y dice a quién escribir", async () => {
    const n = await personaQueEntro();
    for (let i = 0; i < 3; i++) expect((await abrir(n, negocioDePrueba())).status).toBe(201);
    const antes = await filas();

    const r = await abrir(n, negocioDePrueba());

    expect(r.status).toBe(409);
    expect(((await r.json()) as { clave: string }).clave).toBe(
      "identidad.errores.tope_de_negocios",
    );
    expect(await filas()).toEqual(antes);
  });

  it("RF-TAL-02: la forma del pedido se revisa antes que el RUC: un pedido roto sigue siendo 400", async () => {
    const n = await personaQueEntro();
    const r = await abrir(n, { ...pedidoConRuc("20131312956"), opId: "no-es-un-uuid" });
    expect(r.status).toBe(400);
    expect(((await r.json()) as { clave: string }).clave).toBe("identidad.errores.datos_invalidos");
  });
});

// R21 de Talento, T44 a T47: la única persona de un negocio, que ya pidió que la
// olviden, borra además la dirección de sus locales.
describe("RF-TAL-16, RF-TAL-32: borrar la dirección de los locales por el servidor", () => {
  let e: Escenario;
  beforeAll(async () => {
    e = await escenarioEnPGlite(google);
  });
  const post = (g: Negocio, ruta: string, cuerpo: unknown) =>
    g.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
  const olvidarme = async (g: Negocio) => {
    const r = await post(g, "/api/talento/olvidarme", { opId: crypto.randomUUID() });
    expect(r.status, await r.clone().text()).toBe(200);
  };
  const uso = (g: Negocio, local = g.localId) =>
    g.n.pedir(`/api/talento/negocio/locales/${local}/uso`);
  const locales = async (g: Negocio) =>
    ((await (await g.n.pedir("/api/negocio")).json()) as { locales: { id: string }[] }).locales;

  it("RF-TAL-16: borra los locales y dice cuántos; el mismo op_id responde lo mismo", async () => {
    const g = await negocio(e);
    await olvidarme(g);
    const opId = crypto.randomUUID();
    const primera = await olvidarLocales(g, opId);
    expect(primera.status, await primera.clone().text()).toBe(200);
    expect(await primera.json()).toEqual({ locales: 1 });
    const segunda = await olvidarLocales(g, opId);
    expect(segunda.status).toBe(200);
    expect(await segunda.json()).toEqual({ locales: 1 });
    const filas = await e.dueno<{ olvidados: number }>(
      "select count(*)::int as olvidados from nucleo.establecimiento where tenant_id = $1 and olvidado_en is not null and nombre is null",
      [g.negocioId],
    );
    expect(filas).toEqual([{ olvidados: 1 }]);
  });

  it("RF-TAL-16: sin su op_id responde 400 y no borra nada", async () => {
    const g = await negocio(e);
    await olvidarme(g);
    for (const cuerpo of [{}, { opId: "no-es-un-uuid" }]) {
      const r = await g.n.pedir("/api/negocio/locales/olvidar", {
        method: "POST",
        headers: { [ENCABEZADO_DE_LA_CUENTA]: g.cuenta, [ENCABEZADO_DEL_NEGOCIO]: g.negocioId },
        body: JSON.stringify(cuerpo),
      });
      expect(r.status).toBe(400);
      expect((await problema(r)).clave).toBe("identidad.errores.datos_invalidos");
    }
    expect(await locales(g)).toHaveLength(1);
  });

  it("RF-TAL-16: quien no es la única persona del negocio recibe 403, y quien no administra, también", async () => {
    const g = await negocio(e);
    const encargada = await integrante(e, g, "encargado");
    await olvidarme(g);
    const r = await olvidarLocales(g);
    expect(r.status).toBe(403);
    expect((await problema(r)).clave).toBe("identidad.errores.negocio_con_otra_persona");
    const suya = await olvidarLocales(encargada);
    expect(suya.status).toBe(403);
    expect((await problema(suya)).clave).toBe("identidad.errores.sin_permiso");
    expect(await locales(g)).toHaveLength(1);
  });

  it("RF-TAL-16: quien no pidió antes que la olviden recibe 409 y no borra nada", async () => {
    const g = await negocio(e);
    const r = await olvidarLocales(g);
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("identidad.errores.falta_olvidar_sus_datos");
    expect(await locales(g)).toHaveLength(1);
  });

  it("RF-TAL-16, RNF-SEG-01: repetido con otro negocio activo, o sin decir en cuál está, no borra los locales de ninguno más", async () => {
    // Lo trajo la revisión adversaria: el pedido lleva solo su op_id, y borrar no se deshace.
    const bodega = await negocio(e);
    const abierto = await post(bodega, "/api/negocios", negocioEnPeru(rucDePrueba("activo")));
    expect(abierto.status, await abierto.clone().text()).toBe(201);
    const { negocioId: taller } = (await abierto.json()) as { negocioId: string };
    const activar = async (negocioId: string) =>
      expect((await post(bodega, "/api/sesion/negocio", { negocioId })).status).toBe(200);
    await olvidarme(bodega);
    await activar(bodega.negocioId);
    const opId = crypto.randomUUID();
    expect(await (await olvidarLocales(bodega, opId)).json()).toEqual({ locales: 1 });
    // En otra pestaña pasó al taller, y la primera repite el mismo pedido.
    await activar(taller);
    const repetida = await olvidarLocales(bodega, opId);
    expect(repetida.status).toBe(409);
    expect((await problema(repetida)).clave).toBe("identidad.errores.otro_negocio_activo");
    const sinDecirlo = await post(bodega, "/api/negocio/locales/olvidar", { opId });
    expect(sinDecirlo.status).toBe(400);
    expect((await problema(sinDecirlo)).clave).toBe("identidad.errores.pestana_sin_datos");
    const vivos = await e.dueno<{ n: number }>(
      "select count(*)::int as n from nucleo.establecimiento where tenant_id = $1 and estado = 'activo'",
      [taller],
    );
    expect(vivos).toEqual([{ n: 1 }]);
  });

  it("RF-TAL-16: dice antes lo que cierra: los avisos abiertos y las citas en el local, sin guardarse en caché", async () => {
    const g = await negocio(e);
    await avisoVisible(e, g);
    const r = await uso(g);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(await r.json()).toEqual({
      revisado: false,
      avisosAbiertos: 1,
      citasPendientes: 0,
      postulantesEnCurso: 0,
    });
  });

  it("RF-TAL-16: el uso de un local ajeno responde 404, sin permiso 403 y con un id inválido 400", async () => {
    const [g, otro] = [await negocio(e), await negocio(e)];
    const ajeno = await uso(g, otro.localId);
    expect(ajeno.status).toBe(404);
    expect((await problema(ajeno)).clave).toBe("identidad.errores.no_encontrado");
    const encargada = await integrante(e, g, "encargado");
    const sinPermiso = await uso(encargada);
    expect(sinPermiso.status).toBe(403);
    expect((await problema(sinPermiso)).clave).toBe("identidad.errores.sin_permiso");
    expect((await uso(g, "no-es-un-uuid")).status).toBe(400);
  });

  it("RF-TAL-32: un negocio sin locales lo dice con la lista vacía, no publica y puede sumar uno", async () => {
    const g = await negocio(e);
    const { id: aviso, situacion } = await avisoEnviado(g);
    expect(situacion).toBe("en_revision");
    await olvidarme(g);
    expect((await olvidarLocales(g)).status).toBe(200);
    expect(await locales(g)).toEqual([]);

    const publicar = await post(g, `/api/talento/avisos/${aviso}/publicar`, {
      opId: crypto.randomUUID(),
    });
    expect(publicar.status).toBe(409);
    expect((await problema(publicar)).clave).toBe("talento.errores.aviso_sin_local");

    const suma = await post(g, "/api/negocio/locales", {
      opId: crypto.randomUUID(),
      nombre: "Local nuevo",
      direccion: "Jirón Unión 200",
      distrito: "Breña",
      zonaHoraria: "America/Lima",
    });
    expect(suma.status, await suma.clone().text()).toBe(201);
    const { id } = (await suma.json()) as { id: string };
    expect(await locales(g)).toMatchObject([{ id }]);
  });
});
