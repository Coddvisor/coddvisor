// La puerta identidad.detallar_rubro y la función que anexa en el libro,
// configuracion.anotar_detalle_del_rubro (decisión del fundador del
// 28-nov-2026), contra la base en memoria: con el rol de entrada del servicio y
// su firma, como la llama el servicio, en la misma transacción que abre el
// negocio. Anexa en la elección del dueño y no deja el negocio abierto; se puede
// repetir, también en otra transacción; sin texto no anota nada; rechaza un
// texto nuevo para una elección de otra transacción, un rubro que no lo permite,
// una elección de otro, un texto de otro largo o con espacios, una firma que no
// es del servicio y un negocio ya abierto.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Transaccion } from "#nucleo";
import { abrirNegocio, abrirNegocioNuevo, campoTexto, campoTextoOpcional, campoUuid, detallarRubro, type DetalleDelRubro, type Firmador, type IdsDelNegocioNuevo } from "#modulos/identidad";
import { codigoDeError, comoServicio, crearBase, llaveDelPortero, nuevaCuenta, registrar, transaccionDe, uuid7, ROL_DE_ENTRADA, type Base, type CuentaDePrueba } from "./apoyo.ts";

const SIN_NEGOCIO_ABIERTO = "CV201";
const FIRMA_INVALIDA = "CV104";
const YA_HAY_UN_NEGOCIO_ABIERTO = "CV014";
const UN_LIBRO_SOLO_SE_ANEXA = "CV002";
const VIOLA_CHEQUEO = "23514";
const SIN_PERMISO = "42501";

let db: Base;
let firmar: Firmador;

before(async () => {
  db = await crearBase();
  ({ firmar } = await llaveDelPortero(db));
});
after(async () => {
  await db.close();
});

interface NegocioAbierto {
  readonly cuenta: CuentaDePrueba;
  readonly ids: IdsDelNegocioNuevo;
}

/**
 * Un negocio que abre identidad.abrir_negocio con este rubro, de una cuenta
 * nueva, en la transacción de quien llama y con el rol que ya tiene puesto: como
 * el servicio, que anota el texto en esa misma transacción.
 */
async function negocioCon(t: Transaccion, rubroCodigo: string): Promise<NegocioAbierto> {
  const cuenta = nuevaCuenta("Rosa");
  const ids: IdsDelNegocioNuevo = {
    tenant: uuid7(), membresia: uuid7(), asignacion: uuid7(), membresiaAutomatica: uuid7(), asignacionAutomatica: uuid7(),
    empresa: uuid7(), establecimiento: uuid7(), rubroElegido: uuid7(), detalleDelRubro: uuid7(),
  };
  await registrar(db, firmar, cuenta);
  const abierto = await abrirNegocioNuevo(t, firmar, {
    ids, cuenta: cuenta.id, nombre: "Lavandería La Espuma", paisCodigo: "PE", identificadorTributario: null, regimenCodigo: null, localidad: null, rubroCodigo,
  });
  assert.ok(abierto.ok);
  return { cuenta, ids };
}

/** Como el servicio, en una transacción que se guarda: lo que hace queda para la transacción siguiente. */
async function guardadoComoServicio<R>(accion: (t: Transaccion) => Promise<R>): Promise<R> {
  await db.exec("begin");
  try {
    await db.exec(`set local role ${ROL_DE_ENTRADA}`);
    const r = await accion(transaccionDe(db));
    await db.exec("commit");
    return r;
  } catch (error) {
    await db.exec("rollback");
    throw error;
  }
}

/** Lo que responde `accion`, deshaciendo después lo que hizo: la transacción sigue sirviendo. */
async function intento<R>(accion: () => Promise<R>): Promise<R> {
  await db.exec("savepoint intento_del_detalle");
  try {
    return await accion();
  } finally {
    await db.exec("rollback to savepoint intento_del_detalle");
  }
}

const detalleDe = (n: NegocioAbierto, cambios: Partial<DetalleDelRubro> = {}): DetalleDelRubro => ({
  tenant: n.ids.tenant, membresia: n.ids.membresia, detalle: n.ids.detalleDelRubro, rubroElegido: n.ids.rubroElegido, texto: "Lavandería de ropa", ...cambios,
});

