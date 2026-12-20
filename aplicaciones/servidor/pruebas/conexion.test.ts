// RNF-DIS-03: el tope de cada consulta va pegado al SQL de cada pedido
// (set local statement_timeout). entorno.ts ya lo valida, pero conexionPostgres
// se puede llamar sin pasar por él (las pruebas, otro arranque): por eso se
// niega a abrir la conexión con un tope que no sea un número entero de
// segundos desde 1. 0 sería «sin tope» en PostgreSQL, y un texto acabaría en
// el SQL.
import { describe, expect, it } from "vitest";
import { conexionPostgres } from "../src/conexion.ts";

// Una dirección que nadie escucha: si la guarda no frenara, postgres.js no
// abriría nada hasta la primera consulta, y la promesa se cumpliría igual.
const NADIE = "postgres://nadie:nadie@127.0.0.1:9/nadie";

describe("RNF-DIS-03: el tope de cada consulta es un número entero de segundos", () => {
  it("RNF-DIS-03: conexionPostgres no se arma con un tope de 0, con decimales, NaN, infinito o negativo", async () => {
    for (const segundosPorConsulta of [0, 1.5, Number.NaN, Number.POSITIVE_INFINITY, -1])
      await expect(
        conexionPostgres(NADIE, NADIE, { segundosPorConsulta }),
        String(segundosPorConsulta),
      ).rejects.toThrow("número entero de segundos");
  });

  it("RNF-DIS-03: con un tope entero desde 1 se arma, sin abrir conexiones todavía", async () => {
    const c = await conexionPostgres(NADIE, NADIE, { segundosPorConsulta: 1 });
    await c.cerrar();
  });
});
