// RF-TAL-65 (R58, T7 y T8), por las rutas del servidor: cómo responde un negocio.
// - El aviso lo dice con sus números si es de una empresa; de una persona, solo la etiqueta (RF-TAL-04).
// - Mi negocio trae lo mismo que el aviso, y con qué se mide, a cualquiera de sus integrantes (RF-TAL-54, RF-TAL-18).
// - Las dos listas no cambian: ni sus datos ni su orden (RF-TAL-07, RF-TAL-21).
import type { FichaDelNegocio, FichaPublica } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { entornoDePrueba } from "./apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google, { entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" } });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

/** La medida ya hecha: qué cuenta lo prueba paquetes/base/pruebas/respuesta-del-negocio.test.ts. */
const medida = (g: Negocio, porcentaje: number, dias: number | null, rapida: boolean) =>
  e.dueno(
    `insert into control.respuesta_del_negocio (negocio_id, fecha_de_la_medida, porcentaje, dias, es_rapida)
       values ($1, current_date, $2, $3, $4)
       on conflict (negocio_id) do update set porcentaje = $2, dias = $3, es_rapida = $4`,
    [g.negocioId, porcentaje, dias, rapida],
  );
const publica = async (aviso: string) => {
  const r = await (await entrar(e)).n.pedir(`/api/talento/publico/avisos/${aviso}`);
  expect(r.status, await r.clone().text()).toBe(200);
  return { texto: await r.clone().text(), ficha: (await r.json()) as FichaPublica };
};
const ficha = async (p: Persona) => {
  const r = await p.n.pedir("/api/talento/negocio/ficha");
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as FichaDelNegocio;
};
const conAviso = async (familia?: Parameters<typeof negocio>[1]): Promise<[Negocio, string]> => {
  const g = await negocio(e, familia);
  return [g, await avisoVisible(e, g)];
};

describe("RF-TAL-65: el aviso dice cómo responde el negocio", () => {
  it("RF-TAL-65: de una empresa, alta o baja, con sus días", async () => {
    const [g, aviso] = await conAviso();
    await medida(g, 93, 2, true);
    expect((await publica(aviso)).ficha.comoResponde).toEqual({
      porcentaje: 93,
      dias: 2,
      rapido: true,
    });
    await medida(g, 0, null, false);
    expect((await publica(aviso)).ficha.comoResponde).toEqual({
      porcentaje: 0,
      dias: null,
      rapido: false,
    });
  });

  it("RF-TAL-65: sin cifra, null, y el resto del aviso igual que siempre", async () => {
    const [, aviso] = await conAviso();
    expect((await publica(aviso)).ficha.comoResponde).toBeNull();
  });

  it("RF-TAL-65 y RF-TAL-04: de una persona, solo la etiqueta; ninguna respuesta pública trae sus números", async () => {
    const [g, aviso] = await conAviso("personaNatural");
    await medida(g, 97, 2, true);
    const p = await publica(aviso);
    expect(p.ficha.comoResponde).toEqual({ porcentaje: null, dias: null, rapido: true });
    // Sin los ids, las fechas ni la dirección del aviso: llevan cifras de la hora, y a ratos un 97.
    const sinLaHora = p.texto.replace(
      /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}|\d{4}-\d\d-\d\dT[\d:.]+Z|"direccion":"[^"]*"/g,
      "",
    );
    expect(sinLaHora).toContain('"rapido":true');
    expect(sinLaHora).not.toContain("97");
    await medida(g, 41, 6, false);
    expect((await publica(aviso)).ficha.comoResponde).toBeNull();
  });

  it("RF-TAL-65: si leer la cifra falla, el aviso se muestra igual, sin ella", async () => {
    const [g, aviso] = await conAviso();
    await medida(g, 93, 2, true);
    await e.dueno("revoke execute on function empleo.respuesta_del_aviso(uuid) from coddvisor_app");
    try {
      const { ficha: f } = await publica(aviso);
      expect(f.id).toBe(aviso);
      expect(f.comoResponde).toBeNull();
    } finally {
      await e.dueno("grant execute on function empleo.respuesta_del_aviso(uuid) to coddvisor_app");
    }
  });

  it("RF-TAL-07 y RF-TAL-65: la lista pública no la lleva ni cambia de orden", async () => {
    const [lento, uno] = await conAviso();
    const [rapido, dos] = await conAviso();
    const lista = async () => {
      const r = await (await entrar(e)).n.pedir("/api/talento/publico/avisos");
      expect(r.status).toBe(200);
      return r.text();
    };
    const antes = await lista();
    expect(antes.indexOf(dos)).toBeLessThan(antes.indexOf(uno));
    await medida(lento, 100, 1, true);
    await medida(rapido, 3, 9, false);
    expect(await lista()).toBe(antes);
    expect(antes).not.toContain("comoResponde");
  });

  it("RF-TAL-21 y RF-TAL-65: la lista de postulantes no la lleva ni cambia de orden", async () => {
    const [g, aviso] = await conAviso();
    for (let i = 0; i < 2; i++) await postulada(e, await personaConPerfil(e), aviso);
    const lista = async () => {
      const r = await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
      expect(r.status).toBe(200);
      return r.text();
    };
    const antes = await lista();
    await medida(g, 50, 4, false);
    expect(await lista()).toBe(antes);
  });
});

describe("RF-TAL-54 y RF-TAL-65: Mi negocio", () => {
  it("RF-TAL-54: la vista previa trae lo mismo que el aviso, y con qué se mide", async () => {
    const [g, aviso] = await conAviso();
    await medida(g, 40, 6, false);
    const f = await ficha(g);
    expect(f.comoResponde).toEqual((await publica(aviso)).ficha.comoResponde);
    expect(f.medicion).toEqual({ minimoDePersonas: 5, diasParaResponder: 10 });
  });

  it("RF-TAL-18: el encargado lee lo que lee el público, y con RUC de persona ningún número", async () => {
    const [g] = await conAviso("personaNatural");
    await medida(g, 97, 2, true);
    const encargado = await integrante(e, g, "encargado");
    for (const p of [g, encargado])
      expect((await ficha(p)).comoResponde).toEqual({ porcentaje: null, dias: null, rapido: true });
  });

  it("RF-TAL-65: guardar la ficha también la devuelve", async () => {
    const [g] = await conAviso();
    await medida(g, 93, 2, true);
    const { version, nombre } = await ficha(g);
    const r = await g.n.pedir("/api/talento/negocio/ficha", {
      method: "PUT",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        version,
        nombre,
        giro: null,
        desdeAnio: 2014,
        tamano: null,
        frase: null,
      }),
    });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(((await r.json()) as FichaDelNegocio).comoResponde?.porcentaje).toBe(93);
  });
});
