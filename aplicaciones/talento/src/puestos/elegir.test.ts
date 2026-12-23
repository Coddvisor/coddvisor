// RF-TAL-48 (R40, T16): elegir un puesto arma el aviso y no borra lo que el negocio escribió.
import { assert, describe, it } from "vitest";
import type { PuestosDePais } from "./datos.ts";
import { alEscribirElPuesto, elegirPuesto, elQueSeLlama } from "./elegir.ts";

const cajero = {
  codigo: "cajero",
  nombre: "Cajero",
  area: "ventas",
  oficio: "caja",
  tareas: ["Cobrar", "Cuadrar la caja"],
};
const vendedor = { codigo: "vendedor", nombre: "Vendedor", area: "ventas", oficio: "ventas" };
const datos: PuestosDePais = {
  areas: { ventas: { nombre: "Ventas", tareas: ["Atender", "Vender"] } },
  puestos: [cajero, vendedor],
  frecuentes: ["cajero"],
};

describe("RF-TAL-48: elegir un puesto arma el aviso", () => {
  it("RF-TAL-48: en uno vacío llena el nombre, el oficio y las tareas", () => {
    assert.deepStrictEqual(elegirPuesto(datos, cajero, "  \n"), {
      aviso: { puesto: "Cajero", oficio: "caja", tareas: "Cobrar\nCuadrar la caja" },
      ofrecerTareas: false,
    });
  });

  it("RF-TAL-48: un puesto sin tareas propias trae las de su área", () => {
    assert.strictEqual(elegirPuesto(datos, vendedor, "").aviso.tareas, "Atender\nVender");
  });

  it("RF-TAL-48: al elegir otro, las tareas sin tocar pasan a ser las del nuevo", () => {
    const r = elegirPuesto(datos, vendedor, "Cobrar \n\nCuadrar la caja\n");
    assert.strictEqual(r.aviso.tareas, "Atender\nVender");
    assert.isFalse(r.ofrecerTareas);
  });

  it("RF-TAL-48, EX-12: las que el negocio cambió siguen como las dejó, y se le ofrecen las otras", () => {
    const suyas = "Cobrar\nAbrir la tienda";
    assert.deepStrictEqual(elegirPuesto(datos, vendedor, suyas), {
      aviso: { puesto: "Vendedor", oficio: "ventas", tareas: suyas },
      ofrecerTareas: true,
    });
  });
});

describe("RF-TAL-48: cambiar a mano el nombre de un puesto elegido", () => {
  const lleno = { puesto: "Cajero", oficio: "caja", tareas: "Cobrar\nCuadrar la caja" };
  const escribir = (cambios: Partial<typeof lleno>) =>
    alEscribirElPuesto(datos, cajero, { ...lleno, ...cambios });

  it("RF-TAL-48: si todavía es ese puesto, conserva lo que llenó", () => {
    for (const puesto of ["Cajero de noche", "Caje", "cajeros", "Ayudante de cajero"])
      assert.deepStrictEqual(escribir({ puesto }), { aviso: { ...lleno, puesto }, sigue: true });
  });

  it("RF-TAL-48: si ya es otro, quita el oficio y las tareas que llenó", () => {
    for (const puesto of ["Buzo soldador", ""])
      assert.deepStrictEqual(escribir({ puesto }), {
        aviso: { puesto, oficio: "", tareas: "" },
        sigue: false,
      });
  });

  it("RF-TAL-48, EX-12: lo que el negocio cambió no se quita", () => {
    const suyo = { puesto: "Buzo soldador", oficio: "tienda", tareas: "Soldar bajo el agua" };
    assert.deepStrictEqual(escribir(suyo).aviso, suyo);
  });

  it("RF-TAL-48: lo escrito entero, sin tildes ni mayúsculas, es el puesto de la lista", () => {
    assert.strictEqual(elQueSeLlama(datos, " cajero ")?.codigo, "cajero");
    assert.isUndefined(elQueSeLlama(datos, "caj"));
  });
});