/** Lo que guarda el libro para un negocio, mirado por quien migra (la aplicación no lo ve sin abrir el negocio). */
async function detallesDe(tenant: string, enTransaccion: boolean): Promise<Array<Record<string, unknown>>> {
  if (enTransaccion) await db.exec("reset role");
  const { rows } = await db.query(
    "select id::text as id, rubro_elegido_id::text as rubro_elegido, texto, creado_por::text as creado_por from configuracion.detalle_del_rubro where tenant_id = $1", [tenant]);
  if (enTransaccion) await db.exec(`set local role ${ROL_DE_ENTRADA}`);
  return rows.map((f) => ({ ...f }));
}

describe("identidad.detallar_rubro", () => {
  it("anexa el texto en la elección del dueño, con su membresía, y no deja el negocio abierto", async () => {
    await comoServicio(db, async (t) => {
      const n = await negocioCon(t, "otro");
      const r = await detallarRubro(t, firmar, detalleDe(n));
      assert.deepEqual(r, { ok: true, value: n.ids.detalleDelRubro });
      assert.deepEqual(await detallesDe(n.ids.tenant, true), [{ id: n.ids.detalleDelRubro, rubro_elegido: n.ids.rubroElegido, texto: "Lavandería de ropa", creado_por: n.ids.membresia }]);
      const { rows } = await db.query("select nucleo.tenant_actual() as negocio");
      assert.equal(rows[0]?.["negocio"], null);
    });
  });

  it("se puede repetir: con el mismo id y el mismo texto no anexa otra fila, ni en la misma transacción ni en otra", async () => {
    const n = await guardadoComoServicio(async (t) => {
      const abierto = await negocioCon(t, "otro");
      assert.ok((await detallarRubro(t, firmar, detalleDe(abierto))).ok);
      assert.ok((await detallarRubro(t, firmar, detalleDe(abierto))).ok);
      return abierto;
    });
    // La misma operación otra vez, como un envío repetido: la elección ya no es de esta transacción, y el texto ya está.
    await comoServicio(db, async (t) => {
      assert.ok((await detallarRubro(t, firmar, detalleDe(n))).ok);
    });
    assert.equal((await detallesDe(n.ids.tenant, false)).length, 1);
  });

  it("el mismo id con otro texto o con otra elección, u otro id para la misma elección, es un id ya usado", async () => {
    await comoServicio(db, async (t) => {
      const n = await negocioCon(t, "otro");
      assert.ok((await detallarRubro(t, firmar, detalleDe(n))).ok);
      assert.deepEqual(await intento(async () => await detallarRubro(t, firmar, detalleDe(n, { texto: "Imprenta" }))), { ok: false, error: "ya_usado" });
      assert.deepEqual(await intento(async () => await detallarRubro(t, firmar, detalleDe(n, { rubroElegido: uuid7() }))), { ok: false, error: "ya_usado" });
      // Sin texto tampoco: el mismo id con otra elección es otra operación, aunque no traiga texto.
      assert.deepEqual(await intento(async () => await detallarRubro(t, firmar, detalleDe(n, { rubroElegido: uuid7(), texto: null }))), { ok: false, error: "ya_usado" });
      assert.deepEqual(await intento(async () => await detallarRubro(t, firmar, detalleDe(n, { detalle: uuid7() }))), { ok: false, error: "ya_usado" });
      assert.deepEqual(await detallesDe(n.ids.tenant, true), [{ id: n.ids.detalleDelRubro, rubro_elegido: n.ids.rubroElegido, texto: "Lavandería de ropa", creado_por: n.ids.membresia }]);
    });
  });

  it("un texto nuevo solo entra en la transacción que eligió el rubro: a un negocio abierto sin texto no se le agrega después", async () => {
    const n = await guardadoComoServicio(async (t) => {
      const abierto = await negocioCon(t, "otro");
      // Sin texto: el servicio la llama igual, y no anota nada.
      assert.ok((await detallarRubro(t, firmar, detalleDe(abierto, { texto: null }))).ok);
      return abierto;
    });
    // La misma operación, ahora con texto: el id del detalle es nuevo, pero la elección es de antes.
    await comoServicio(db, async (t) => {
      assert.deepEqual(await detallarRubro(t, firmar, detalleDe(n)), { ok: false, error: "ya_usado" });
    });
    assert.deepEqual(await detallesDe(n.ids.tenant, false), []);
  });

  it("sin texto no anota nada; si la elección ya tiene el suyo, es un id ya usado, en la misma transacción o en otra", async () => {
    await comoServicio(db, async (t) => {
      const n = await negocioCon(t, "otro");
      assert.deepEqual(await detallarRubro(t, firmar, detalleDe(n, { texto: null })), { ok: true, value: n.ids.detalleDelRubro });
      assert.deepEqual(await detallesDe(n.ids.tenant, true), []);
      assert.deepEqual(await intento(async () => await detallarRubro(t, firmar, detalleDe(n, { texto: null }))), { ok: true, value: n.ids.detalleDelRubro });
    });
    const n = await guardadoComoServicio(async (t) => {
      const abierto = await negocioCon(t, "otro");
      assert.ok((await detallarRubro(t, firmar, detalleDe(abierto))).ok);
      assert.deepEqual(await intento(async () => await detallarRubro(t, firmar, detalleDe(abierto, { texto: null }))), { ok: false, error: "ya_usado" });
      return abierto;
    });
    // La misma operación otra vez, ahora sin texto: no es la de antes.
    await comoServicio(db, async (t) => {
      assert.deepEqual(await detallarRubro(t, firmar, detalleDe(n, { texto: null })), { ok: false, error: "ya_usado" });
    });
    assert.equal((await detallesDe(n.ids.tenant, false)).length, 1);
  });

  it("un rubro que no deja escribir a qué se dedica no lo anota", async () => {
    await comoServicio(db, async (t) => {
      const n = await negocioCon(t, "bodega");
      assert.deepEqual(await detallarRubro(t, firmar, detalleDe(n)), { ok: false, error: "detalle_no_permitido" });
    });
  });

  it("una elección que no hizo esa membresía, o de otro negocio, es ajena, con texto o sin él", async () => {
    await comoServicio(db, async (t) => {
      const n = await negocioCon(t, "otro");
      const otro = await negocioCon(t, "otro");
      // La membresía automática del mismo negocio no eligió el rubro.
      for (const texto of ["Lavandería de ropa", null]) {
        assert.deepEqual(await intento(async () => await detallarRubro(t, firmar, detalleDe(n, { membresia: n.ids.membresiaAutomatica, texto }))), { ok: false, error: "rubro_ajeno" }, String(texto));
      }
      // Con el negocio y la membresía de otro dueño, la elección de este no se ve.
      assert.deepEqual(await intento(async () => await detallarRubro(t, firmar, detalleDe(otro, { rubroElegido: n.ids.rubroElegido }))), { ok: false, error: "rubro_ajeno" });
      assert.deepEqual(await detallesDe(n.ids.tenant, true), []);
      assert.deepEqual(await detallesDe(otro.ids.tenant, true), []);
    });
  });

  it("el texto va de 2 a 60 caracteres, contados como la base, y sin espacios alrededor, también los de Unicode", async () => {
    await comoServicio(db, async (t) => {
      const n = await negocioCon(t, "otro");
      const conEspacios = ["\t", "\n", " ", "　", "﻿"].flatMap((espacio) => [`${espacio}Lavandería`, `Lavandería${espacio}`]);
      for (const texto of ["a", "x".repeat(61), " Lavandería", "Lavandería ", ...conEspacios]) {
        assert.equal(await codigoDeError(db, async () => await detallarRubro(t, firmar, detalleDe(n, { texto }))), VIOLA_CHEQUEO, JSON.stringify(texto));
      }
      // Dos emojis son dos caracteres para la base, aunque sean cuatro unidades de
      // UTF-16; sesenta letras con tilde, sesenta. Una «v» al borde no es un espacio.
      for (const texto of ["🧺🧺", "á".repeat(60), "venta de velas", "Taller de Iv"]) {
        assert.ok((await intento(async () => await detallarRubro(t, firmar, detalleDe(n, { texto })))).ok, texto);
      }
    });
  });

  it("sin la firma del servicio sobre esos datos no hace nada; un texto vacío firma como «nada» y la tabla no lo acepta", async () => {
    await comoServicio(db, async (t) => {
      const n = await negocioCon(t, "otro");
      const d = detalleDe(n);
      const llamar = "select identidad.detallar_rubro($1, $2, $3, $4, $5, $6, $7, $8)";
      const campos = [campoUuid(d.tenant), campoUuid(d.membresia), campoUuid(d.detalle), campoUuid(d.rubroElegido)];
      // Firmada para otro texto: la puerta firma negocio, membresía, detalle, elección y texto.
      const otra = await firmar("identidad_detallar_rubro", [...campos, campoTexto("Otra cosa")]);
      assert.equal(await codigoDeError(db, async () => await db.query(llamar, [d.tenant, d.membresia, d.detalle, d.rubroElegido, d.texto, otra.venceS, otra.numero, otra.firma])), FIRMA_INVALIDA);
      // Firmada sin texto, pero con texto: tampoco.
      const sinTexto = await firmar("identidad_detallar_rubro", [...campos, campoTextoOpcional(null)]);
      assert.equal(await codigoDeError(db, async () => await db.query(llamar, [d.tenant, d.membresia, d.detalle, d.rubroElegido, d.texto, sinTexto.venceS, sinTexto.numero, sinTexto.firma])), FIRMA_INVALIDA);
      // El texto vacío firma lo mismo que ninguno, pero no es ninguno: la tabla lo rechaza.
      assert.equal(await codigoDeError(db, async () => await db.query(llamar, [d.tenant, d.membresia, d.detalle, d.rubroElegido, "", sinTexto.venceS, sinTexto.numero, sinTexto.firma])), VIOLA_CHEQUEO);
      assert.deepEqual(await detallesDe(n.ids.tenant, true), []);
    });
  });

  it("si la transacción ya tiene un negocio abierto, el portero no abre otro", async () => {
    await comoServicio(db, async (t) => {
      const n = await negocioCon(t, "otro");
      assert.ok((await abrirNegocio(t, firmar, { cuenta: n.cuenta.id, tenant: n.ids.tenant, nivel: "aal2" })).ok);
      assert.equal(await codigoDeError(db, async () => await detallarRubro(t, firmar, detalleDe(n))), YA_HAY_UN_NEGOCIO_ABIERTO);
    });
  });

  it("la aplicación no llama a la función que anexa; su puerta sí, y sin negocio abierto no anexa", async () => {
    await comoServicio(db, async () => {
      assert.equal(await codigoDeError(db, async () => await db.query("select configuracion.anotar_detalle_del_rubro($1, $2, 'Imprenta')", [uuid7(), uuid7()])), SIN_PERMISO);
    });
    await db.exec("begin");
    try {
      await db.exec("set local role coddvisor_identidad");
      assert.equal(await codigoDeError(db, async () => await db.query("select configuracion.anotar_detalle_del_rubro($1, $2, 'Imprenta')", [uuid7(), uuid7()])), SIN_NEGOCIO_ABIERTO);
    } finally {
      await db.exec("rollback");
    }
  });

  it("lo anotado no se edita ni se borra, ni por quien migra", async () => {
    const n = await guardadoComoServicio(async (t) => {
      const abierto = await negocioCon(t, "otro");
      assert.ok((await detallarRubro(t, firmar, detalleDe(abierto))).ok);
      return abierto;
    });
    await db.exec("begin");
    try {
      assert.equal(await codigoDeError(db, async () => await db.query("update configuracion.detalle_del_rubro set texto = 'Otra cosa' where tenant_id = $1", [n.ids.tenant])), UN_LIBRO_SOLO_SE_ANEXA);
      assert.equal(await codigoDeError(db, async () => await db.query("delete from configuracion.detalle_del_rubro where tenant_id = $1", [n.ids.tenant])), UN_LIBRO_SOLO_SE_ANEXA);
    } finally {
      await db.exec("rollback");
    }
    assert.equal((await detallesDe(n.ids.tenant, false)).length, 1);
  });
});
