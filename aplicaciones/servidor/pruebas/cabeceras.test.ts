// RF-TAL-31 (R19): lo que un chat lee de un aviso al compartir su enlace. El
// servidor arma la cabecera de la página y la puerta solo la pega.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { avisoVisible, type Escenario, escenarioEnPGlite, negocio } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
let aviso: string;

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
  aviso = await avisoVisible(e, await negocio(e));
});

interface Cabecera {
  visible: boolean;
  camino: string | null;
  cabecera: string;
}

async function pedir(referencia: string): Promise<{ r: Response; cuerpo: string }> {
  const r = await new Navegador(e.app).pedir(`/api/talento/publico/cabeceras/${referencia}`);
  return { r, cuerpo: await r.text() };
}
async function cabecera(referencia = aviso): Promise<Cabecera> {
  const { r, cuerpo } = await pedir(referencia);
  expect(r.status, cuerpo).toBe(200);
  return JSON.parse(cuerpo) as Cabecera;
}
const meta = (c: Cabecera, nombre: string): string | undefined =>
  new RegExp(`<meta (?:name|property)="${nombre}" content="([^"]*)">`).exec(c.cabecera)?.[1];

const cambiar = (columnas: string, valores: unknown[] = []) =>
  e.dueno(`update empleo.aviso_publicado set ${columnas} where id = $1`, [aviso, ...valores]);

describe("RF-TAL-31: la cabecera de un aviso compartido", () => {
  it("RF-TAL-31: trae el puesto, el sueldo con su unidad y sus horas, el distrito y la imagen de la marca", async () => {
    await cambiar("distrito = $2", ["Los Olivos"]);
    const c = await cabecera();
    expect(c.visible).toBe(true);
    expect(c.camino).toMatch(/^\/aviso\/[a-z0-9-]+-[2-9a-hjkmnp-z]{6}$/);
    const origen = new URL(meta(c, "og:url") as string).origin;
    expect(meta(c, "og:url")).toBe(`${origen}${c.camino}`);
    expect(meta(c, "og:image")).toBe(`${origen}/compartir.png`);
    const [{ puesto } = { puesto: "" }] = await e.dueno<{ puesto: string }>(
      "select puesto from empleo.aviso_publicado where id = $1",
      [aviso],
    );
    expect(meta(c, "og:title")).toBe(puesto);
    expect(c.cabecera).toContain(`<title>${puesto}, en Coddvisor Talento</title>`);
    expect(meta(c, "og:description")).toMatch(/^S\/ [\d,.]+ al mes, 48 horas por semana/);
    expect(meta(c, "og:description")).toContain("Los Olivos");
    expect(meta(c, "description")).toBe(meta(c, "og:description"));
  });

  it("RF-TAL-31: no trae el nombre del negocio ni las tareas", async () => {
    await cambiar("nombre_publico = $2, tareas = $3", ["Panadería Zeta", "Amasar de madrugada"]);
    const c = await cabecera();
    expect(c.cabecera).not.toContain("Zeta");
    expect(c.cabecera).not.toContain("Amasar");
  });

  it("RF-TAL-31: se pide por el identificador de antes o por la dirección, y dice lo mismo", async () => {
    const porId = await cabecera();
    const referencia = (porId.camino as string).slice("/aviso/".length);
    expect(await cabecera(referencia)).toEqual(porId);
    // Las palabras son adorno: se busca por el código.
    expect(await cabecera(`otras-palabras-${referencia.slice(-6)}`)).toEqual(porId);
  });

  it("RF-TAL-31: un puesto con un celular sale como el oficio, y un distrito así no sale", async () => {
    await cambiar("puesto = $2, distrito = $3, oficio_codigo = 'cocina'", [
      "Cocinero 987 654 321",
      "Escriba a ana@correo.pe",
    ]);
    const c = await cabecera();
    expect(meta(c, "og:title")).toBe("Cocina");
    expect(c.cabecera).not.toContain("987");
    expect(c.cabecera).not.toContain("correo");
  });

  it("RF-TAL-31: con «Otro oficio» sale «Se necesita personal»", async () => {
    await cambiar("puesto = $2, oficio_codigo = 'otro'", ["Llamar al 987654321"]);
    expect(meta(await cabecera(), "og:title")).toBe("Se necesita personal");
  });

  it("RF-TAL-31: un puesto con las marcas de una página web llega como texto", async () => {
    await cambiar("puesto = $2", ['</title><script>"x"</script>\n$& \u0007fin']);
    const c = await cabecera();
    expect(c.cabecera).not.toContain("<script");
    expect(c.cabecera.match(/<\/title>/g)).toHaveLength(1);
    expect(meta(c, "og:title")).toBe(
      "&lt;/title&gt;&lt;script&gt;&quot;x&quot;&lt;/script&gt; $&amp; fin",
    );
  });

  it("RF-TAL-31: cerrado, vencido, pausado, retirado, inexistente o mal escrito responden igual", async () => {
    const respuestas: string[] = [];
    const anotar = async (referencia: string) => {
      const { r, cuerpo } = await pedir(referencia);
      expect(r.status).toBe(200);
      expect(r.headers.get("cache-control")).toBe("public, max-age=60, s-maxage=60");
      respuestas.push(cuerpo);
    };
    for (const cambio of [
      "situacion = 'cerrado'",
      "situacion = 'pausado'",
      "situacion = 'visible', vence_en = now() - interval '1 minute'",
      "vence_en = now() + interval '1 day', estado = 'eliminado'",
    ]) {
      await cambiar(cambio);
      await anotar(aviso);
    }
    await anotar(crypto.randomUUID());
    await anotar("ayudante-zzzzzz");
    await anotar("no-existe");
    expect(new Set(respuestas).size).toBe(1);
    const c = JSON.parse(respuestas[0] as string) as Cabecera;
    expect(c).toMatchObject({ visible: false, camino: null });
    expect(meta(c, "og:title")).toBe("Este aviso ya no está");
    expect(meta(c, "og:url")).toBeUndefined();
    expect(c.cabecera).not.toContain("S/");
  });
});

