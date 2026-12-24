// RF-NEG-15 («Estrenar el segundo paso», T13): una app de códigos recién anotada
// todavía no da accesos, y el servidor lo dice con una frase y su fecha, no con
// un 500. Quitar un acceso no espera. Y quien escribe muchos códigos
// equivocados pierde su sesión, solo esa.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Navegador, perfil, permitirAlta } from "./apoyo.ts";
import {
  cambiarSituacion,
  conPlan,
  darSegundoPaso,
  invitar,
  prepararLaApp,
  versionDe,
} from "./integrantes-apoyo.ts";
import {
  type Escenario,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
});

const HORA = 3_600_000;

/** La respuesta dice que la app espera, y hasta cuándo: las 48 horas de fábrica. */
async function esperaDosDias(r: Response) {
  expect(r.status, await r.clone().text()).toBe(403);
  const { clave, detalle } = await problema(r);
  expect(clave).toBe("identidad.errores.app_en_espera");
  expect(detalle).toHaveLength(1);
  const falta = new Date(detalle?.[0] ?? "").getTime() - Date.now();
  expect(falta).toBeGreaterThan(47.9 * HORA);
  expect(falta).toBeLessThanOrEqual(48 * HORA);
}

const membresiaDe = async (g: Negocio, cuenta: string) => {
  const lista = (await (await g.n.pedir("/api/negocio/integrantes")).json()) as {
    integrantes: { id: string; cuentaId: string }[];
  };
  return lista.integrantes.find((i) => i.cuentaId === cuenta)?.id ?? "";
};

describe("RF-NEG-15: una app de códigos nueva espera antes de dar accesos", () => {
  it("RF-NEG-15, EX-04: invitar con la app en espera responde 403, dice desde cuándo y no invita a nadie", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    await prepararLaApp(duena.n);
    await esperaDosDias(await invitar(duena, "alguien@example.com", "vendedor", duena.localId));
    const [filas] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from identidad.invitacion where tenant_id = $1",
      [duena.negocioId],
    );
    expect(filas?.n).toBe(0);
  });

  it("RF-NEG-15: cambiar un rol y reactivar también esperan; suspender no", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    const vendedor = await integrante(e, duena, "encargado");
    const id = await membresiaDe(duena, vendedor.cuenta);
    await prepararLaApp(duena.n);
    await esperaDosDias(
      await duena.n.pedir(`/api/negocio/integrantes/${id}/rol`, {
        method: "POST",
        body: JSON.stringify({
          opId: crypto.randomUUID(),
          version: await versionDe(duena, id),
          rol: "contador",
          localId: null,
        }),
      }),
    );
    expect((await cambiarSituacion(duena, id, "suspender")).status).toBe(200);
    await esperaDosDias(await cambiarSituacion(duena, id, "reactivar"));
  });

  it("RF-NEG-15: pasada la espera, la misma app invita", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    await darSegundoPaso(e, duena.n);
    const r = await invitar(duena, "alguien@example.com", "vendedor", duena.localId);
    expect(r.status, await r.clone().text()).toBe(201);
  });
});

describe("RF-NEG-15: muchos códigos equivocados cierran la sesión que los mandó", () => {
  it("RF-NEG-15: al bloquearse la app, esa sesión se cierra y la otra de la misma persona sigue", async () => {
    const p = perfil();
    await permitirAlta((q, v) => e.dueno(q, v), p.email);
    const suya = new Navegador(e.app);
    await suya.entrar(google, p);
    const ajena = new Navegador(e.app);
    await ajena.entrar(google, p);
    await prepararLaApp(suya);

    const equivocarse = () =>
      ajena.pedir("/api/cuenta/segundo-paso", {
        method: "POST",
        body: JSON.stringify({ codigo: "000000" }),
      });
    let r = await equivocarse();
    for (let i = 0; i < 20 && r.status === 400; i++) r = await equivocarse();
    expect(r.status).toBe(429);
    expect((await problema(r)).clave).toBe("identidad.errores.demasiados_codigos");

    expect((await ajena.pedir("/api/cuenta")).status).toBe(401);
    expect((await suya.pedir("/api/cuenta")).status).toBe(200);
  });
});
