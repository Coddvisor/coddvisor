// RF-TAL-31 (R19): lo que puede salir de Talento en un enlace o un cartel, y la
// dirección que se lee de cada aviso. La dirección nace al publicar, se busca
// por su código y no cambia después.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, expect, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  comoRol,
  crearMigrador,
  enTransaccion,
  MIGRADOR,
  MIRAR_RAZONES_SOCIALES,
} from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  LLAVE,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

const MIGRACION = "20270101100000_direccion_del_aviso.sql";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});

async function puedeViajar(texto: string | null): Promise<boolean> {
  const r = await db.query<{ v: boolean }>("select empleo.puede_viajar($1) as v", [texto]);
  return r.rows[0]?.v as boolean;
}

async function direccionDe(base: PGlite, aviso: string) {
  const r = await base.query<{ codigo: string; palabras: string }>(
    "select codigo, palabras from empleo.direccion_de_aviso where id = $1",
    [aviso],
  );
  return r.rows[0];
}

describe("RF-TAL-31: lo que puede viajar fuera de Talento", () => {
  it.each([
    "Vendedora 987654321",
    "Llamar al 987 654 321",
    "Cocinero 987-654-321",
    "Mozo (01) 234.5678",
    "Cajera +51 987 654 321",
    "Ayudante DNI 45678912",
    "Reponedor RUC 20123456789",
    "Vendedora ９８７６５４３２１",
    "Escriba a ventas@tienda.pe",
    "Siga a @latienda",
    "Postule en https://tienda.pe/trabajo",
    "Vea www.tienda.com",
    "Escriba wa.me/51999",
    "Más en mitienda.com.pe",
    "Cocinero 987    654    321",
    "Cocinero 987  -  654  -  321",
    "Cocinero 987 -- - 654 -- - 321",
    "Cocinero 987....654....321",
    "Cocinero 987:654:321",
    "Cocinero 987\n\n\n\n654\n\n\n\n321",
    "Ayudante 98765\u200b\u200b\u200b\u200b4321",
    "Postule en forms.gle/AbC123",
    "Vea linktr.ee/rosaquispe",
    "Mozo youtu.be/abc123",
    "Postule en tienda.xyzw/trabajo",
    "Vea linktr.ee",
    "",
    "   ",
  ])("RF-TAL-31: «%s» no puede viajar", async (texto) => {
    expect(await puedeViajar(texto)).toBe(false);
  });

  it("RF-TAL-31: un dato vacío no puede viajar", async () => {
    expect(await puedeViajar(null)).toBe(false);
  });

  it.each([
    "Ayudante de panadería",
    "Turno de 7:00 a 15:00",
    "Horario 08:00-17:00",
    "Vendedora 2 turnos",
    "Cajero de S.A.C.",
    "Atención 24/7",
    "San Juan de Lurigancho",
  ])("RF-TAL-31: «%s» sí puede viajar", async (texto) => {
    expect(await puedeViajar(texto)).toBe(true);
  });
});

async function corregir(g: Awaited<ReturnType<typeof negocioNuevo>>, id: string, puesto: string) {
  await enNegocio(db, g, async () => {
    await db.query(
      "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
      [crypto.randomUUID(), id],
    );
    const v = await db.query<{ v: number }>("select version as v from empleo.aviso where id = $1", [
      id,
    ]);
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', $4, 'Tareas', false, $5::jsonb, $6)",
      [
        crypto.randomUUID(),
        id,
        g.local,
        puesto,
        JSON.stringify([
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ]),
        v.rows[0]?.v,
      ],
    );
    await db.query(
      "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
      [crypto.randomUUID(), id],
    );
  });
}

/** Un aviso publicado por primera vez con ese puesto: así nacen sus palabras. */
async function publicadoPorPrimeraVez(puesto: string, distrito = "Los Olivos", oficio = "cocina") {
  const g = await negocioNuevo(db);
  await db.query("update nucleo.establecimiento set distrito = $1 where tenant_id = $2", [
    distrito,
    g.negocio,
  ]);
  const id = crypto.randomUUID();
  await enNegocio(db, g, async () => {
    await db.query(
      "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
    );
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, $4, $5, 'Tareas', false, $6::jsonb, null)",
      [
        crypto.randomUUID(),
        id,
        g.local,
        oficio,
        puesto,
        JSON.stringify([
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ]),
      ],
    );
    await db.query(
      "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
      [crypto.randomUUID(), id],
    );
  });
  const rev = await db.query<{ id: string }>(
    "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
    [id],
  );
  if (rev.rows[0]) {
    await db.exec(MIRAR_RAZONES_SOCIALES);
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
    await db.query("select empleo.resolver_revision($1, true, null)", [rev.rows[0].id]);
    await db.exec("commit");
  }
  return { g, id };
}

