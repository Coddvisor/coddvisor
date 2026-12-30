// RF-TAL-55, RNF-PRI-06 (R47, T24): el trabajo de cada día que vacía los códigos viejos para
// entrar con el correo. Qué vacía y cuándo lo prueba la base
// (paquetes/base/pruebas/codigo-de-entrada); aquí, que el trabajo lo hace entero, por
// vueltas, y que lo que anota no dice de quién.
import { trabajosDeIdentidad } from "@coddvisor/identidad/servidor";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ConCorreo,
  correoNuevo,
  Persona,
  servidorConCorreo,
} from "./entrar-con-codigo-apoyo.ts";

let s: ConCorreo;
beforeAll(async () => {
  s = await servidorConCorreo();
});
afterAll(() => s.pg.close());

/** La base con el rol de los trabajos, como la de producción (src/trabajos.ts). */
const base = (pg: PGlite) => ({
  async enTransaccion<T>(
    fn: (tx: { consultar<F>(q: string, p?: readonly unknown[]): Promise<F[]> }) => Promise<T>,
  ): Promise<T> {
    await pg.exec("reset role");
    try {
      return (await pg.transaction(async (tx) => {
        await tx.exec("set local role coddvisor_trabajos");
        return fn({
          consultar: async <F>(q: string, p: readonly unknown[] = []) =>
            (await tx.query<F>(q, [...p])).rows,
        });
      })) as T;
    } finally {
      await pg.exec("set role coddvisor_autenticacion");
    }
  },
});
function limpieza(lote?: number) {
  const encolados: { nombre: string; clave: string | undefined }[] = [];
  const trabajo = trabajosDeIdentidad({
    base: base(s.pg) as never,
    sistema: "talento",
    correos: {} as never,
    cola: {
      encolar: async (nombre, _datos, o) => void encolados.push({ nombre, clave: o?.unoPorClave }),
    },
    ...(lote ? { lote } : {}),
  }).find((t) => t.nombre === "limpiar_codigos");
  return { encolados, correr: () => trabajo?.manejar({}, crypto.randomUUID()) };
}
/** Pide un código y hace como si se hubiera pedido hace tanto. */
async function pedidoHace(cuanto: string) {
  const correo = correoNuevo();
  expect((await new Persona(s.app).pedirCodigo(correo)).status).toBe(202);
  await s.una("alter table control.codigo_de_entrada disable trigger solo_avanza");
  await s.una(
    `update control.codigo_de_entrada set pedido_en = pedido_en - $2::interval, vence_en = vence_en - $2::interval
      where huella_del_correo = identidad.huella_del_correo($1)`,
    [correo, cuanto],
  );
  await s.una("alter table control.codigo_de_entrada enable always trigger solo_avanza");
  return correo;
}
const deEse = async (correo: string) =>
  (
    await s.una<{ n: number }>(
      "select count(*)::int as n from control.codigo_de_entrada where huella_del_correo = identidad.huella_del_correo($1)",
      [correo],
    )
  ).n;
const vaciados = async () =>
  (
    await s.una<{ n: number }>(
      "select count(*)::int as n from control.codigo_de_entrada where estado = 'eliminado'",
    )
  ).n;

describe("RF-TAL-55, RNF-PRI-06: el trabajo limpiar_codigos", () => {
  it("RNF-PRI-06: vacía los de más de 30 días y deja los de hoy, y lo que anota no nombra a nadie", async () => {
    const viejo = await pedidoHace("31 days");
    const deHoy = await pedidoHace("1 minute");
    const { correr, encolados } = limpieza();
    const dijo = await correr();
    expect(await deEse(viejo)).toBe(0);
    expect(await deEse(deHoy)).toBe(1);
    expect(dijo).toMatch(/^\d+ filas$/);
    // Quedó algo que cambiar: vuelve a pasar, con su clave, y en la que no cambia nada termina.
    expect(encolados).toEqual([{ nombre: "limpiar_codigos", clave: "limpiar_codigos" }]);
    encolados.length = 0;
    expect(await correr()).toBe("0 filas");
    expect(encolados).toEqual([]);
  });

  it("RF-TAL-55: con más de los que caben en una vuelta, sigue hasta vaciarlos todos", async () => {
    const antes = await vaciados();
    for (let i = 0; i < 5; i++) await pedidoHace("31 days");
    const { correr, encolados } = limpieza(2);
    let vueltas = 0;
    do {
      encolados.length = 0;
      await correr();
      vueltas += 1;
    } while (encolados.length > 0 && vueltas < 20);
    expect(await vaciados()).toBe(antes + 5);
    expect(vueltas).toBeGreaterThan(2);
    expect(vueltas).toBeLessThan(20);
  });
});
