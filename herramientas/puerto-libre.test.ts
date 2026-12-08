// Dos copias del repositorio corren su prueba de punta a punta a la vez sin
// chocar: cada una toma un puerto libre, o el que diga la variable.
import { createServer } from "node:net";
import { describe, expect, it } from "vitest";
import { puertoDeLaPrueba, puertoLibre } from "./puerto-libre.ts";

const escuchar = (puerto: number) =>
  new Promise<void>((bien, mal) => {
    const s = createServer();
    s.once("error", mal);
    s.listen(puerto, "localhost", () => s.close(() => bien()));
  });

describe("puerto-libre", () => {
  it("da un puerto en el que se puede escuchar", async () => {
    const puerto = puertoLibre();
    expect(puerto).toBeGreaterThan(0);
    await escuchar(puerto);
  });

  it("usa el puerto de la variable si viene", () => {
    expect(puertoDeLaPrueba("PUERTO_X", { PUERTO_X: "4319" })).toBe(4319);
  });

  it("sin variable, toma uno libre y lo deja en la variable para los procesos hijos", () => {
    const entorno: NodeJS.ProcessEnv = {};
    const puerto = puertoDeLaPrueba("PUERTO_X", entorno);
    expect(entorno.PUERTO_X).toBe(String(puerto));
    expect(puertoDeLaPrueba("PUERTO_X", entorno)).toBe(puerto);
  });

  it("una variable que no es un puerto se reemplaza por uno libre", () => {
    const entorno: NodeJS.ProcessEnv = { PUERTO_X: "no" };
    expect(puertoDeLaPrueba("PUERTO_X", entorno)).toBeGreaterThan(0);
  });
});
