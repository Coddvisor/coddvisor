// RF-TAL-32, RF-TAL-54 (R60, revisión adversaria): «Guardar cambios» con un local, contra otra cosa
// del mismo negocio. Cada prueba fuerza el orden; ninguna de las dos puede terminar en 503
// por esperarse en círculo (40P01). Corre sobre la imagen de Supabase (PostgreSQL 17).
import type { FichaDelNegocio, LocalesDelNegocio } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, type Negocio, negocio } from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const FICHA = "/api/talento/negocio/ficha";
const locales = async (g: Negocio) =>
  ((await (await g.n.pedir("/api/talento/negocio/locales")).json()) as LocalesDelNegocio).locales;

/** Prepara «Guardar cambios» con lo que se lee ahora. Se manda al llamarla. */
async function guardar(g: Negocio, local?: object, ficha: object = {}) {
  const f = (await (await g.n.pedir(FICHA)).json()) as FichaDelNegocio;
  const cuerpo = JSON.stringify({
    opId: crypto.randomUUID(),
    version: f.version,
    nombre: f.nombre,
    giro: null,
    desdeAnio: null,
    tamano: null,
    frase: null,
    ...ficha,
    ...(local ? { local: { opId: crypto.randomUUID(), ...local } } : {}),
  });
  return () => g.n.pedir(FICHA, { method: "PUT", body: cuerpo });
}
const nuevo = (nombre: string) => ({
  nombre,
  direccion: "Jr. Dos 2",
  distrito: { escrito: "Distrito Dos" },
  zonaHoraria: "America/Lima",
});

/** Pone a los dos en fila, en ese orden, detrás del candado del negocio, y lo suelta. */
async function enFila(
  g: Negocio,
  primero: () => Promise<Response>,
  segundo: () => Promise<Response>,
) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${g.negocioId}`}, 0))`;
  const uno = primero();
  await t.esperarEsperas(1);
  const dos = segundo();
  await t.esperarEsperas(2);
  await candado`commit`;
  candado.release();
  return Promise.all([uno, dos]);
}

describe("RF-TAL-32: «Guardar cambios» con un local no se espera en círculo", () => {
  it("RF-TAL-32: uno corrige el nombre del local y otro suma uno con ese nombre", async () => {
    const g = await negocio(t);
    const [l] = await locales(g);
    const corregir = await guardar(g, {
      id: l?.id,
      version: l?.version,
      nombre: "Norte",
      direccion: l?.direccion,
    });
    const sumar = await guardar(g, nuevo("Norte"));
    const respuestas = await enFila(g, corregir, sumar);
    const estados = respuestas.map((r) => r.status);
    expect(estados).toContain(200);
    expect(estados).not.toContain(503);
  });

  it("RF-TAL-32, RF-TAL-04: la dueña corrige su RUC mientras se suma un local", async () => {
    const g = await negocio(t);
    const corregirRuc = () =>
      g.n.pedir("/api/negocio/identificador", {
        method: "POST",
        body: JSON.stringify({
          opId: crypto.randomUUID(),
          visto: g.ruc,
          identificadorTributario: rucDePrueba(),
        }),
      });
    const [ruc, suma] = await enFila(g, corregirRuc, await guardar(g, nuevo("Norte")));
    expect([ruc.status, suma.status]).toEqual([200, 200]);
  });

  it("RF-TAL-32, RF-TAL-04: la carga del padrón escribe la razón social mientras se muda un local y cambia la ficha", async () => {
    const g = await negocio(t);
    const primero = await avisoVisible(t, g);
    expect((await (await guardar(g, nuevo("Norte")))()).status).toBe(200);
    const [uno, dos] = await locales(g);
    const avisos = [primero, await avisoVisible(t, { ...g, localId: dos?.id ?? "" })];
    // El aviso de id mayor es el del local que se muda.
    const mayor = [...avisos].sort()[1];
    const muda = mayor === avisos[0] ? uno : dos;
    await t.dueno(
      "update nucleo.empresa set razon_social = 'RAZON NUEVA SAC' where tenant_id = $1",
      [g.negocioId],
    );
    const mudar = await guardar(
      g,
      {
        id: muda?.id,
        version: muda?.version,
        nombre: muda?.nombre,
        direccion: "Av. Nueva 12",
        distrito: { escrito: "Distrito Nuevo" },
      },
      { desdeAnio: 2001 },
    );
    await t.dueno(
      "do $$ begin if to_regrole('prueba_padron') is null then create role prueba_padron login password 'prueba' nosuperuser nobypassrls noinherit; grant coddvisor_padron to prueba_padron; end if; end $$",
    );
    const padron = postgres(`postgres://prueba_padron:prueba@${t.b.base}`, {
      prepare: false,
      max: 1,
    });

    // Guardar se detiene al trabar la ficha: ya trabó el aviso de id mayor y le falta el otro.
    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.ficha_del_negocio where tenant_id = ${g.negocioId} for update`;
    const guardado = mudar();
    await t.esperarEsperas(1);
    // La carga traba el de id menor y espera el mayor.
    const carga = padron
      .begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_padron");
        await tx.unsafe("select empleo.padron_publicar_razones_sociales('PE')");
      })
      .then(
        () => "cargó",
        (e: { code?: string; message: string }) => `falló ${e.code} ${e.message}`,
      );
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const r = await guardado;
    const c = await carga;
    await padron.end();
    expect({ guardar: r.status, carga: c }).toEqual({ guardar: 200, carga: "cargó" });
  });
});
