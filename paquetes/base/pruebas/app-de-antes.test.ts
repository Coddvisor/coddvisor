// Las apps anotadas antes de «Estrenar el segundo paso» (RF-NEG-15, T3): la
// migración corre sobre una base que ya tiene gente.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { baseVacia, crearMigrador, cuentaDePrueba, MIGRADOR } from "./apoyo.ts";
import { equipo, integrante, negocioNuevo, sembrarTalento } from "./talento.ts";

const LA_FORMA = "20270121090000_estrenar_la_app_de_codigos.sql";

let db: PGlite;
const cuentas: Record<string, string> = {};

const app = (cuenta: string, situacion: "pendiente" | "activo", estado = "activo") =>
  db.query(
    "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, estado) values (gen_random_uuid(), $1, 'cifrado', $2, $3)",
    [cuenta, situacion, estado],
  );

interface Fila {
  estado: string;
  situacion: string;
  sin_clave: boolean;
  ya_vale: boolean | null;
  confirmada: boolean;
  aviso_hasta: Date | null;
  quitada_como: string | null;
}
const filas = async (cuenta: string) =>
  (
    await db.query<Fila>(
      `select estado, situacion, secreto_cifrado is null as sin_clave, vale_desde <= now() as ya_vale,
              confirmada_en is not null as confirmada, aviso_hasta, quitada_como
         from control.segundo_paso where cuenta_id = $1 order by creado_en, estado desc`,
      [cuentas[cuenta]],
    )
  ).rows;

beforeAll(async () => {
  db = await baseVacia();
  await crearMigrador(db);
  const todas = await migracionesDe("talento-comunidad");
  const i = todas.findIndex((m) => m.nombre === LA_FORMA);
  assert.isAbove(i, 0, "no está la migración");
  const aplicar = (cuales: typeof todas) =>
    aplicarMigraciones((sql) => db.exec(sql), cuales, MIGRADOR);
  await aplicar(todas.slice(0, i));
  await sembrarTalento(db);
  const g = await negocioNuevo(db);
  cuentas.duena = g.cuenta;
  cuentas.vendedor = await integrante(db, g, "vendedor");
  cuentas.administra = (await equipo(db, "administrador", false)).cuenta;
  cuentas.revisa = (await equipo(db, "revisor", false)).cuenta;
  cuentas.aMedias = await cuentaDePrueba(db);
  for (const c of ["duena", "vendedor", "administra", "revisa"])
    await app(cuentas[c] as string, "activo");
  await app(cuentas.aMedias as string, "pendiente");
  await app(cuentas.duena as string, "pendiente", "eliminado");
  // Ninguna puerta deja una así, pero la migración no se cae si existe.
  cuentas.apagada = await cuentaDePrueba(db);
  await app(cuentas.apagada as string, "activo", "inactivo");
  await aplicar(todas.slice(i));
}, 180_000);
afterAll(async () => {
  await db.close();
});

describe("RF-NEG-15: las apps de antes", () => {
  it.each(["duena", "administra"])(
    "RF-NEG-15: la de quien ya daba accesos (%s) sigue valiendo, con su aviso por empezar",
    async (cuenta) => {
      const viva = (await filas(cuenta)).find((f) => f.estado === "activo");
      assert.deepInclude(viva, {
        situacion: "activo",
        confirmada: true,
        ya_vale: true,
        sin_clave: false,
        aviso_hasta: null,
      });
    },
  );

  it.each(["vendedor", "revisa"])(
    "RF-NEG-15: la de quien no los daba (%s) queda confirmada, sin fecha para darlos",
    async (cuenta) => {
      const [viva] = await filas(cuenta);
      assert.deepInclude(viva, { confirmada: true, ya_vale: null, sin_clave: false });
    },
  );

  it("RF-NEG-15: la que no dio su primer código se quita y pierde su clave", async () => {
    assert.deepInclude((await filas("aMedias"))[0], {
      estado: "eliminado",
      sin_clave: true,
      quitada_como: "sin_primer_codigo",
    });
  });

  it("RF-NEG-15: la que ya estaba reemplazada también pierde su clave", async () => {
    const vieja = (await filas("duena")).find((f) => f.estado === "eliminado");
    assert.deepInclude(vieja, { sin_clave: true, quitada_como: "sin_primer_codigo" });
  });

  it("RF-NEG-15: una que dio su código y ya no estaba en uso queda quitada, y la migración corre", async () => {
    assert.deepInclude((await filas("apagada"))[0], {
      estado: "eliminado",
      situacion: "activo",
      confirmada: true,
      sin_clave: true,
    });
  });
});
