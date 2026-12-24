// R50 de Talento (RF-TAL-06, RF-TAL-25): revisar avisos entrando solo con Google,
// por el servidor de verdad y con Better Auth. Cuida lo que el plan supone de él:
// usar la sesión no la hace reciente, y entrar otra vez crea una nueva (decisión 4).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ENVEJECER_SESIONES, entornoDePrueba, Navegador, perfil, permitirAlta } from "./apoyo.ts";
import { type Escenario, escenarioEnPGlite } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google, { entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" } });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

const cola = async (n: Navegador) => (await n.pedir("/api/equipo/talento/revisiones")).status;

async function delEquipo(rol = "revisor"): Promise<{ n: Navegador; p: ReturnType<typeof perfil> }> {
  const p = perfil();
  await permitirAlta((q, v) => e.dueno(q, v), p.email);
  const n = new Navegador(e.app);
  await n.entrar(google, p);
  const { id } = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  await e.dueno(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, $2, now() - interval '1 minute', 'talento', 'piso')",
    [id, rol],
  );
  return { n, p };
}

describe("RF-TAL-06: revisar entrando solo con Google", () => {
  it("RF-TAL-06: recién entrada ve la cola; pasadas las horas no, aunque siga usando la sesión; y al entrar otra vez, sí", async () => {
    const { n, p } = await delEquipo();
    expect(await cola(n)).toBe(200);
    await e.dueno(ENVEJECER_SESIONES);
    expect(await cola(n)).toBe(404);
    // La sesión sigue abierta, y pedir la cuenta la usa: no la hace reciente.
    expect((await n.pedir("/api/cuenta")).status).toBe(200);
    expect(await cola(n)).toBe(404);
    await n.entrar(google, p);
    expect(await cola(n)).toBe(200);
  });

  it("RF-TAL-06: con la regla cerrada, recién entrada no ve la cola, sin publicar nada", async () => {
    const { n } = await delEquipo();
    expect(await cola(n)).toBe(200);
    await e.dueno("update control.entrada_sin_codigo set vigente_hasta = now()");
    try {
      expect(await cola(n)).toBe(404);
    } finally {
      await e.dueno("update control.entrada_sin_codigo set vigente_hasta = null");
    }
    expect(await cola(n)).toBe(200);
  });

  // El hueco que la especificación acepta («Lo que se pierde»): ya pasaba antes de R50 y lo cierra
  // RF-NEG-15, que pide que otra persona confirme la app. Ese cambio tiene que cambiar esta prueba.
  it("RF-TAL-25: quien administra y no preparó su app la prepara con solo su Google, y con ella ve quién entra", async () => {
    const { n } = await delEquipo("administrador");
    const quienes = async () => (await n.pedir("/api/equipo/talento/quienes")).status;
    expect(await quienes()).toBe(404);
    const app = await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" });
    const { direccion } = (await app.json()) as { direccion: string };
    const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
    const dado = await n.pedir("/api/equipo/segundo-paso", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelPaso(secreto, pasoDe(Date.now())) }),
    });
    expect(dado.status).toBe(204);
    expect(await quienes()).toBe(200);
  });
});
