// RF-TAL-24, por la ruta del servidor: POST /api/talento/visitas (R13,
// solicitud 2, T16; plan, decisión 2). Cuenta solo la web real, cuyo origen
// sale del entorno; un robot no cuenta; un freno por dirección en la memoria
// ataja una ráfaga sin guardarla ni anotarla; y la ruta responde 204 aunque no
// cuente, también con la base caída: contar nunca frena la página.
import { crearFrenoPorIp } from "@coddvisor/empleo/servidor";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crearApp } from "../src/app.ts";
import { conexionPGlite } from "../src/conexion-pglite.ts";
import { entornoDePrueba, ORIGEN, type Servidor, servidorEnPGlite } from "./apoyo.ts";

const CELULAR =
  "Mozilla/5.0 (Linux; Android 14; SM-A155M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const COMPUTADORA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const TABLETA =
  "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const ROBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const PROTOTIPO = "https://prototipo.coddvisor.test";

let s: Servidor & { pg: import("@electric-sql/pglite").PGlite };

beforeAll(async () => {
  s = await servidorEnPGlite({
    entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE", ORIGENES_DE_CONFIANZA: [PROTOTIPO] },
    frenoDeVisitas: crearFrenoPorIp(3),
  });
});
afterAll(async () => {
  await s.pg.close();
});

interface Desde {
  origen?: string;
  navegador?: string;
  ip?: string;
}

interface Visita {
  pagina?: string;
  referente?: string | null;
  marca?: string | null;
}

/** Una visita, como la manda la web: con su origen, su navegador y su dirección. */
function visitar(
  v: Visita,
  { origen = ORIGEN, navegador = CELULAR, ip = crypto.randomUUID() as string }: Desde = {},
): Promise<Response> {
  return Promise.resolve(
    s.app.request(new URL("/api/talento/visitas", ORIGEN).toString(), {
      method: "POST",
      headers: {
        origin: origen,
        "user-agent": navegador,
        "cf-connecting-ip": ip,
        "content-type": "application/json",
      },
      body: JSON.stringify({ pagina: "avisos", ...v }),
    }),
  );
}

/** Lo contado en la hora de ahora, por página, origen y equipo. */
async function contado(pagina: string, origen: string, equipo: string): Promise<number> {
  await s.pg.exec("reset role");
  try {
    const r = await s.pg.query<{ n: number }>(
      `select coalesce(sum(entradas), 0)::int as n from control.visita_por_hora
        where pais_codigo = 'PE' and tipo_de_pagina_codigo = $1 and origen_codigo = $2 and equipo = $3`,
      [pagina, origen, equipo],
    );
    return r.rows[0]?.n ?? 0;
  } finally {
    await s.pg.exec("set role coddvisor_autenticacion");
  }
}

