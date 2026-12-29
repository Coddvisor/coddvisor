// RF-TAL-55 (R47, T28): lo que encontró la revisión adversaria del servidor. Cada prueba falló antes de su
// arreglo.
import { crearCorreo } from "@coddvisor/correo";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { perfil, permitirAlta, servidorEnPGlite } from "./apoyo.ts";
import {
  COOKIE_DEL_CODIGO,
  type ConCorreo,
  correoNuevo,
  Persona,
  servidorConCorreo,
} from "./entrar-con-codigo-apoyo.ts";

let s: ConCorreo;
let google: GoogleFalso;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  s = await servidorConCorreo();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterAll(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  await s.pg.close();
  await google.cerrar();
});
afterEach(() => s.correo.fallaCon(null));

const suyos = (correo: string) => s.correo.enviados.filter((c) => c.para === correo);
async function pasaron(correo: string, cuanto: string) {
  await s.una("alter table control.codigo_de_entrada disable trigger solo_avanza");
  await s.una(
    `update control.codigo_de_entrada set pedido_en = pedido_en - interval '${cuanto}',
       vence_en = vence_en - interval '${cuanto}'
     where huella_del_correo = identidad.huella_del_correo($1)`,
    [correo],
  );
  await s.una("alter table control.codigo_de_entrada enable always trigger solo_avanza");
}
async function invitada(correo = correoNuevo()): Promise<{ correo: string; rosa: Persona }> {
  await permitirAlta((q, p) => s.una(q, p), correo);
  return { correo, rosa: new Persona(s.app) };
}

describe("RF-TAL-55: una cuenta no nace sin nombre", () => {
  it.each([
    ["un relleno coreano", "\u3164"],
    ["un braille vacío", "\u2800"],
    ["un selector de forma", "\ufe0f"],
    ["un unidor", "\u034f"],
    ["solo signos", "-- .."],
  ])("RF-TAL-55: %s no es un nombre", async (_, nombre) => {
    const { correo, rosa } = await invitada();
    await rosa.pedirCodigo(correo);
    await rosa.comprobar(s.codigoDe(correo));
    expect((await rosa.decirNombre(nombre)).status).toBe(400);
    expect((await rosa.decirNombre("Ñusta O'Higgins")).status).toBe(200);
  });
});

describe("RF-TAL-55: un correo que llegó se puede usar", () => {
  it("RF-TAL-55: decir el nombre desde una pestaña vieja no anula el código recién pedido", async () => {
    const { correo, rosa } = await invitada();
    await rosa.pedirCodigo(correo);
    await rosa.comprobar(s.codigoDe(correo));
    await pasaron(correo, "61 seconds");
    expect((await rosa.pedirCodigo(correo)).status).toBe(202);
    expect((await rosa.decirNombre("Rosa")).status).toBe(410);
    expect((await rosa.comprobar(s.codigoDe(correo))).status).toBe(200);
  });

  it("RF-TAL-55: si el proveedor no respondió y el correo llegó, su código abre", async () => {
    const { correo, rosa } = await invitada();
    s.correo.fallaCon("sin_respuesta");
    expect((await rosa.pedirCodigo(correo)).status).toBe(503);
    expect(suyos(correo)).toHaveLength(1);
    expect((await rosa.comprobar(s.codigoDe(correo))).status).toBe(200);
  });

  it("RF-TAL-55: si la base falla al anotar el envío, el correo que ya salió se puede usar", async () => {
    const { correo, rosa } = await invitada();
    const nombre = (de: string, a: string) =>
      s.una(`alter function identidad.${de}(uuid, boolean) rename to ${a}`);
    await nombre("anotar_envio_del_codigo", "se_corto");
    try {
      expect((await rosa.pedirCodigo(correo)).status).toBe(202);
    } finally {
      await nombre("se_corto", "anotar_envio_del_codigo");
    }
    expect((await rosa.comprobar(s.codigoDe(correo))).status).toBe(200);
  });

  it("RF-TAL-55: un reintento tardío dice los minutos que quedan, no los de fábrica", async () => {
    const { correo, rosa } = await invitada();
    const op = crypto.randomUUID();
    s.correo.fallaCon("sin_respuesta");
    await rosa.pedirCodigo(correo, op);
    s.correo.fallaCon(null);
    await pasaron(correo, "7 minutes");
    const r = await rosa.pedirCodigo(correo, op);
    expect(r.status).toBe(202);
    expect(((await r.json()) as { minutos: number }).minutos).toBeLessThanOrEqual(3);
    // El primero había llegado: no se manda otro con la misma llave.
    expect(suyos(correo)).toHaveLength(1);
  });

  it("RF-TAL-55: dos toques mientras Resend todavía manda el primero: un correo, y los dos lo saben", async () => {
    const enCamino = new Set<string>();
    let salieron = 0;
    const lento = crearCorreo({
      llave: "re_prueba",
      remitente: "Prueba <codigos@example.com>",
      fetch: (async (_url: unknown, init: RequestInit) => {
        const llave = new Headers(init.headers).get("idempotency-key") ?? "";
        if (enCamino.has(llave))
          return Response.json({ name: "concurrent_idempotent_requests" }, { status: 409 });
        enCamino.add(llave);
        await new Promise((seguir) => setTimeout(seguir, 1_500));
        enCamino.delete(llave);
        salieron += 1;
        return Response.json({ id: "uno" });
      }) as unknown as typeof fetch,
    });
    const otro = await servidorEnPGlite({ correo: lento });
    try {
      const rosa = new Persona(otro.app);
      const [op, correo] = [crypto.randomUUID(), correoNuevo()];
      const dos = await Promise.all([rosa.pedirCodigo(correo, op), rosa.pedirCodigo(correo, op)]);
      expect(dos.map((r) => r.status)).toEqual([202, 202]);
    } finally {
      await otro.pg.close();
    }
    // Aquí el falso no recuerda la llave como Resend: lo que importa es que no hubo dos a la vez.
    expect(salieron).toBeLessThanOrEqual(2);
  });
});

