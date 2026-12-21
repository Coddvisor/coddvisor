// RF-TAL-01: el nombre y la foto de la cuenta vienen de Google al entrar. Los
// ven las listas de integrantes, el panel del equipo y lo anotado, así que la
// persona no los cambia por su cuenta con un pedido a Better Auth: esa ruta
// no existe para la web.

import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador, perfil, permitirAlta, type Servidor, servidorEnPGlite } from "./apoyo.ts";

let google: GoogleFalso;
let s: Servidor & { pg: PGlite };

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  s = await servidorEnPGlite();
});
afterAll(async () => {
  await s?.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

/** Como dueño de la base: el servidor deja la sesión en el rol de Better Auth. */
async function comoDueno<T>(fn: () => Promise<T>): Promise<T> {
  await s.pg.exec("reset role");
  try {
    return await fn();
  } finally {
    await s.pg.exec("set role coddvisor_autenticacion");
  }
}

describe("RF-TAL-01: la cuenta no se cambia por la puerta de Better Auth", () => {
  it("RF-TAL-01: con la sesión abierta, POST /api/auth/update-user responde 404 y el nombre y la foto siguen como los dejó Google", async () => {
    const p = perfil({ name: "Nombre de Google" });
    await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
    const n = new Navegador(s.app);
    expect((await n.entrar(google, p)).status).toBe(302);

    const r = await n.pedir("/api/auth/update-user", {
      method: "POST",
      body: JSON.stringify({ name: "Dueño principal", image: "https://example.com/otra.png" }),
    });
    expect(r.status).toBe(404);

    const [cuenta] = await comoDueno(
      async () =>
        (
          await s.pg.query<{ nombre: string; imagen: string | null }>(
            "select nombre, imagen from control.cuenta where correo = $1",
            [p.email],
          )
        ).rows,
    );
    expect(cuenta?.nombre).toBe("Nombre de Google");
    expect(cuenta?.imagen).not.toBe("https://example.com/otra.png");
  });
});