describe("RF-TAL-31: la dirección de cada aviso", () => {
  it("RF-TAL-31: nace al publicar, con el puesto, el distrito y un código de 6 letras y cifras sin confusiones", async () => {
    const { id } = await publicadoPorPrimeraVez("Ayudante de panadería");
    const d = await direccionDe(db, id);
    expect(d?.palabras).toBe("ayudante-de-panaderia-los-olivos");
    expect(d?.codigo).toMatch(/^[2-9a-hjkmnp-z]{6}$/);
  });

  it("RF-TAL-31: un puesto o un distrito que no puede viajar no entra en las palabras", async () => {
    const { id } = await publicadoPorPrimeraVez("Cocinero 987654321", "Los Olivos 987654321");
    expect((await direccionDe(db, id))?.palabras).toBe("cocina");
  });

  it("RF-TAL-31: el puesto y el distrito juntos no arman un celular en la dirección", async () => {
    const { id } = await publicadoPorPrimeraVez("Mozo 987", "654321 Lima");
    expect((await direccionDe(db, id))?.palabras).toBe("mozo-987");
  });

  it("RF-TAL-31: las palabras largas se cortan entre palabra y palabra", async () => {
    const { id } = await publicadoPorPrimeraVez(
      "Encargada de atención al cliente y de la caja del turno de la mañana",
      "San Juan de Lurigancho",
    );
    expect((await direccionDe(db, id))?.palabras).toBe(
      "encargada-de-atencion-al-san-juan-de-lurigancho",
    );
  });

  it("RF-TAL-31: cerrar, corregir el puesto y volver a publicar no cambia la dirección", async () => {
    const { g, id } = await publicadoPorPrimeraVez("Ayudante de panadería");
    const antes = await direccionDe(db, id);
    await corregir(g, id, "Maestro panadero");
    expect(await direccionDe(db, id)).toEqual(antes);
  });

  it("RF-TAL-31: la aplicación la lee y no la puede escribir", async () => {
    const { id } = await publicadoPorPrimeraVez("Mozo");
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      expect((await direccionDe(db, id))?.palabras).toBe("mozo-los-olivos");
      await expect(
        db.query("update empleo.direccion_de_aviso set palabras = 'otra' where id = $1", [id]),
      ).rejects.toThrow(/permission denied/);
    });
  });

  it("RF-TAL-31: la columna de las palabras está marcada como dato personal", async () => {
    const r = await db.query<{ c: string; e: number }>(
      `select pg_catalog.col_description(a.attrelid, a.attnum) as c, a.attstattarget as e
         from pg_catalog.pg_attribute a
        where a.attrelid = 'empleo.direccion_de_aviso'::regclass and a.attname = 'palabras'`,
    );
    expect(r.rows[0]?.c).toMatch(/^\[personal\]/);
    expect(r.rows[0]?.e).toBe(0);
  });
});

describe("RF-TAL-31: lo que ya estaba publicado", () => {
  it("RF-TAL-31: recibe su dirección sin que cambie cuándo se actualizó", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const i = todas.findIndex((m) => m.nombre === MIGRACION);
    assert.isAtLeast(i, 0, "falta la migración");
    const vieja = await baseVacia();
    await crearMigrador(vieja);
    await aplicarMigraciones((sql) => vieja.exec(sql), todas.slice(0, i), MIGRADOR);
    await sembrarTalento(vieja);
    const revisor = await equipo(vieja);
    const g = await negocioNuevo(vieja);
    const id = await avisoVisible(vieja, g, revisor);
    const sello = () =>
      vieja.query<{ a: string; v: number }>(
        "select actualizado_en::text as a, version as v from empleo.aviso_publicado where id = $1",
        [id],
      );
    const antes = (await sello()).rows[0];

    await aplicarMigraciones((sql) => vieja.exec(sql), todas.slice(i, i + 1), MIGRADOR);

    expect((await direccionDe(vieja, id))?.palabras).toBe("ayudante-de-cocina-distrito");
    expect((await sello()).rows[0]).toEqual(antes);
    await vieja.close();
  }, 60_000);
});