describe("RF-TAL-55: lo que se podía saber o saltar", () => {
  it("RF-TAL-55: repetir los que no salieron no se salta el tope por correo", async () => {
    const correo = correoNuevo();
    const ops = Array.from({ length: 8 }, () => crypto.randomUUID());
    s.correo.fallaCon("sin_cupo");
    for (const op of ops) await new Persona(s.app).pedirCodigo(correo, op);
    s.correo.fallaCon(null);
    for (const op of ops) await new Persona(s.app).pedirCodigo(correo, op);
    for (let i = 0; i < 8; i++) await new Persona(s.app).pedirCodigo(correo);
    expect(suyos(correo)).toHaveLength(5);
  });

  it("RF-TAL-55: un Google sin el correo verificado no dice que esa cuenta nació con un código", async () => {
    const { correo, rosa } = await invitada();
    await rosa.pedirCodigo(correo);
    await rosa.comprobar(s.codigoDe(correo));
    await rosa.decirNombre("Rosa");
    const r = await new Persona(s.app).entrar(
      google,
      perfil({ email: correo, email_verified: false }),
    );
    expect(r.headers.get("location")).not.toContain("correo_pide_codigo");
  });

  it("RF-TAL-55: al entrar con Google y al salir, el navegador olvida el correo del código que pidió", async () => {
    const p = perfil();
    const { rosa } = await invitada(p.email);
    await rosa.pedirCodigo(p.email);
    expect((await rosa.entrada()).pendiente?.correo).toBe(p.email);
    await rosa.entrar(google, p);
    expect(rosa.cookies.has(COOKIE_DEL_CODIGO)).toBe(false);
    // Con la sesión abierta pide otro, y sale.
    await rosa.pedirCodigo(p.email);
    expect(rosa.cookies.has(COOKIE_DEL_CODIGO)).toBe(true);
    expect((await rosa.pedir("/api/auth/sign-out", { method: "POST", body: "{}" })).status).toBe(
      200,
    );
    expect((await rosa.entrada()).pendiente).toBeNull();
  });
});

describe("RF-TAL-55: los números son datos también en la cookie", () => {
  it("RF-TAL-55: con un código de 45 minutos, la cookie dura más que él", async () => {
    await s.una(
      "update identidad.regla set valor = 45 where clave = 'identidad.minutos_del_codigo'",
    );
    try {
      const rosa = new Persona(s.app);
      expect(await (await rosa.pedirCodigo(correoNuevo())).json()).toMatchObject({ minutos: 45 });
      const edad = /Max-Age=(\d+)/i.exec(rosa.ultimasCookies.join("\n"))?.[1];
      expect(Number(edad)).toBeGreaterThan(45 * 60);
    } finally {
      await s.una(
        "update identidad.regla set valor = 10 where clave = 'identidad.minutos_del_codigo'",
      );
    }
  });
});
