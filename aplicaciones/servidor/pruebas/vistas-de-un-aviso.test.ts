// RF-TAL-61 y RF-TAL-24, por la ruta del servidor: POST /api/talento/publico/avisos/{id}/vista (R54, T4). Cuenta que se
// abrió un aviso, solo desde la web real y sin mirar quién; responde 204 siempre, se haya contado o no: contar nunca
// frena la página ni dice si un aviso existe.
import { crearFrenoPorIp } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { entornoDePrueba, Navegador, ORIGEN } from "./apoyo.ts";
import { avisoVisible, escenarioEnPGlite, negocio } from "./postulaciones-apoyo.ts";

const CELULAR =
  "Mozilla/5.0 (Linux; Android 14; SM-A155M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;
let google: GoogleFalso;
let aviso: string;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google, {
    entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" },
    frenoDeVistas: crearFrenoPorIp(3),
  });
  aviso = await avisoVisible(e, await negocio(e));
}, 180_000);
afterAll(async () => {
  await e.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

const mirar = (
  referencia: string,
  {
    origen = ORIGEN,
    navegador = CELULAR,
    ip = crypto.randomUUID() as string,
    cookie,
  }: { origen?: string; navegador?: string; ip?: string; cookie?: string } = {},
) =>
  Promise.resolve(
    e.app.request(new URL(`/api/talento/publico/avisos/${referencia}/vista`, ORIGEN).toString(), {
      method: "POST",
      headers: {
        origin: origen,
        "user-agent": navegador,
        "cf-connecting-ip": ip,
        ...(cookie ? { cookie } : {}),
      },
    }),
  );
const contadas = async () => {
  const [f] = await e.dueno<{ n: number }>(
    "select coalesce(sum(vistas_del_dia + vistas_de_antes), 0)::int as n from control.vistas_del_aviso where aviso_publicado_id = $1",
    [aviso],
  );
  return f?.n ?? 0;
};

describe("RF-TAL-61: contar que se abrió un aviso", () => {
  it("RF-TAL-61: cuenta por su identificador y por la dirección que se comparte", async () => {
    const antes = await contadas();
    const ficha = await new Navegador(e.app).pedir(`/api/talento/publico/avisos/${aviso}`);
    const { direccion } = (await ficha.json()) as { direccion: string };
    for (const referencia of [aviso, direccion]) {
      const r = await mirar(referencia);
      expect(r.status).toBe(204);
      expect(await r.text()).toBe("");
      expect(r.headers.get("cache-control")).toBe("private, no-store");
    }
    expect(await contadas()).toBe(antes + 2);
  });

  it("RF-TAL-61: un robot, otro origen, un aviso que no existe y una ráfaga responden lo mismo y no cuentan", async () => {
    const antes = await contadas();
    const robot = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
    expect((await mirar(aviso, { navegador: robot })).status).toBe(204);
    expect((await mirar(crypto.randomUUID())).status).toBe(204);
    expect((await mirar("no-existe-abc234")).status).toBe(204);
    expect((await mirar(aviso, { origen: "https://de-afuera.example" })).status).toBe(403);
    expect(await contadas()).toBe(antes);
    const ip = "203.0.113.9";
    for (let i = 0; i < 5; i++) expect((await mirar(aviso, { ip })).status).toBe(204);
    expect(await contadas()).toBe(antes + 3);
  });

  it("RF-TAL-61: con la base caída, responde 204 igual", async () => {
    const caido = await escenarioEnPGlite(google, {
      entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" },
    });
    await caido.s.pg.close();
    const r = await caido.app.request(
      new URL(`/api/talento/publico/avisos/${crypto.randomUUID()}/vista`, ORIGEN).toString(),
      { method: "POST", headers: { origin: ORIGEN, "user-agent": CELULAR } },
    );
    expect(r.status).toBe(204);
  });

  it("RF-TAL-24: contar una vista no toca el contador del equipo, que sigue sin saber de qué aviso", async () => {
    const visitas = () =>
      e.dueno<{ n: number }>("select count(*)::int as n from control.visita_por_hora", []);
    const antes = await visitas();
    await mirar(aviso);
    expect(await visitas()).toEqual(antes);
  });
});
