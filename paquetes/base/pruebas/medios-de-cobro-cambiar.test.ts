// RF-CAJ-01, RF-NEG-05 y RNF-CFG-02: el dueño agrega, renombra, prende, apaga y
// mueve sus medios de cobro. Cada puerta revisa el permiso, después si la
// operación ya se hizo, después la versión y al final la regla.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { enNegocio, integrante, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";
import {
  cambiar,
  elMedio,
  guardados,
  type Medio,
  medioDeFabrica,
  medios,
  puertaQueCobra,
  rechazo,
  sembrar,
} from "./tesoreria.ts";

let db: PGlite;
let g: Negocio;
let efectivo: Medio;
let yape: Medio;
let plin: Medio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await medioDeFabrica(db);
  await puertaQueCobra(db);
});
afterAll(async () => {
  await db.close();
});

/** Una tienda nueva, con sus tres medios a mano. */
async function tienda(): Promise<void> {
  g = await negocioNuevo(db);
  await enNegocio(db, g, async () => {
    await sembrar(db);
    [efectivo, yape, plin] = (await medios(db)) as [Medio, Medio, Medio];
  });
}
const nombres = async () => (await medios(db)).map((m) => m.nombre);
const alCobrar = async () => (await medios(db)).filter((m) => m.prendido).map((m) => m.nombre);

describe("RF-CAJ-01: el dueño cambia sus medios", () => {
  beforeAll(tienda);

  it("RF-CAJ-01: «Vales», agregado en la caja, sale prendido y al final, y sube la versión", () =>
    enNegocio(db, g, async () => {
      const r = await db.query<{ id: string; version: number }>(
        "select * from tesoreria.agregar_medio(gen_random_uuid(), 1, '  Vales ', 'caja')",
      );
      assert.equal(r.rows[0]?.version, 2);
      assert.deepEqual(await elMedio(db, "Vales"), {
        id: r.rows[0]?.id as string,
        nombre: "Vales",
        destino: "caja",
        orden: 4,
        prendido: true,
        siempre_esta: false,
        da_vuelto: false,
        version: 2,
      });
    }));

  it("RF-CAJ-01: Plin apagado deja de salir al cobrar, y prendido de nuevo vuelve a su lugar", () =>
    enNegocio(db, g, async () => {
      assert.equal(await cambiar(db, "apagar_medio", 2, [plin.id]), 3);
      assert.deepEqual(await alCobrar(), ["Efectivo", "Yape", "Vales"]);
      assert.equal(await cambiar(db, "prender_medio", 3, [plin.id]), 4);
      assert.deepEqual(await alCobrar(), ["Efectivo", "Yape", "Plin", "Vales"]);
    }));

  it("RF-CAJ-01: Yape pasa a caer en la caja, y un destino que no existe no se guarda", () =>
    enNegocio(db, g, async () => {
      assert.equal(await cambiar(db, "mover_medio", 4, [yape.id, "caja"]), 5);
      assert.equal((await elMedio(db, "Yape")).destino, "caja");
      assert.deepEqual(await rechazo(db, "mover_medio", 5, [yape.id, "bolsillo"]), {
        codigo: "22023",
      });
      assert.deepEqual(await rechazo(db, "mover_medio", 5, [yape.id, null]), { codigo: "22023" });
    }));

  it("RF-CAJ-01: dejar un medio como ya está no sube la versión ni ensucia el libro", () =>
    enNegocio(db, g, async () => {
      assert.equal(await cambiar(db, "prender_medio", 5, [plin.id]), 5);
      assert.equal(await cambiar(db, "mover_medio", 5, [yape.id, "caja"]), 5);
      assert.equal(await cambiar(db, "renombrar_medio", 5, [yape.id, " Yape"]), 5);
    }));
});

