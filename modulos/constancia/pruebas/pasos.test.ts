// Los primeros pasos (RF-CST-04), en el dominio. Los casos de dos teléfonos a
// la vez, del negocio que ya existía y de la lista de fábrica de PE son de la
// base (T10 a T12 y T20).
import { assert, describe, it } from "vitest";
import {
  claveDeDia,
  evaluarPasos,
  type PasoDeLista,
  pasosVisibles,
  ventasNetas,
} from "../dominio/publico.ts";

const CAJA = "caja";

function paso(
  codigo: string,
  orden: number,
  criterio: PasoDeLista["criterio"],
  umbral: number | null = null,
  requiereFuncion: string | null = null,
): PasoDeLista {
  return { codigo, orden, criterio, umbral, requiereFuncion, claveDeTexto: `paso.${codigo}` };
}

// La lista de fábrica, como la sembrará la migración de PE (versión 1).
const lista: PasoDeLista[] = [
  paso("crear_la_cuenta", 1, "al_iniciar"),
  paso("cargar_el_catalogo", 2, "catalogo_cargado", 5),
  paso("primera_venta", 3, "primera_venta"),
  paso("primera_caja", 4, "primera_caja_cerrada", null, CAJA),
  paso("primer_cierre", 5, "primer_cierre_honesto", null, CAJA),
  paso("primeras_10", 6, "ventas_netas", 10),
  paso("primeras_100", 7, "ventas_netas", 100),
  paso("primera_semana", 8, "semana_cumplida"),
];
const conCaja = new Set([CAJA]);
const ninguno = new Set<string>();

