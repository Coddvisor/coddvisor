// RF-TAL-29 (R17, T9): el nombre del PDF que baja: se reconoce, y cualquier teléfono lo acepta.
import { assert, it } from "vitest";
import { nombreDelArchivo } from "./bajar.ts";

it("RF-TAL-29: el archivo lleva el nombre de la persona, sin nada que un teléfono no acepte", () => {
  assert.strictEqual(nombreDelArchivo("Rosa Quispe Huamán"), "CV-Rosa-Quispe-Huaman.pdf");
  assert.strictEqual(nombreDelArchivo("Zoë Ñahui"), "CV-Zoe-Nahui.pdf");
  assert.strictEqual(nombreDelArchivo(" Ana/Lu: «Pérez» "), "CV-Ana-Lu-Perez.pdf");
  // Un nombre que solo tiene signos deja un archivo que igual se puede abrir.
  assert.strictEqual(nombreDelArchivo("¿?"), "CV.pdf");
});