describe("RF-CAJ-01: los nombres", () => {
  beforeAll(tienda);

  it("RF-CAJ-01: «yape» con Yape no se guarda, ni al agregar ni al renombrar, aunque Yape esté apagado", () =>
    enNegocio(db, g, async () => {
      const repetido = { codigo: "CV121", detalle: yape.id };
      assert.deepEqual(await rechazo(db, "agregar_medio", 1, ["yape", "cuenta"]), repetido);
      assert.deepEqual(await rechazo(db, "renombrar_medio", 1, [plin.id, "Y ÁPE"]), repetido);
      const v = await cambiar(db, "apagar_medio", 1, [yape.id]);
      assert.deepEqual(await rechazo(db, "agregar_medio", v, ["yape", "cuenta"]), repetido);
      assert.deepEqual(await nombres(), ["Efectivo", "Yape", "Plin"]);
      // Cambiar las mayúsculas del propio sí se puede.
      await cambiar(db, "renombrar_medio", v, [yape.id, "YAPE"]);
      assert.deepEqual(await nombres(), ["Efectivo", "YAPE", "Plin"]);
    }));

  it("RF-CAJ-01: un nombre que no se ve o muy largo no se guarda", () =>
    enNegocio(db, g, async () => {
      for (const nombre of ["", "  ", "​", null])
        assert.deepEqual(await rechazo(db, "agregar_medio", 3, [nombre, "caja"]), {
          codigo: "CV120",
          detalle: "vacio",
        });
      assert.deepEqual(await rechazo(db, "renombrar_medio", 3, [plin.id, "x".repeat(61)]), {
        codigo: "CV120",
        detalle: "largo",
      });
    }));
});

describe("RF-CAJ-01: el efectivo siempre está", () => {
  beforeAll(tienda);

  it("RF-CAJ-01: el efectivo no se apaga ni sale de la caja; renombrado «Contado», tampoco", () =>
    enNegocio(db, g, async () => {
      for (const version of [1, 2]) {
        for (const [puerta, datos] of [
          ["apagar_medio", [efectivo.id]],
          ["mover_medio", [efectivo.id, "cuenta"]],
          ["mover_medio", [efectivo.id, "aplicativo"]],
        ] as const)
          assert.deepEqual(await rechazo(db, puerta, version, datos), { codigo: "CV122" });
        // Dejarlo en la caja no es moverlo.
        assert.equal(await cambiar(db, "mover_medio", version, [efectivo.id, "caja"]), version);
        if (version === 1) await cambiar(db, "renombrar_medio", 1, [efectivo.id, "Contado"]);
      }
      const contado = await elMedio(db, "Contado");
      assert.isTrue(contado.siempre_esta && contado.da_vuelto && contado.prendido);
    }));
});

describe("RF-NEG-05: quién cambia los medios", () => {
  beforeAll(tienda);

  it("RF-NEG-05: el encargado, el vendedor y el contador no cambian nada (CV044), tampoco repitiendo lo que hizo el dueño", async () => {
    const op = crypto.randomUUID();
    await enNegocio(db, g, () => cambiar(db, "apagar_medio", 1, [plin.id], op));
    const antes = await guardados(db, g.negocio);
    for (const rol of ["encargado", "vendedor", "contador"]) {
      const cuenta = await integrante(db, g, rol);
      await enNegocio(
        db,
        g,
        async () => {
          for (const [puerta, datos] of [
            ["agregar_medio", ["Vales", "caja"]],
            ["renombrar_medio", [yape.id, "Otro"]],
            ["prender_medio", [plin.id]],
            ["apagar_medio", [yape.id]],
            ["mover_medio", [yape.id, "caja"]],
          ] as const)
            assert.deepEqual(await rechazo(db, puerta, 2, datos), { codigo: "CV044" }, puerta);
          assert.deepEqual(await rechazo(db, "apagar_medio", 1, [plin.id], op), {
            codigo: "CV044",
          });
        },
        cuenta,
      );
    }
    assert.deepEqual(await guardados(db, g.negocio), antes);
  });

  it("RF-CAJ-01: el dueño no cambia el medio de otro negocio ni uno eliminado (CV043)", async () => {
    const ajeno = yape.id;
    await tienda();
    await db.query("update tesoreria.medio_de_cobro set estado = 'eliminado' where id = $1", [
      plin.id,
    ]);
    await enNegocio(db, g, async () => {
      for (const id of [ajeno, plin.id, null])
        for (const puerta of ["apagar_medio", "prender_medio"])
          assert.deepEqual(await rechazo(db, puerta, 1, [id]), { codigo: "CV043" });
    });
  });

  it("RF-CAJ-01: un negocio sin medios sembrados no tiene qué cambiar (CV125)", async () => {
    const nuevo = await negocioNuevo(db);
    await enNegocio(db, nuevo, async () =>
      assert.deepEqual(await rechazo(db, "agregar_medio", 1, ["Vales", "caja"]), {
        codigo: "CV125",
      }),
    );
  });
});