describe("RF-CST-04: los primeros pasos", () => {
  it.fails("RF-CST-04: un negocio recién creado ve la lista con «crear la cuenta» ya marcado", () => {
    const reconocidos = new Set(evaluarPasos(lista, ninguno, { tipo: "inicio" }));
    assert.deepEqual([...reconocidos], ["crear_la_cuenta"]);
    const v = pasosVisibles(lista, reconocidos, conCaja);
    assert.isTrue(v.visible);
    assert.equal(v.total, 8);
    assert.equal(v.hechos, 1);
    assert.deepEqual(v.pasos[0], { codigo: "crear_la_cuenta", hecho: true });
  });

  it.fails("RF-CST-04: un primer cierre con S/ 20 de diferencia y su explicación reconoce el paso del primer cierre", () => {
    const r = evaluarPasos(lista, ninguno, {
      tipo: "cierre",
      requiereExplicacion: true,
      tieneExplicacion: true,
    });
    assert.sameMembers(r, ["primera_caja", "primer_cierre"]);
  });

  it.fails("RF-CST-04: un primer cierre con S/ 0.30 dentro de la tolerancia reconoce el paso del primer cierre", () => {
    const r = evaluarPasos(lista, ninguno, {
      tipo: "cierre",
      requiereExplicacion: false,
      tieneExplicacion: false,
    });
    assert.include(r, "primer_cierre");
  });

  it.fails("RF-CST-04: un cierre con una diferencia sin explicar cierra la caja pero no reconoce el primer cierre", () => {
    const r = evaluarPasos(lista, ninguno, {
      tipo: "cierre",
      requiereExplicacion: true,
      tieneExplicacion: false,
    });
    assert.deepEqual(r, ["primera_caja"]);
  });

  it.fails("RF-CST-04: con 10 ventas y 1 anulada, el hito de las primeras 10 ventas todavía no está", () => {
    const ventas = Array.from({ length: 10 }, (_, i) => ({
      sedeId: "centro",
      fecha: "2026-12-15",
      anulada: i === 0,
      devueltaDelTodo: false,
    }));
    const netas = ventasNetas(ventas, ninguno);
    assert.equal(netas, 9);
    assert.notInclude(
      evaluarPasos(lista, ninguno, { tipo: "ventas_netas", cantidad: netas }),
      "primeras_10",
    );
  });

  it.fails("RF-CST-04: una venta devuelta del todo no cuenta para los hitos; una devolución parcial no la saca", () => {
    const ventas = [
      { sedeId: "centro", fecha: "2026-12-15", anulada: false, devueltaDelTodo: true },
      { sedeId: "centro", fecha: "2026-12-15", anulada: false, devueltaDelTodo: false },
    ];
    assert.equal(ventasNetas(ventas, ninguno), 1);
  });

  it.fails("RF-CST-04: las ventas de un día en las medidas de alerta no cuentan para los hitos", () => {
    const ventas = [
      { sedeId: "centro", fecha: "2026-12-15", anulada: false, devueltaDelTodo: false },
      { sedeId: "centro", fecha: "2026-12-16", anulada: false, devueltaDelTodo: false },
    ];
    assert.equal(ventasNetas(ventas, new Set([claveDeDia("centro", "2026-12-15")])), 1);
  });

  it.fails("RF-CST-04: con 100 ventas netas se reconocen los dos hitos de cantidad a la vez", () => {
    const r = evaluarPasos(lista, ninguno, { tipo: "ventas_netas", cantidad: 100 });
    assert.sameMembers(r, ["primeras_10", "primeras_100"]);
  });

  it.fails("RF-CST-04: el hito de las primeras 100 ventas sigue reconocido aunque después se anulen ventas", () => {
    const reconocidos = new Set(["crear_la_cuenta", "primeras_10", "primeras_100"]);
    // Al día siguiente, con 3 anuladas, las netas son 97: nada se retira.
    assert.deepEqual(evaluarPasos(lista, reconocidos, { tipo: "ventas_netas", cantidad: 97 }), []);
    const v = pasosVisibles(lista, reconocidos, conCaja);
    assert.isTrue(v.pasos.find((p) => p.codigo === "primeras_100")?.hecho);
  });

  it.fails("RF-CST-04: un paso ya reconocido sigue reconocido en una versión nueva que lo pide más difícil", () => {
    const version2 = lista.map((p) =>
      p.codigo === "cargar_el_catalogo" ? { ...p, umbral: 20 } : p,
    );
    const reconocidos = new Set(["crear_la_cuenta", "cargar_el_catalogo"]);
    const v = pasosVisibles(version2, reconocidos, conCaja);
    assert.isTrue(v.pasos.find((p) => p.codigo === "cargar_el_catalogo")?.hecho);
    // Y un paso que no se reconoce dos veces.
    assert.deepEqual(
      evaluarPasos(version2, reconocidos, { tipo: "productos_activos", cantidad: 30 }),
      [],
    );
  });

  it.fails("RF-CST-04: el catálogo cuenta con 5 productos, no con 4", () => {
    assert.deepEqual(evaluarPasos(lista, ninguno, { tipo: "productos_activos", cantidad: 4 }), []);
    assert.deepEqual(evaluarPasos(lista, ninguno, { tipo: "productos_activos", cantidad: 5 }), [
      "cargar_el_catalogo",
    ]);
  });

  it.fails("RF-CST-04: con todos los pasos hechos, la lista deja de verse", () => {
    const todos = new Set(lista.map((p) => p.codigo));
    assert.isFalse(pasosVisibles(lista, todos, conCaja).visible);
  });

  it.fails("RF-CST-04: sin caja no aparecen los pasos de la caja; si la prende, aparecen", () => {
    const hechos = new Set(lista.filter((p) => p.requiereFuncion === null).map((p) => p.codigo));
    const sinCaja = pasosVisibles(lista, hechos, ninguno);
    assert.equal(sinCaja.total, 6);
    assert.isFalse(sinCaja.visible);
    const alPrenderla = pasosVisibles(lista, hechos, conCaja);
    assert.equal(alPrenderla.total, 8);
    assert.isTrue(alPrenderla.visible);
  });
});
