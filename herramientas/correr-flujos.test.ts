// La decisión del trabajo «App en Android»: corre los flujos de la app solo si
// cambió la app o algo que usa, que es lo que dice la huella de Turbo de la
// tarea «flujos». Si una corrida de main ya guardó los resultados de esa huella,
// usa esos.
import { assert, describe, it } from "vitest";
import { decidirFlujos } from "./correr-flujos.ts";

// La salida de «turbo run flujos --dry=json», con lo que la decisión lee.
const enSeco = (...tareas: { task: string; package: string; hash: string; command: string }[]) =>
  JSON.stringify({ turboVersion: "2.11.13", tasks: tareas });
const flujosDeLaApp = (hash: string) => ({
  task: "flujos",
  package: "@coddvisor/movil",
  hash,
  command: "maestro test flujos",
});
// Turbo lista la tarea también en los paquetes que no la tienen.
const sinLaTarea = {
  task: "flujos",
  package: "@coddvisor/base",
  hash: "b1",
  command: "<NONEXISTENT>",
};
// Lo que «flujos» necesita antes también sale en la lista.
const construir = {
  task: "construir",
  package: "@coddvisor/movil",
  hash: "c1",
  command: "expo export",
};

describe("RNF-PRO-08: correr-flujos", () => {
  it("RNF-PRO-08: sin cambios en la app ni en lo que usa, no corre los flujos", () => {
    const decision = decidirFlujos(enSeco(flujosDeLaApp("a1"), sinLaTarea, construir), ["a1"]);
    assert.deepStrictEqual(decision, {
      corre: false,
      deMain: ["a1"],
      motivo: "La app y lo que usa no cambiaron: se usan los resultados que guardó main.",
    });
  });

  it("RNF-PRO-08: con cambios en la app o en lo que usa, corre los flujos", () => {
    const decision = decidirFlujos(enSeco(flujosDeLaApp("a2"), sinLaTarea, construir), ["a1"]);
    assert.deepStrictEqual(decision, {
      corre: true,
      deMain: [],
      motivo: "Cambió la app o algo que usa: main no guardó resultados de la huella a2.",
    });
  });

  it("RNF-PRO-08: sin la app, no corre nada ni usa nada de main", () => {
    const decision = decidirFlujos(enSeco(sinLaTarea, construir), ["a1"]);
    assert.deepStrictEqual(decision, {
      corre: false,
      deMain: [],
      motivo: "No hay app que probar: ningún paquete tiene la tarea «flujos».",
    });
  });

  it("RNF-PRO-08: ante la duda, corre", () => {
    for (const salida of [
      "no es JSON",
      "{}",
      JSON.stringify({ tasks: [{ task: "flujos" }] }),
      // Otra versión de Turbo que no dice «task», o una lista vacía.
      JSON.stringify({ tasks: [{ taskId: "@coddvisor/movil#flujos", hash: "a1", command: "x" }] }),
      JSON.stringify({ tasks: [] }),
    ]) {
      const decision = decidirFlujos(salida, ["a1"]);
      assert.isTrue(decision.corre, salida);
      assert.match(decision.motivo, /No se entiende la respuesta de Turbo/);
    }
  });
});