describe("RF-CAJ-01: repetir una operación y cambiar a la vez", () => {
  beforeAll(tienda);

  it("RF-CAJ-01: la misma operación dos veces se aplica una vez y responde lo mismo", () =>
    enNegocio(db, g, async () => {
      const op = crypto.randomUUID();
      const agregar = async () =>
        (await db.query("select * from tesoreria.agregar_medio($1, 1, 'Vales', 'caja')", [op]))
          .rows;
      const primera = await agregar();
      // Aunque la versión ya subió por otro cambio: primero se mira si ya se hizo.
      await cambiar(db, "apagar_medio", 2, [plin.id]);
      assert.deepEqual(await agregar(), primera);
      assert.deepEqual(await nombres(), ["Efectivo", "Yape", "Plin", "Vales"]);
    }));

  it("RF-CAJ-01: el mismo op_id con otro contenido o en otra puerta se rechaza (CV051)", () =>
    enNegocio(db, g, async () => {
      const op = crypto.randomUUID();
      assert.equal(await cambiar(db, "prender_medio", 3, [plin.id], op), 4);
      for (const [puerta, version, datos] of [
        ["prender_medio", 3, [yape.id]],
        ["prender_medio", 4, [plin.id]],
        ["apagar_medio", 3, [plin.id]],
      ] as const)
        assert.deepEqual(await rechazo(db, puerta, version, datos, op), { codigo: "CV051" });
      assert.isTrue((await elMedio(db, "Plin")).prendido);
    }));

  it("RF-CAJ-01: quien cambia desde una versión vieja no pisa al otro (CV057), y la versión se mira antes que la regla", () =>
    enNegocio(db, g, async () => {
      assert.deepEqual(await rechazo(db, "apagar_medio", 3, [yape.id]), { codigo: "CV057" });
      assert.deepEqual(await rechazo(db, "apagar_medio", 3, [efectivo.id]), { codigo: "CV057" });
      assert.isTrue((await elMedio(db, "Yape")).prendido);
      // Una operación rechazada no queda hecha: con la versión de hoy, entra.
      assert.equal(await cambiar(db, "apagar_medio", 4, [yape.id]), 5);
    }));
});

describe("RNF-CFG-02: cada cambio rige desde su fecha", () => {
  beforeAll(tienda);

  it("RNF-CFG-02: antes de renombrar y mover Plin el libro dice lo de antes, y después lo de después", async () => {
    const reloj = async () =>
      (await db.query<{ t: string }>("select clock_timestamp()::text as t")).rows[0]?.t as string;
    const antes = await reloj();
    await enNegocio(db, g, () => cambiar(db, "renombrar_medio", 1, [plin.id, "Plin del negocio"]));
    const medio = await reloj();
    await enNegocio(db, g, () => cambiar(db, "mover_medio", 2, [plin.id, "aplicativo"]));
    await enNegocio(db, g, () => cambiar(db, "apagar_medio", 3, [plin.id]));
    const despues = await reloj();
    const al = (fecha: string) =>
      enNegocio(
        db,
        g,
        async () =>
          (
            await db.query(
              `select tipo, nombre, destino, situacion, creado_por = $3 as lo_hizo_el_dueno
                 from tesoreria.cambio_de_medios
                where medio_id = $1 and rige_desde <= $2::timestamptz
                order by version_de_medios desc limit 1`,
              [plin.id, fecha, g.cuenta],
            )
          ).rows[0],
      );
    const comun = { lo_hizo_el_dueno: true };
    assert.deepEqual(await al(antes), {
      tipo: "sembrar",
      nombre: "Plin",
      destino: "cuenta",
      situacion: "prendido",
      ...comun,
    });
    assert.deepEqual(await al(medio), {
      tipo: "renombrar",
      nombre: "Plin del negocio",
      destino: "cuenta",
      situacion: "prendido",
      ...comun,
    });
    assert.deepEqual(await al(despues), {
      tipo: "apagar",
      nombre: "Plin del negocio",
      destino: "aplicativo",
      situacion: "apagado",
      ...comun,
    });
  });

  it("RF-CAJ-01: la copia de un cobro de antes del renombre sigue diciendo «Plin»; la del siguiente, el nombre nuevo", async () => {
    await tienda();
    const copia = async () =>
      (await db.query<{ nombre: string }>("select * from tesoreria.cobro_de_prueba($1)", [plin.id]))
        .rows[0];
    await enNegocio(db, g, async () => {
      const deAntes = await copia();
      await cambiar(db, "renombrar_medio", 1, [plin.id, "Plin del negocio"]);
      assert.equal(deAntes?.nombre, "Plin");
      assert.equal((await copia())?.nombre, "Plin del negocio");
    });
  });
});