describe("RF-TAL-31: lo que encontró la revisión adversaria", () => {
  it("RF-TAL-31: con muchas opciones la descripción no queda a medias ni pierde el distrito", async () => {
    await cambiar("distrito = $2", ["Los Olivos"]);
    await e.dueno(
      `insert into empleo.opcion_publicada (id, aviso_publicado_id, orden, sueldo, moneda_codigo, moneda_decimales, unidad_codigo, horas_por_semana, dias_por_semana, personas)
       select gen_random_uuid(), o.aviso_publicado_id, n, o.sueldo, o.moneda_codigo, o.moneda_decimales, o.unidad_codigo, o.horas_por_semana, o.dias_por_semana, o.personas
         from empleo.opcion_publicada o, generate_series(10, 18) n where o.aviso_publicado_id = $1 and o.orden = 1`,
      [aviso],
    );
    const descripcion = meta(await cabecera(), "og:description") as string;
    expect(descripcion.length).toBeLessThanOrEqual(300);
    expect(descripcion).toMatch(/ y más opciones.*Los Olivos\.?$/);
  });

  it("RF-TAL-31: corregido el aviso, la cabecera dice lo que dice ahora", async () => {
    const antes = await cabecera();
    await cambiar("puesto = $2", ["Maestro panadero"]);
    const despues = await cabecera();
    expect(meta(despues, "og:title")).toBe("Maestro panadero");
    expect(despues.camino).toBe(antes.camino);
  });
});

describe("RF-TAL-31: la ficha, la lista y el aviso dan su dirección", () => {
  it("RF-TAL-31: la ficha se abre por la dirección y por el identificador de antes, y la lista la trae", async () => {
    const n = new Navegador(e.app);
    const porId = await (await n.pedir(`/api/talento/publico/avisos/${aviso}`)).json();
    const { direccion } = porId as { direccion: string };
    expect(direccion).toMatch(/-[2-9a-hjkmnp-z]{6}$/);
    const r = await n.pedir(`/api/talento/publico/avisos/${direccion}`);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual(porId);
    const lista = (await (await n.pedir("/api/talento/publico/avisos")).json()) as {
      avisos: { direccion: string }[];
    };
    expect(lista.avisos[0]?.direccion).toBe(direccion);
    expect((await n.pedir("/api/talento/publico/avisos/no-existe")).status).toBe(404);
  });

  it("RF-TAL-31: el negocio ve la dirección de su aviso publicado", async () => {
    const g = await negocio(e);
    const suyo = await avisoVisible(e, g);
    const r = await g.n.pedir(`/api/talento/avisos/${suyo}`);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(((await r.json()) as { direccion: string }).direccion).toMatch(/-[2-9a-hjkmnp-z]{6}$/);
  });
});