describe("RF-TAL-24: la ruta de visitas", () => {
  it("RF-TAL-24: una visita de la web real se cuenta, con su página, su origen y su equipo, y responde 204", async () => {
    const antes = await contado("avisos", "directo", "celular");
    const r = await visitar({ referente: null });
    expect(r.status).toBe(204);
    expect(await contado("avisos", "directo", "celular")).toBe(antes + 1);
  });

  it("RF-TAL-24: el equipo sale del navegador: computadora y tableta", async () => {
    const pc = await contado("portada", "directo", "computadora");
    const tab = await contado("portada", "directo", "tableta");
    await visitar({ pagina: "portada" }, { navegador: COMPUTADORA });
    await visitar({ pagina: "portada" }, { navegador: TABLETA });
    expect(await contado("portada", "directo", "computadora")).toBe(pc + 1);
    expect(await contado("portada", "directo", "tableta")).toBe(tab + 1);
  });

  it("RF-TAL-24: de dónde llega sale del catálogo: WhatsApp por el enlace, el cartel por su marca, otro sitio y la propia web", async () => {
    const wa = await contado("aviso", "whatsapp", "celular");
    const cartel = await contado("aviso", "cartel", "celular");
    const otro = await contado("aviso", "otro_sitio", "celular");
    const directo = await contado("aviso", "directo", "celular");
    await visitar({ pagina: "aviso", referente: "https://wa.me/" });
    await visitar({ pagina: "aviso", referente: "android-app://com.whatsapp/" });
    await visitar({ pagina: "aviso", referente: "https://www.google.com/", marca: "cartel" });
    await visitar({ pagina: "aviso", referente: "https://un-blog.example/nota" });
    await visitar({ pagina: "aviso", referente: `${ORIGEN}/avisos` });
    expect(await contado("aviso", "whatsapp", "celular")).toBe(wa + 2);
    expect(await contado("aviso", "cartel", "celular")).toBe(cartel + 1);
    expect(await contado("aviso", "otro_sitio", "celular")).toBe(otro + 1);
    expect(await contado("aviso", "directo", "celular")).toBe(directo + 1);
  });

  it("RF-TAL-29, RF-TAL-24: una visita al CV a toques se cuenta como «cv»", async () => {
    const antes = await contado("cv", "directo", "celular");
    expect((await visitar({ pagina: "cv" })).status).toBe(204);
    expect(await contado("cv", "directo", "celular")).toBe(antes + 1);
  });

  it("RF-TAL-24: un robot no se cuenta, y la ruta responde 204 igual", async () => {
    const antes = await contado("avisos", "directo", "celular");
    const r = await visitar({}, { navegador: ROBOT });
    expect(r.status).toBe(204);
    expect(await contado("avisos", "directo", "celular")).toBe(antes);
  });

  it("RF-TAL-24: solo cuenta la web real: otro origen de confianza (el prototipo) no se cuenta, y uno de afuera no entra", async () => {
    const antes = await contado("avisos", "directo", "celular");
    expect((await visitar({}, { origen: PROTOTIPO })).status).toBe(204);
    expect((await visitar({}, { origen: "https://de-afuera.example" })).status).toBe(403);
    expect(await contado("avisos", "directo", "celular")).toBe(antes);
  });

  it("RF-TAL-24: una página que no está en el catálogo no se cuenta, y responde 204", async () => {
    const r = await visitar({ pagina: "no_existe" });
    expect(r.status).toBe(204);
  });

  it("RF-TAL-24: una ráfaga desde una misma dirección se frena en la memoria, sin guardarla", async () => {
    const ip = "203.0.113.7";
    const antes = await contado("para_negocios", "directo", "celular");
    for (let i = 0; i < 5; i++)
      expect((await visitar({ pagina: "para_negocios" }, { ip })).status).toBe(204);
    expect(await contado("para_negocios", "directo", "celular")).toBe(antes + 3);
    await s.pg.exec("reset role");
    try {
      // La dirección no queda en ninguna columna de texto del contador.
      const columnas = await s.pg.query<{ c: string }>(
        `select column_name as c from information_schema.columns
          where table_schema = 'control' and table_name = 'visita_por_hora'`,
      );
      expect(columnas.rows.map((f) => f.c).join(" ")).not.toMatch(/(^| )ip( |$)|direccion/);
    } finally {
      await s.pg.exec("set role coddvisor_autenticacion");
    }
  });
});

describe("RF-TAL-24: contar nunca frena la página", () => {
  it("RF-TAL-24: con la base caída, la ruta responde 204 sin esperar", async () => {
    const caido = await servidorEnPGlite({
      entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" },
    });
    await caido.pg.close();
    const r = await caido.app.request(new URL("/api/talento/visitas", ORIGEN).toString(), {
      method: "POST",
      headers: { origin: ORIGEN, "user-agent": CELULAR, "content-type": "application/json" },
      body: JSON.stringify({ pagina: "avisos" }),
    });
    expect(r.status).toBe(204);
  });

  it("RF-TAL-24: sin el país de Talento en el entorno, no cuenta y responde 204", async () => {
    const sinPais = crearApp({
      entorno: entornoDePrueba(),
      conexion: await conexionPGlite(s.pg),
    });
    const antes = await contado("avisos", "directo", "celular");
    const r = await sinPais.request(new URL("/api/talento/visitas", ORIGEN).toString(), {
      method: "POST",
      headers: { origin: ORIGEN, "user-agent": CELULAR, "content-type": "application/json" },
      body: JSON.stringify({ pagina: "avisos" }),
    });
    expect(r.status).toBe(204);
    expect(await contado("avisos", "directo", "celular")).toBe(antes);
  });
});
