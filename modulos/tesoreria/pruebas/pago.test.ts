// RF-CAJ-08 y EX-13: las reglas puras del formulario de un pago y de los
// períodos de la lista. Corren igual en la pantalla y en el servidor. Los
// errores salen como claves del catálogo: la frase la pone el catálogo.
import { assert, describe, it } from "vitest";
import {
  cambiarTipo,
  type Formulario,
  medioDeFabrica,
  rangoDelPeriodo,
  revisarFormulario,
  revisarOtros,
} from "../dominio/publico.ts";

const HOY = "2026-12-12";
const LLENO: Formulario = {
  tipo: "gasto",
  importe: "35.50",
  categoriaId: "pasajes",
  fecha: HOY,
  medioId: "efectivo",
};

describe("RF-CAJ-08: el formulario de un pago", () => {
  it("EX-13: un error a la vez, en orden: monto, categoría, fecha y medio", () => {
    const vacio: Formulario = {
      tipo: "gasto",
      importe: "",
      categoriaId: null,
      fecha: null,
      medioId: null,
    };
    const pasos: Formulario[] = [
      vacio,
      { ...vacio, importe: "35" },
      { ...vacio, importe: "35", categoriaId: "pasajes" },
      { ...vacio, importe: "35", categoriaId: "pasajes", fecha: HOY },
      { ...LLENO },
    ];
    assert.deepEqual(
      pasos.map((f) => revisarFormulario(f, HOY)),
      [
        { campo: "importe", clave: "tesoreria.pago.errores.monto" },
        { campo: "categoria", clave: "tesoreria.pago.errores.categoria" },
        { campo: "fecha", clave: "tesoreria.pago.errores.fecha" },
        { campo: "medio", clave: "tesoreria.pago.errores.medio" },
        null,
      ],
    );
  });

  it("EX-13: un monto que no se lee también es el error del monto", () => {
    assert.deepEqual(revisarFormulario({ ...LLENO, importe: "abc" }, HOY), {
      campo: "importe",
      clave: "tesoreria.pago.errores.monto",
    });
  });

  it("RF-CAJ-08: la fecha de pago no puede ser posterior a hoy", () => {
    assert.deepEqual(revisarFormulario({ ...LLENO, fecha: "2026-12-13" }, HOY), {
      campo: "fecha",
      clave: "tesoreria.pago.errores.fecha_futura",
    });
    assert.isNull(revisarFormulario({ ...LLENO, fecha: "2026-11-30" }, HOY));
  });

  it("RF-CAJ-10: cambiar de pestaña quita la categoría del otro tipo y conserva el monto", () => {
    const categorias = [
      { id: "pasajes", tipo: "gasto" as const },
      { id: "ropa", tipo: "compra" as const },
    ];
    const compra = cambiarTipo(LLENO, "compra", categorias);
    assert.deepEqual(compra, { ...LLENO, tipo: "compra", categoriaId: null });
    // Volver a gasto no devuelve la categoría quitada, pero el monto sigue.
    assert.equal(cambiarTipo(compra, "gasto", categorias).importe, "35.50");
    // Una categoría que es de los dos tipos se queda.
    const ambas = [{ id: "pasajes", tipo: "compra" as const }];
    assert.equal(cambiarTipo(LLENO, "compra", ambas).categoriaId, "pasajes");
  });

  it("RF-CAJ-08: «Otros» guarda lo especificado; otra categoría no", () => {
    assert.equal(revisarOtros({ esOtros: true }, "  Hilos  "), "Hilos");
    assert.isNull(revisarOtros({ esOtros: true }, "   "));
    assert.isNull(revisarOtros({ esOtros: false }, "Hilos"));
  });

  it("RF-CAJ-08: el medio de fábrica es el primero prendido que cae en la caja", () => {
    const medios = [
      { id: "yape", destino: "aplicativo" as const, orden: 1, prendido: true },
      { id: "caja-apagada", destino: "caja" as const, orden: 2, prendido: false },
      { id: "efectivo", destino: "caja" as const, orden: 3, prendido: true },
    ];
    assert.equal(medioDeFabrica(medios), "efectivo");
    // Sin ninguno que caiga en la caja, el primero prendido.
    assert.equal(medioDeFabrica(medios.filter((m) => m.destino !== "caja")), "yape");
    assert.isNull(medioDeFabrica([]));
  });
});

describe("RF-CAJ-08: los cinco períodos", () => {
  const LUNES = 1;
  const DOMINGO = 7;

  it("RF-CAJ-08: hoy, la semana desde su primer día, el mes desde el 1 y todo", () => {
    // El 12/12/2026 es sábado.
    assert.deepEqual(rangoDelPeriodo({ periodo: "hoy" }, HOY, LUNES), { desde: HOY, hasta: HOY });
    assert.deepEqual(rangoDelPeriodo({ periodo: "semana" }, HOY, LUNES), {
      desde: "2026-12-07",
      hasta: HOY,
    });
    assert.deepEqual(rangoDelPeriodo({ periodo: "mes" }, HOY, LUNES), {
      desde: "2026-12-01",
      hasta: HOY,
    });
    assert.deepEqual(rangoDelPeriodo({ periodo: "todo" }, HOY, LUNES), { desde: null, hasta: HOY });
  });

  it("RNF-CFG-01: el primer día de la semana es un dato", () => {
    assert.deepEqual(rangoDelPeriodo({ periodo: "semana" }, HOY, DOMINGO), {
      desde: "2026-12-06",
      hasta: HOY,
    });
    // Un lunes con la semana desde el lunes empieza ese mismo día.
    assert.deepEqual(rangoDelPeriodo({ periodo: "semana" }, "2026-12-07", LUNES), {
      desde: "2026-12-07",
      hasta: "2026-12-07",
    });
  });

  it("RF-CAJ-08: «Fechas» toma desde y hasta, y no pasa de hoy", () => {
    assert.deepEqual(
      rangoDelPeriodo({ periodo: "fechas", desde: "2026-11-01", hasta: "2026-11-30" }, HOY, LUNES),
      {
        desde: "2026-11-01",
        hasta: "2026-11-30",
      },
    );
    assert.deepEqual(
      rangoDelPeriodo({ periodo: "fechas", desde: "2026-12-10", hasta: "2026-12-01" }, HOY, LUNES),
      {
        error: "tesoreria.periodo.errores.desde_despues",
      },
    );
    assert.deepEqual(
      rangoDelPeriodo({ periodo: "fechas", desde: "2026-12-01", hasta: "2026-12-31" }, HOY, LUNES),
      {
        error: "tesoreria.periodo.errores.hasta_futura",
      },
    );
  });
});
