// RF-TAL-16: olvidarme. La persona pide que la olviden: su perfil y la copia
// de sus postulaciones quedan vacíos, el negocio deja de verlas y su sesión
// queda cerrada. Lo que el negocio ya gastó en lecturas no vuelve.
import {
  CLAVE_DE_OTRA_PERSONA,
  ENCABEZADO_DE_LA_CUENTA,
} from "@coddvisor/identidad/contratos/pestana";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  leer,
  negocio,
  PERFIL_COMPLETO,
  personaConPerfil,
  postulada,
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

const olvidarme = (p: { n: { pedir: (r: string, i?: RequestInit) => Promise<Response> } }) =>
  p.n.pedir("/api/talento/olvidarme", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });

describe("RF-TAL-16: olvidarme", () => {
  it("RF-TAL-16: la sesión queda cerrada y los datos vacíos", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    expect((await leer(g, id)).status).toBe(200);

    const r = await olvidarme(p);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toEqual({ sesionCerrada: true });
    expect(r.headers.get("cache-control")).toBe("private, no-store");

    // La sesión ya no vale: ni la cuenta ni el perfil.
    expect((await p.n.pedir("/api/cuenta")).status).toBe(401);
    expect((await p.n.pedir("/api/talento/perfil")).status).toBe(403);

    const perfiles = await e.dueno<Record<string, unknown>>(
      `select nombre, fecha_nacimiento, distrito, celular, presentacion, oficios, experiencia, cuenta_id
         from empleo.perfil_postulante where olvidado_en is not null`,
    );
    expect(perfiles).toHaveLength(1);
    expect(Object.values(perfiles[0] ?? {}).every((v) => v === null)).toBe(true);
    const [postulacion] = await e.dueno<{
      copia: unknown;
      celular_enviado: unknown;
      cuenta_id: unknown;
      situacion: string;
    }>(
      "select copia, celular_enviado, cuenta_id, situacion from empleo.postulacion where id = $1",
      [id],
    );
    expect(postulacion).toEqual({
      copia: null,
      celular_enviado: null,
      cuenta_id: null,
      situacion: "olvidada",
    });
    const [cuenta] = await e.dueno<{ nombre: string; correo: string }>(
      "select nombre, correo from control.cuenta where id = $1",
      [p.cuenta],
    );
    expect(cuenta?.nombre).toBe("");
    expect(cuenta?.correo).not.toContain("@");

    // El negocio ya no la ve ni la lee; la lectura que gastó sigue gastada.
    const lista = (await (
      await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`)
    ).json()) as { postulaciones: unknown[] };
    expect(lista.postulaciones).toEqual([]);
    expect((await leer(g, id)).status).toBe(404);
    const [gastadas] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where usa_cupo",
    );
    expect(gastadas?.n).toBe(1);
    const texto = JSON.stringify(await e.dueno("select * from empleo.postulacion_evento"));
    expect(texto).not.toContain(p.cuenta);
    expect(texto).not.toContain(PERFIL_COMPLETO.nombre);
  });

  it("RF-TAL-16, RNF-SEG-01: si la sesión ya es de otra persona, no la olvida a ella", async () => {
    const [ana, beto] = [await personaConPerfil(e), await personaConPerfil(e)];
    // La pantalla de Ana, en una computadora donde ya entró Beto.
    const r = await beto.n.pedir("/api/talento/olvidarme", {
      method: "POST",
      headers: { [ENCABEZADO_DE_LA_CUENTA]: ana.cuenta },
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    expect(r.status).toBe(409);
    expect(((await r.json()) as { clave: string }).clave).toBe(CLAVE_DE_OTRA_PERSONA);
    const [perfiles] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = any($1::uuid[])",
      [[ana.cuenta, beto.cuenta]],
    );
    expect(perfiles?.n).toBe(2);
  });

  it("RF-TAL-16: sin sesión no olvida a nadie", async () => {
    const p = await personaConPerfil(e);
    p.n.cookies.clear();
    expect((await olvidarme(p)).status).toBe(403);
    const [perfil] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.perfil_postulante where nombre is not null",
    );
    expect(perfil?.n).toBe(1);
  });

  it("RF-TAL-16: una integrante de un negocio vacía su perfil de Talento, pero su cuenta y su sesión siguen", async () => {
    const g = await negocio(e);
    const cajera = await integrante(e, g, "vendedor");
    const { n } = cajera;
    const guardado = await n.pedir("/api/talento/perfil", {
      method: "PUT",
      body: JSON.stringify({ opId: crypto.randomUUID(), version: null, ...PERFIL_COMPLETO }),
    });
    expect(guardado.status).toBe(200);
    const r = await olvidarme(cajera);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ sesionCerrada: false });
    expect((await n.pedir("/api/cuenta")).status).toBe(200);
    expect(await (await n.pedir("/api/talento/perfil")).json()).toEqual({ perfil: null });
  });

  it("RF-TAL-16: una persona del equipo de Coddvisor con su rol vigente no se olvida, y se le dice qué hacer", async () => {
    const p = await personaConPerfil(e);
    await e.dueno(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 minute', 'talento', 'piso')",
      [p.cuenta],
    );
    const r = await olvidarme(p);
    expect(r.status).toBe(409);
    expect(((await r.json()) as { clave: string }).clave).toBe(
      "talento.errores.equipo_no_se_olvida",
    );
    // No tocó nada: su perfil y su sesión siguen.
    expect((await p.n.pedir("/api/cuenta")).status).toBe(200);
    const { perfil } = (await (await p.n.pedir("/api/talento/perfil")).json()) as {
      perfil: { nombre: string } | null;
    };
    expect(perfil?.nombre).toBe(PERFIL_COMPLETO.nombre);
  });
});
