// RNF-SEG-01 en el motor de Supabase (R9, T7): dos negocios del Perú por el
// camino real (el servidor empaquetado, en la imagen del motor, con los topes
// del plan gratis y la base de Supabase), cada uno con un aviso visible, un
// borrador y una postulación. Ninguno ve un aviso, un borrador ni una
// postulación del otro: lo ajeno responde 404, igual que lo que no existe.
// Lo mismo en Node lo cubren aislamiento.test.ts, avisos-entre-negocios.test.ts
// y postulaciones-entre-personas.test.ts.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { sembrarPeru } from "@coddvisor/pais-pe";
import { Network, type StartedNetwork } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "../carreras/supabase.ts";
import {
  avisoVisible,
  type Escenario,
  leer,
  type Negocio,
  negocio,
  personaConPerfil,
  postulada,
} from "../postulaciones-apoyo.ts";
import { entornoDelMotor, levantarMotor, type Motor } from "./motor.ts";

let red: StartedNetwork;
let b: BaseDeSupabase;
let google: GoogleFalso;
let motor: Motor;
let e: Escenario;

beforeAll(async () => {
  const entorno = entornoDePrueba();
  red = await new Network().start();
  google = await iniciarGoogleFalso();
  b = await baseDeSupabase(entorno, red);
  await sembrarPeru((q, v) => b.dueno.unsafe(q, v as never[]));
  motor = await levantarMotor({ red, google, entorno: entornoDelMotor(entorno, google) });
  e = {
    app: motor,
    google,
    dueno: async <T>(sql: string, params: unknown[] = []) =>
      (await b.dueno.unsafe(sql, params as never[])) as unknown as T[],
  };
}, 300_000);

afterAll(async () => {
  await motor?.detener();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
  await red?.stop();
});

/** Un aviso guardado y sin publicar: el borrador. */
async function borrador(g: Negocio): Promise<string> {
  const id = crypto.randomUUID();
  const r = await g.n.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({
      id,
      opId: crypto.randomUUID(),
      establecimientoId: g.localId,
      oficio: "cocina",
      puesto: "Mozo de salón",
      tareas: "Atender las mesas y cobrar.",
      pideExperiencia: false,
      opciones: [
        { sueldo: "1200.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
      ],
    }),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return id;
}

interface LoDeUnNegocio {
  g: Negocio;
  aviso: string;
  borrador: string;
  postulacion: string;
}

async function negocioConTodo(): Promise<LoDeUnNegocio> {
  const g = await negocio(e);
  const aviso = await avisoVisible(e, g);
  return {
    g,
    aviso,
    borrador: await borrador(g),
    postulacion: await postulada(e, await personaConPerfil(e), aviso),
  };
}

describe("dos negocios en el motor de Supabase", () => {
  it("RNF-SEG-01: ninguno ve un aviso, un borrador ni una postulación del otro", async () => {
    const a = await negocioConTodo();
    const v = await negocioConTodo();

    for (const [suyo, ajeno] of [
      [a, v],
      [v, a],
    ] as const) {
      const quien = suyo.g;
      // Su lista trae lo suyo y nada del otro.
      const lista = await quien.n.pedir("/api/talento/avisos");
      expect(lista.status, motor.registro()).toBe(200);
      const ids = ((await lista.json()) as { avisos: { id: string }[] }).avisos.map((x) => x.id);
      expect(ids).toEqual(expect.arrayContaining([suyo.aviso, suyo.borrador]));
      expect(ids).not.toContain(ajeno.aviso);
      expect(ids).not.toContain(ajeno.borrador);
      // Lo suyo lo abre.
      expect((await quien.n.pedir(`/api/talento/avisos/${suyo.borrador}`)).status).toBe(200);
      expect((await leer(quien, suyo.postulacion)).status).toBe(200);
      // Lo ajeno responde igual que lo que no existe.
      for (const camino of [
        `/api/talento/avisos/${ajeno.aviso}`,
        `/api/talento/avisos/${ajeno.borrador}`,
        `/api/talento/avisos/${crypto.randomUUID()}`,
        `/api/talento/negocio/avisos/${ajeno.aviso}/postulaciones`,
      ])
        expect((await quien.n.pedir(camino)).status, camino).toBe(404);
      expect((await leer(quien, ajeno.postulacion)).status).toBe(404);
      const elegir = await quien.n.pedir("/api/sesion/negocio", {
        method: "POST",
        body: JSON.stringify({ negocioId: ajeno.g.negocioId }),
      });
      expect(elegir.status).toBe(404);
    }
  });
});
