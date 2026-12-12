// Las reglas de un medio de cobro: los nombres que son el mismo, y lo que no se
// le puede hacer al que siempre está ni al que ya se usó.
import { assert, describe, it } from "vitest";
import {
  type MedioDeCobro,
  nombreComparable,
  revisarApagar,
  revisarEliminar,
  revisarMover,
  revisarNombre,
} from "../publico.ts";

// Filas inventadas para el caso: en el sistema salen de la base. La marca
// `siempreEsta` es lo que hace especial al efectivo, no su nombre.
const medio = (datos: Partial<MedioDeCobro> & { readonly id: string }): MedioDeCobro => ({
  nombre: datos.id,
  destino: "cuenta",
  orden: 1,
  estado: "activo",
  siempreEsta: false,
  ...datos,
});
const EFECTIVO = medio({ id: "m1", nombre: "Efectivo", destino: "caja", siempreEsta: true });
const YAPE = medio({ id: "m2", nombre: "Yape", orden: 2 });
const PLIN = medio({ id: "m3", nombre: "Plin", orden: 3 });
const TODOS = [EFECTIVO, YAPE, PLIN];

describe("RF-CAJ-01: dos medios no se llaman igual", () => {
  it.each(["Yape", "yape", "YAPE", "Yápe", "Yápe", "Y ape", "  yape  ", "Ya pe", "Ya​pe"])(
    "RF-CAJ-01: «%s» es el mismo nombre que «Yape»",
    (nombre) => {
      assert.equal(nombreComparable(nombre), nombreComparable("Yape"));
      assert.deepEqual(revisarNombre(TODOS, nombre), { ok: false, error: "nombre_repetido" });
    },
  );

  // Lo que una persona no ve en la pantalla no puede hacer distinto a un nombre.
  const INVISIBLES = [
    0x01, 0xad, 0x61c, 0x200b, 0x200c, 0x200d, 0x200e, 0x202e, 0x2060, 0x2066, 0x3164, 0xfe0f,
    0xfeff, 0xe0020,
  ];
  it.each(INVISIBLES.map((n) => [n.toString(16), String.fromCodePoint(n)]))(
    "RF-CAJ-01: el carácter invisible U+%s no hace distinto a un nombre, no sirve solo ni se guarda a los lados",
    (_codigo, invisible) => {
      assert.deepEqual(revisarNombre(TODOS, `Ya${invisible}pe`), {
        ok: false,
        error: "nombre_repetido",
      });
      assert.deepEqual(revisarNombre(TODOS, invisible), { ok: false, error: "nombre_vacio" });
      assert.deepEqual(revisarNombre(TODOS, `${invisible}Vales${invisible}`), {
        ok: true,
        value: "Vales",
      });
    },
  );

  it("RF-CAJ-01: una tilde escrita suelta al final del nombre se guarda", () => {
    assert.deepEqual(revisarNombre(TODOS, "Cafe\u0301"), { ok: true, value: "Café" });
  });

  it("RF-CAJ-01: nombres distintos no se confunden, aunque cambie solo un número o un signo", () => {
    assert.notEqual(nombreComparable("Yape 1"), nombreComparable("Yape 2"));
    assert.notEqual(nombreComparable("Vale+"), nombreComparable("Vale"));
  });

  it("RF-CAJ-01: un nombre libre se guarda sin los espacios de los lados", () => {
    assert.deepEqual(revisarNombre(TODOS, "  Vales de Rosa "), {
      ok: true,
      value: "Vales de Rosa",
    });
  });

  it.each(["", "   ", "​", "́"])("RF-CAJ-01: un nombre que no se ve no sirve (%j)", (nombre) => {
    assert.deepEqual(revisarNombre(TODOS, nombre), { ok: false, error: "nombre_vacio" });
  });

  it("RF-CAJ-01: un medio puede cambiar las mayúsculas de su propio nombre, pero no tomar el de otro", () => {
    assert.deepEqual(revisarNombre(TODOS, "YAPE", YAPE.id), { ok: true, value: "YAPE" });
    assert.deepEqual(revisarNombre(TODOS, "plin", YAPE.id), {
      ok: false,
      error: "nombre_repetido",
    });
  });

  it("RF-CAJ-01: un medio apagado sigue ocupando su nombre, y uno eliminado lo deja libre", () => {
    const apagado = [EFECTIVO, { ...PLIN, estado: "inactivo" as const }];
    const eliminado = [EFECTIVO, { ...PLIN, estado: "eliminado" as const }];
    assert.deepEqual(revisarNombre(apagado, "Plin"), { ok: false, error: "nombre_repetido" });
    assert.deepEqual(revisarNombre(eliminado, "Plin"), { ok: true, value: "Plin" });
  });
});

describe("RF-CAJ-01: el medio que siempre está", () => {
  // «Contado» era el efectivo: lo decide su dato, no su nombre.
  it.each([EFECTIVO, { ...EFECTIVO, nombre: "Contado" }])(
    "RF-CAJ-01: $nombre no se apaga, no se elimina ni cambia de destino",
    (efectivo) => {
      assert.deepEqual(revisarApagar(efectivo), { ok: false, error: "siempre_esta" });
      assert.deepEqual(revisarEliminar(efectivo, false), { ok: false, error: "siempre_esta" });
      assert.deepEqual(revisarMover(efectivo, "cuenta"), { ok: false, error: "siempre_esta" });
      assert.deepEqual(revisarMover(efectivo, "aplicativo"), { ok: false, error: "siempre_esta" });
    },
  );

  it("RF-CAJ-01: dejar el efectivo en la caja, donde ya cae, no es moverlo", () => {
    assert.isTrue(revisarMover(EFECTIVO, "caja").ok);
  });

  it("RF-CAJ-01: otro medio llamado «Efectivo 2», sin la marca, sí se apaga, se mueve y se elimina", () => {
    const otro = medio({ id: "m9", nombre: "Efectivo 2", destino: "caja" });
    assert.isTrue(revisarApagar(otro).ok);
    assert.isTrue(revisarMover(otro, "cuenta").ok);
    assert.isTrue(revisarEliminar(otro, false).ok);
  });

  it("RF-CAJ-01: Plin, que ya se usó, no se elimina; sin usar, sí", () => {
    assert.deepEqual(revisarEliminar(PLIN, true), { ok: false, error: "ya_se_uso" });
    assert.isTrue(revisarEliminar(PLIN, false).ok);
    assert.isTrue(revisarApagar(PLIN).ok);
  });
});
