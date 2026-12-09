// La copia de las preguntas de las guías, de punta a punta, contra la base en
// memoria y un sitio de prueba que responde como public.sitio_preguntas_para_la_comunidad:
// de a páginas por el id, y liviano (id, marca y «A mí también me pasa») lo que
// no cambió desde el corte que pide la copia.
//
// El paso del tiempo se simula moviendo hacia atrás, como quien migra, la hora
// en que se tomó la copia: así a la copia siguiente le toca.

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, describe, it } from "node:test";
import { copiasEnCirculacion } from "#modulos/comunidad";
import { crearComunidad, PAIS, type Comunidad } from "../../../../modulos/comunidad/pruebas/apoyo.ts";
import { repartidorDePrueba } from "../../pruebas/repartidor-de-prueba.ts";
import { copiarLasGuias, msDeMarca, type ResultadoDeLaCopia } from "../copia.ts";
import { CAMINO_DE_LA_COPIA, crearLaComunidad, ENCABEZADO_DEL_RELOJ, PREFIJO_DE_LA_COMUNIDAD, RELOJ_DE_LA_COPIA } from "../rutas.ts";
import { TEXTOS } from "../textos.ts";

const HORA_MS = 3_600_000;
const DIA_MS = 24 * HORA_MS;
const SITIO = { direccion: "https://sitio.ejemplo.test", clavePublica: "sb_publishable_de_prueba_0123456789" } as const;

/** Una pregunta como la guarda el sitio. */
interface DelSitio {
  id: string;
  ruta: string;
  texto: string;
  respuesta: string;
  tambien: number;
  publicadaEn: string;
  cambiadaEn: string;
  publicada: boolean;
  /** La firma como la entrega el sitio: null, sin firma. */
  firma: { nombre: string; rol: string | null; rubro: string | null; region: string | null; tamano: string | null } | null;
}

/** Una marca del sitio, con microsegundos como en Postgres. */
const marcaHace = (ms: number, micro = "123456"): string => new Date(Date.now() - ms).toISOString().replace(/\.\d{3}Z$/, (m) => `${m.slice(0, 4)}${micro.slice(3)}+00:00`);

function delSitio(haceMs: number, datos: Partial<DelSitio> = {}): DelSitio {
  const marca = marcaHace(haceMs);
  return {
    id: randomUUID(),
    ruta: "/blog/remype/",
    texto: "Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con mi ayudante que entró en enero?",
    respuesta: "Su ayudante conserva el régimen general, porque ya trabajaba con usted antes de la inscripción.",
    tambien: 0,
    publicadaEn: marca,
    cambiadaEn: marca,
    publicada: true,
    firma: null,
    ...datos,
  };
}

interface Pedido { readonly despues: string | null; readonly desde: string | null; readonly apikey: string | null }

/** El sitio de prueba: responde como la función del sitio, y anota cada pedido. */
function sitioDePrueba(preguntas: DelSitio[], opciones: { porPagina?: number; fallaEnLaPagina?: number | null; responder?: () => Response } = {}) {
  const pedidos: Pedido[] = [];
  const porPagina = opciones.porPagina ?? 2;
  async function pedir(pedido: Request): Promise<Response> {
    const { p_despues: despues, p_cambiadas_desde: desde } = await pedido.json() as { p_despues: string | null; p_cambiadas_desde: string | null };
    pedidos.push({ despues, desde, apikey: pedido.headers.get("apikey") });
    if (opciones.responder !== undefined) return opciones.responder();
    if (opciones.fallaEnLaPagina === pedidos.length) return new Response("caído", { status: 503 });
    const publicadas = preguntas.filter((q) => q.publicada && (despues === null || q.id > despues)).sort((a, b) => (a.id < b.id ? -1 : 1));
    const pagina = publicadas.slice(0, porPagina);
    const corte = desde === null ? null : Date.parse(desde);
    const cuerpo = {
      preguntas: pagina.map((q) => (corte !== null && (msDeMarca(q.cambiadaEn) ?? 0) <= corte
        ? { id: q.id, cambiada_en: q.cambiadaEn, tambien: q.tambien }
        : {
          id: q.id, texto: q.texto, sin_firma: q.firma === null, firma_nombre: q.firma?.nombre ?? null, firma_rol: q.firma?.rol ?? null,
          rubro: q.firma?.rubro ?? null, region: q.firma?.region ?? null, tamano: q.firma?.tamano ?? null,
          respuesta: q.respuesta, respondida_en: q.publicadaEn, publicada_en: q.publicadaEn, tambien: q.tambien, ruta: q.ruta, cambiada_en: q.cambiadaEn,
        })),
      siguiente: publicadas.length > porPagina ? (pagina.at(-1)?.id ?? null) : null,
    };
    return new Response(JSON.stringify(cuerpo), { status: 200, headers: { "content-type": "application/json" } });
  }
  return { pedir, pedidos };
}

let c: Comunidad;
let fallos: unknown[];

const copiar = async (pedir: (p: Request) => Promise<Response>): Promise<ResultadoDeLaCopia> => await copiarLasGuias({
  repartidor: repartidorDePrueba(c.db, { enFila: true }), firmar: c.firmar, pais: PAIS, sitio: SITIO, pedir, reloj: Date.now,
  anotar: (e) => { fallos.push(e); },
});

/** Como si la última copia se hubiera tomado hace una hora y un minuto: a la siguiente le toca. */
const pasaLaHora = async (): Promise<void> => {
  await c.comoQuienMigra(async (t) => {
    // El corte nunca pasa de la toma (la tabla lo exige): si queda después, baja con ella. Bajarlo es seguro.
    await t.consultar(`update comunidad.copia_de_las_guias set tomada_en = tomada_en - interval '61 minutes',
                        terminada_en = terminada_en - interval '61 minutes',
                        liviano_hasta_en = least(liviano_hasta_en, tomada_en - interval '61 minutes') where pais_codigo = $1`, [PAIS]);
  });
};

/** Lo copiado de una pregunta del sitio, como lo lee quien migra. */
async function copiada(id: string): Promise<{ texto: string | null; tambien: number } | null> {
  return await c.comoQuienMigra(async (t) => {
    const [f] = await t.consultar(`select a.texto, a.tambien_en_la_guia from comunidad.aporte a where a.id = comunidad.id_de_lo_cargado('guia', $1)`, [id]);
    return f === undefined ? null : { texto: f["texto"] as string | null, tambien: Number(f["tambien_en_la_guia"]) };
  });
}

/** La página de una pregunta copiada, como la ve quien lee la comunidad. */
async function hiloEnLaComunidad(id: string): Promise<{ estado: number; html: string }> {
  const aporte = await c.comoQuienMigra(async (t) => String((await t.consultar(`select comunidad.id_de_lo_cargado('guia', $1)::text as id`, [id]))[0]?.["id"]));
  const atender = crearLaComunidad({
    repartidor: repartidorDePrueba(c.db, { enFila: true }), firmar: c.firmar, pais: PAIS,
    origen: "https://comunidad.ejemplo.test", sitio: "https://www.ejemplo.test", anotarFallo: (e) => { fallos.push(e); },
  });
  const r = await atender(new Request(`https://funcion.ejemplo.test${PREFIJO_DE_LA_COMUNIDAD}/hilo/${aporte}`));
  return { estado: r.status, html: await r.text() };
}

const codigos = (): (string | null)[] => fallos.map((f) => (typeof f === "object" && f !== null && "code" in f ? String(f.code) : null));

before(async () => { c = await crearComunidad(); });
after(async () => { await c.cerrar(); });
beforeEach(() => { fallos = []; });

describe("la copia de las guías", () => {
  const preguntas = [delSitio(3 * DIA_MS), delSitio(2 * DIA_MS), delSitio(DIA_MS), delSitio(DIA_MS / 2), delSitio(DIA_MS / 4)];
  const sitio = sitioDePrueba(preguntas);

  it("la primera vez copia todas, de a páginas, enteras y con la clave pública del sitio", async () => {
    const r = await copiar(sitio.pedir);
    assert.deepEqual(r, { estado: "terminada", enteras: 5, livianas: 0, fallidas: 0, apartadas: 0, quitadas: 0, cortePuesto: true });
    assert.deepEqual(sitio.pedidos.map((p) => p.desde), [null, null, null]);
    assert.ok(sitio.pedidos.every((p) => p.apikey === SITIO.clavePublica));
    for (const q of preguntas) assert.equal((await copiada(q.id))?.texto, q.texto);
    assert.deepEqual(fallos, []);
  });

  it("antes de la hora no le toca, y no le pide nada al sitio", async () => {
    const antes = sitio.pedidos.length;
    assert.deepEqual(await copiar(sitio.pedir), { estado: "no_le_toca" });
    assert.equal(sitio.pedidos.length, antes);
  });

  it("pasada la hora, lo que no cambió viaja liviano y solo sube el «A mí también me pasa» que creció", async () => {
    await pasaLaHora();
    sitio.pedidos.length = 0;
    const [primera, segunda] = preguntas;
    if (primera === undefined || segunda === undefined) throw new Error("faltan preguntas");
    primera.tambien = 4;
    const r = await copiar(sitio.pedir);
    assert.equal(r.estado, "terminada");
    // El corte queda diez minutos antes de la marca más nueva: esa viaja entera; las demás, livianas.
    assert.ok(sitio.pedidos.every((p) => p.desde !== null));
    assert.deepEqual(r.estado === "terminada" ? [r.enteras, r.livianas, r.fallidas] : null, [1, 4, 0]);
    assert.equal((await copiada(primera.id))?.tambien, 4);
    assert.equal((await copiada(segunda.id))?.tambien, 0);
  });

  it("una corrección del equipo llega entera, por su marca más nueva", async () => {
    await pasaLaHora();
    const [, segunda] = preguntas;
    if (segunda === undefined) throw new Error("faltan preguntas");
    segunda.texto = "Mi bodega se inscribió en el REMYPE. ¿Qué pasa con quien ya trabajaba antes?";
    segunda.cambiadaEn = marcaHace(0);
    const r = await copiar(sitio.pedir);
    assert.equal(r.estado, "terminada");
    assert.equal((await copiada(segunda.id))?.texto, segunda.texto);
  });

  it("lo que el sitio archivó sale de circulación, recién después de leer la lista entera", async () => {
    await pasaLaHora();
    const [, , tercera] = preguntas;
    if (tercera === undefined) throw new Error("faltan preguntas");
    tercera.publicada = false;
    const r = await copiar(sitio.pedir);
    assert.equal(r.estado === "terminada" ? r.quitadas : null, 1);
    assert.equal((await copiada(tercera.id))?.texto, null);
  });

  it("si el sitio se cae a la mitad, no quita nada ni mueve el corte: lo que ya tenía sigue a la vista", async () => {
    await pasaLaHora();
    const [, , , cuarta] = preguntas;
    if (cuarta === undefined) throw new Error("faltan preguntas");
    cuarta.publicada = false;
    const caido = sitioDePrueba(preguntas, { fallaEnLaPagina: 2 });
    const corteAntes = await c.comoQuienMigra(async (t) => (await t.consultar(`select liviano_hasta_en::text as c from comunidad.copia_de_las_guias`, []))[0]?.["c"]);
    assert.deepEqual(await copiar(caido.pedir), { estado: "cortada", motivo: "el_sitio_fallo" });
    assert.equal((await copiada(cuarta.id))?.texto, cuarta.texto);
    const corteDespues = await c.comoQuienMigra(async (t) => (await t.consultar(`select liviano_hasta_en::text as c from comunidad.copia_de_las_guias`, []))[0]?.["c"]);
    assert.equal(corteDespues, corteAntes);
    // El registro escribe el código, no el mensaje: el código dice que fue el sitio.
    assert.deepEqual(codigos(), ["sitio_503"]);
    cuarta.publicada = true;
  });

  it("si el sitio no responde, la copia se corta y el registro dice que fue el sitio, con la causa", async () => {
    await pasaLaHora();
    const sinRed = new TypeError("fetch failed");
    assert.deepEqual(await copiar(async () => await Promise.reject(sinRed)), { estado: "cortada", motivo: "el_sitio_fallo" });
    assert.deepEqual(codigos(), ["sitio_sin_respuesta"]);
    assert.equal((fallos[0] as { cause?: unknown }).cause, sinRed);
  });

  it("una lista vacía no quita nada", async () => {
    await pasaLaHora();
    const vacio = sitioDePrueba([]);
    const r = await copiar(vacio.pedir);
    assert.equal(r.estado === "terminada" ? r.quitadas : null, 0);
    const [primera] = preguntas;
    assert.equal((await copiada(primera?.id ?? ""))?.texto, primera?.texto);
  });

  it("una respuesta sin forma corta la copia sin tocar nada", async () => {
    await pasaLaHora();
    const raro = sitioDePrueba(preguntas, { responder: () => new Response(JSON.stringify({ preguntas: "no" }), { status: 200 }) });
    assert.deepEqual(await copiar(raro.pedir), { estado: "cortada", motivo: "sin_forma" });
  });
});

describe("lo que falla en una pregunta", () => {
  it("una guía que la comunidad no conoce se anota, las demás se copian, y la vez siguiente vuelve entera", async () => {
    await pasaLaHora();
    // Las dos llegan enteras; la que falla es media hora más vieja que la buena, así el
    // corte (diez minutos antes de la más nueva) quedaría después de ella si no bajara.
    const desconocida = delSitio(30 * 60_000, { ruta: "/blog/una-guia-que-no-existe/" });
    const buena = delSitio(0);
    const sitio = sitioDePrueba([desconocida, buena]);
    const r = await copiar(sitio.pedir);
    assert.equal(r.estado === "terminada" ? r.fallidas : null, 1);
    assert.deepEqual(codigos(), ["CV330"]);
    assert.equal((await copiada(buena.id))?.texto, buena.texto);
    // El corte quedó antes de su marca, leído en la base: la copia siguiente la pide entera.
    const corte = await c.comoQuienMigra(async (t) => (await t.consultar(`select comunidad.ms_de_instante(liviano_hasta_en)::text as c from comunidad.copia_de_las_guias`, []))[0]?.["c"]);
    assert.ok(Number(corte) < (msDeMarca(desconocida.cambiadaEn) ?? 0), "el corte bajó hasta antes de lo que falló");
  });

  it("lo liviano que nunca se copió vuelve a viajar entero", async () => {
    // Liviana sin estar copiada: solo pasa si algo se perdió. La base lo dice, y el corte retrocede.
    await pasaLaHora();
    const perdida = { id: randomUUID(), cambiada_en: marcaHace(10 * DIA_MS), tambien: 2 };
    const r = await copiar(async () => new Response(JSON.stringify({ preguntas: [perdida], siguiente: null }), { status: 200 }));
    assert.equal(r.estado === "terminada" ? r.fallidas : null, 1);
    const corte = await c.comoQuienMigra(async (t) => (await t.consultar(`select comunidad.ms_de_instante(liviano_hasta_en)::text as c from comunidad.copia_de_las_guias`, []))[0]?.["c"]);
    assert.ok(Number(corte) < (msDeMarca(perdida.cambiada_en) ?? 0));
  });
});

describe("lo que se quita, con cuidado", () => {
  /** El corte de lo liviano, en milisegundos, como lo lee quien migra. */
  const corte = async (): Promise<number> => Number(await c.comoQuienMigra(async (t) =>
    (await t.consultar(`select comunidad.ms_de_instante(liviano_hasta_en)::text as c from comunidad.copia_de_las_guias where pais_codigo = $1`, [PAIS]))[0]?.["c"]));
  /** Una pregunta con una marca vieja, copiada entera: sin corte, la primera vez viaja entera. */
  const copiadaHace = async (haceMs: number, datos: Partial<DelSitio> = {}): Promise<DelSitio> => {
    await pasaLaHora();
    await c.comoQuienMigra(async (t) => { await t.consultar(`update comunidad.copia_de_las_guias set liviano_hasta_en = null where pais_codigo = $1`, [PAIS]); });
    const q = delSitio(haceMs, datos);
    await copiar(sitioDePrueba([q]).pedir);
    assert.equal((await copiada(q.id))?.texto, q.texto);
    return q;
  };

  it("un texto que la comunidad no acepta, de una pregunta nunca copiada, se anota sin sacarla para siempre ni dejar clavado el corte", async () => {
    await pasaLaHora();
    const conEnlace = delSitio(30 * 60_000, { texto: "¿Alguien sabe? Lo leí en sunat.gob.pe y no lo entiendo bien." });
    const buena = delSitio(0);
    const r = await copiar(sitioDePrueba([conEnlace, buena]).pedir);
    assert.deepEqual(r.estado === "terminada" ? [r.fallidas, r.apartadas, r.quitadas] : null, [1, 0, 0], "nada a la vista que apartar");
    assert.deepEqual(codigos(), ["CV327"]);
    const corte = await c.comoQuienMigra(async (t) => (await t.consultar(`select comunidad.ms_de_instante(liviano_hasta_en)::text as c from comunidad.copia_de_las_guias`, []))[0]?.["c"]);
    assert.ok(Number(corte) > (msDeMarca(conEnlace.cambiadaEn) ?? 0), "el corte siguió adelante");
    assert.equal(await copiada(conEnlace.id), null);
    // Cuando el equipo la corrige en el sitio, su marca sube y llega sola.
    await pasaLaHora();
    conEnlace.texto = "¿Alguien sabe? Lo leí en la página de SUNAT y no lo entiendo bien.";
    conEnlace.cambiadaEn = marcaHace(0, "999999");
    await copiar(sitioDePrueba([conEnlace, buena]).pedir);
    assert.equal((await copiada(conEnlace.id))?.texto, conEnlace.texto);
  });

  it("si el equipo corrige en el sitio una pregunta ya copiada y lo nuevo no se acepta, la versión vieja deja de verse hasta que se arregle", async () => {
    const q = await copiadaHace(3 * HORA_MS, { texto: "Mi ayudante, con DNI 41234567, entró en enero. ¿Qué régimen tiene ahora que me inscribí en el REMYPE?" });
    await pasaLaHora();
    // El equipo le quita el DNI, pero la respuesta nueva nombra un dominio: no entra.
    // Otra pregunta, más nueva, lleva el corte después de esta.
    q.texto = "Mi ayudante entró en enero. ¿Qué régimen tiene ahora que me inscribí en el REMYPE?";
    q.respuesta = "Revise los detalles en sunat.gob.pe antes de inscribirse en el régimen.";
    q.cambiadaEn = marcaHace(90 * 60_000);
    const sitio = sitioDePrueba([q, delSitio(0)]);
    const r = await copiar(sitio.pedir);
    assert.deepEqual(r.estado === "terminada" ? [r.fallidas, r.apartadas, r.quitadas] : null, [1, 1, 0]);
    assert.deepEqual(codigos(), ["CV327"]);
    assert.equal((await copiada(q.id))?.texto, null, "la versión con el DNI ya no se ve");
    assert.ok(await corte() > (msDeMarca(q.cambiadaEn) ?? 0), "no baja el corte: se arregla en el sitio");
    // La página dice que la quitó el equipo, sin decir por qué, y le pide a Google que la olvide.
    const fuera = await hiloEnLaComunidad(q.id);
    assert.equal(fuera.estado, 410);
    assert.ok(fuera.html.includes(TEXTOS["comunidad.hilo.fuera.texto-del-equipo"]));
    assert.ok(!fuera.html.includes(TEXTOS["comunidad.hilo.fuera.texto"]) && !fuera.html.includes("41234567"));
    // La hora siguiente, sin cambios en el sitio, llega liviana: la base ya sabe que esa
    // versión no entró. No cuenta como falla ni baja el corte (antes alternaba cada hora).
    await pasaLaHora();
    q.tambien = 2;
    fallos = [];
    const intermedia = await copiar(sitio.pedir);
    assert.deepEqual(intermedia.estado === "terminada" ? [intermedia.livianas >= 1, intermedia.fallidas, intermedia.apartadas] : null, [true, 0, 0]);
    assert.ok(await corte() > (msDeMarca(q.cambiadaEn) ?? 0));
    assert.equal((await copiada(q.id))?.texto, null);
    // El equipo arregla la respuesta en el sitio: vuelve corregida, en la misma dirección.
    await pasaLaHora();
    q.respuesta = "Revise los detalles en la página de SUNAT antes de inscribirse en el régimen.";
    q.cambiadaEn = marcaHace(0, "999999");
    const r2 = await copiar(sitio.pedir);
    assert.deepEqual(r2.estado === "terminada" ? [r2.fallidas, r2.apartadas, r2.quitadas] : null, [0, 0, 0]);
    assert.deepEqual([(await copiada(q.id))?.texto, (await copiada(q.id))?.tambien], [q.texto, 2]);
    const vuelta = await hiloEnLaComunidad(q.id);
    assert.equal(vuelta.estado, 200);
    assert.ok(vuelta.html.includes("la página de SUNAT") && !vuelta.html.includes("41234567"));
  });

  it("una pregunta copiada que pasa a una guía que la comunidad no conoce deja de verse, y vuelve entera con la misma marca", async () => {
    await pasaLaHora();
    const q = delSitio(0);
    await copiar(sitioDePrueba([q]).pedir);
    await pasaLaHora();
    q.ruta = "/blog/una-guia-que-todavia-no-llega/";
    q.cambiadaEn = marcaHace(0, "999999");
    const r = await copiar(sitioDePrueba([q]).pedir);
    assert.deepEqual(r.estado === "terminada" ? [r.fallidas, r.apartadas] : null, [1, 1]);
    assert.deepEqual(codigos(), ["CV330"]);
    assert.equal((await copiada(q.id))?.texto, null);
    // El equipo la devuelve a su guía: entra con esa misma marca. (Si en cambio la guía nueva
    // llegara con su migración, no volvería: lo copiado no cambia de guía, CV332.)
    await pasaLaHora();
    q.ruta = "/blog/remype/";
    await copiar(sitioDePrueba([q]).pedir);
    assert.equal((await copiada(q.id))?.texto, q.texto);
  });

  it("lo liviano con una marca más nueva que lo copiado (un corte mal puesto) deja de verse si su «A mí también me pasa» creció, y viaja entero la vez siguiente", async () => {
    const q = await copiadaHace(3 * HORA_MS);
    await pasaLaHora();
    // El equipo la corrigió, pero el corte quedó después de su marca nueva: llega liviana.
    // Si su «A mí también me pasa» no creciera, la copia no llamaría a la base y no lo
    // sabría: la marca copiada es reservada (está escrito como lo que no cubre).
    q.texto = "Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con quien ya trabajaba conmigo?";
    q.cambiadaEn = marcaHace(90 * 60_000);
    q.tambien = 1;
    await c.comoQuienMigra(async (t) => { await t.consultar(`update comunidad.copia_de_las_guias set liviano_hasta_en = tomada_en where pais_codigo = $1`, [PAIS]); });
    const r = await copiar(sitioDePrueba([q, delSitio(0)]).pedir);
    assert.deepEqual(r.estado === "terminada" ? [r.livianas, r.fallidas, r.apartadas] : null, [1, 1, 1]);
    assert.equal((await copiada(q.id))?.texto, null, "lo viejo no se ve mientras tanto");
    assert.ok(await corte() < (msDeMarca(q.cambiadaEn) ?? 0), "el corte bajó hasta antes de su marca");
    await pasaLaHora();
    await copiar(sitioDePrueba([q]).pedir);
    assert.equal((await copiada(q.id))?.texto, q.texto);
  });

  it("si la base no deja apartar, lo anota y la pregunta vuelve a viajar entera, aunque el texto se arregle en el sitio", async () => {
    const q = await copiadaHace(3 * HORA_MS);
    await pasaLaHora();
    q.respuesta = "Revise los detalles en sunat.gob.pe antes de inscribirse en el régimen.";
    q.cambiadaEn = marcaHace(90 * 60_000);
    const firmar: typeof c.firmar = async (proposito, campos) => {
      if (proposito === "comunidad_apartar_de_guia") throw new Error("La base no respondió.");
      return await c.firmar(proposito, campos);
    };
    // Otra pregunta, más nueva, llevaría el corte después de esta si no bajara.
    const sitio = sitioDePrueba([q, delSitio(0)]);
    const r = await copiarLasGuias({
      repartidor: repartidorDePrueba(c.db, { enFila: true }), firmar, pais: PAIS, sitio: SITIO, pedir: sitio.pedir, reloj: Date.now,
      anotar: (e) => { fallos.push(e); },
    });
    assert.deepEqual(r.estado === "terminada" ? [r.fallidas, r.apartadas] : null, [1, 0]);
    assert.equal(fallos.length, 2);
    assert.ok(await corte() < (msDeMarca(q.cambiadaEn) ?? 0), "el corte bajó: la vez siguiente se intenta de nuevo");
    await pasaLaHora();
    const r2 = await copiar(sitio.pedir);
    assert.equal(r2.estado === "terminada" ? r2.apartadas : null, 1);
    assert.equal((await copiada(q.id))?.texto, null, "la vez siguiente sí se aparta");
  });

  it("con dos fallas de marcas distintas en una vuelta, el corte queda antes de la más vieja", async () => {
    await pasaLaHora();
    const vieja = delSitio(40 * 60_000, { ruta: "/blog/otra-guia-que-no-existe/" });
    const nueva = delSitio(20 * 60_000, { ruta: "/blog/una-guia-que-no-existe/" });
    // La más nueva va primero en la lista: Math.max en vez de Math.min dejaría el corte entre las dos.
    const [primera, segunda] = [nueva, vieja].sort((a, b) => (a.id < b.id ? -1 : 1));
    if (primera === undefined || segunda === undefined) throw new Error("faltan preguntas");
    [primera.cambiadaEn, segunda.cambiadaEn] = [nueva.cambiadaEn, vieja.cambiadaEn];
    await copiar(sitioDePrueba([vieja, nueva, delSitio(0)]).pedir);
    const corte = await c.comoQuienMigra(async (t) => (await t.consultar(`select comunidad.ms_de_instante(liviano_hasta_en)::text as c from comunidad.copia_de_las_guias`, []))[0]?.["c"]);
    assert.ok(Number(corte) < Math.min(msDeMarca(vieja.cambiadaEn) ?? 0, msDeMarca(nueva.cambiadaEn) ?? 0));
  });

  it("una pregunta que el sitio publica pero llega sin forma no se quita: si cambió, deja de verse hasta que llegue con forma", async () => {
    await pasaLaHora();
    const q = await copiadaHace(3 * HORA_MS);
    await pasaLaHora();
    const respuesta = q.respuesta;
    q.respuesta = "";
    q.cambiadaEn = marcaHace(90 * 60_000);
    const r = await copiar(sitioDePrueba([q, delSitio(0)]).pedir);
    assert.deepEqual(r.estado === "terminada" ? [r.fallidas, r.apartadas, r.quitadas] : null, [1, 1, 0]);
    assert.equal((await copiada(q.id))?.texto, null);
    // Se arregla de este lado o en el sitio sin mover la marca: tiene que volver a viajar entera.
    assert.ok(await corte() < (msDeMarca(q.cambiadaEn) ?? 0), "el corte bajó hasta antes de su marca");
    await pasaLaHora();
    q.respuesta = respuesta;
    await copiar(sitioDePrueba([q]).pedir);
    assert.equal((await copiada(q.id))?.texto, q.texto, "con forma, entra con la misma marca");
  });

  it("una lista a la que le faltan más copiadas que el tope de una vuelta no quita ninguna, y lo anota", async () => {
    await pasaLaHora();
    const muchas = Array.from({ length: 30 }, () => delSitio(0));
    await copiar(sitioDePrueba(muchas, { porPagina: 1000 }).pedir);
    await pasaLaHora();
    fallos = [];
    // Otra base del sitio, con una sola pregunta: parece una lista entera.
    const r = await copiar(sitioDePrueba([delSitio(0)]).pedir);
    assert.equal(r.estado === "terminada" ? r.quitadas : null, 0);
    assert.equal(fallos.length, 1);
    for (const q of muchas) assert.equal((await copiada(q.id))?.texto, q.texto);
  });
});

describe("lo que llega del sitio", () => {
  it("la firma y la fecha de publicación llegan como las entrega el sitio", async () => {
    await pasaLaHora();
    const q = delSitio(0, { firma: { nombre: "Rosa", rol: "duena", rubro: "bodega", region: "arequipa", tamano: "2-5" } });
    q.publicadaEn = marcaHace(3 * DIA_MS);
    await copiar(sitioDePrueba([q]).pedir);
    const [f] = await c.comoQuienMigra(async (t) => await t.consultar(`
      select a.firma_de_guia_nombre as nombre, a.firma_de_guia_rol_codigo as rol, a.firma_de_guia_rubro_codigo as rubro,
             a.firma_de_guia_region_codigo as region, a.firma_de_guia_tamano_codigo as tamano, comunidad.ms_de_instante(a.publicado_en)::text as publicada
      from comunidad.aporte a where a.id = comunidad.id_de_lo_cargado('guia', $1)`, [q.id]));
    assert.deepEqual({ ...f, publicada: Number(f?.["publicada"]) },
      { nombre: "Rosa", rol: "duena", rubro: "bodega", region: "arequipa", tamano: "2-5", publicada: msDeMarca(q.publicadaEn) });
  });

  it("una pregunta sin id deja toda la lista en duda: corta la copia sin quitar nada", async () => {
    await pasaLaHora();
    const r = await copiar(async () => new Response(JSON.stringify({ preguntas: [{ texto: "sin id", cambiada_en: marcaHace(0), tambien: 0 }], siguiente: null })));
    assert.deepEqual(r, { estado: "cortada", motivo: "sin_forma" });
  });

  it("una lista que no termina se corta al llegar al tope de páginas, sin quitar nada", async () => {
    await pasaLaHora();
    const siempre = randomUUID();
    const r = await copiar(async () => new Response(JSON.stringify({ preguntas: [], siguiente: siempre })));
    assert.deepEqual(r, { estado: "cortada", motivo: "sin_fin" });
  });

  it("una copia que se pasa del tiempo se corta sin terminar", async () => {
    await pasaLaHora();
    let ahora = Date.now();
    const lento = sitioDePrueba([delSitio(0), delSitio(0), delSitio(0)], { porPagina: 1 });
    const r = await copiarLasGuias({
      repartidor: repartidorDePrueba(c.db, { enFila: true }), firmar: c.firmar, pais: PAIS, sitio: SITIO, reloj: () => ahora,
      pedir: async (p) => { ahora += 70_000; return await lento.pedir(p); }, anotar: (e) => { fallos.push(e); },
    });
    assert.deepEqual(r, { estado: "cortada", motivo: "se_paso_el_tiempo" });
  });
});

describe("lo copiado, por cursor", () => {
  it("de a dos por página trae lo mismo que de a mil: cada copia a la vista una vez, y nada de lo quitado", async () => {
    const deAMil = await c.comoLaAplicacion(async (t) => await copiasEnCirculacion(t, PAIS));
    const deADos = await c.comoLaAplicacion(async (t) => await copiasEnCirculacion(t, PAIS, 2));
    assert.ok(deAMil.size > 4, "hay más de dos páginas");
    assert.deepEqual([...deADos].sort(), [...deAMil].sort());
  });
});

describe("las marcas del sitio", () => {
  it("se leen al milisegundo, hacia abajo, con o sin fracción y con su zona", () => {
    assert.equal(msDeMarca("2026-11-29T15:00:00.123999+00:00"), Date.UTC(2026, 10, 29, 15, 0, 0, 123));
    assert.equal(msDeMarca("2026-11-29T10:00:00-05:00"), Date.UTC(2026, 10, 29, 15, 0, 0, 0));
    assert.equal(msDeMarca("2026-11-29T15:00:00.5Z"), Date.UTC(2026, 10, 29, 15, 0, 0, 500));
    assert.equal(msDeMarca("ayer"), null);
    assert.equal(msDeMarca(1_700_000_000_000), null);
  });
});

describe("la ruta que llama el reloj del repartidor", () => {
  const armar = (copia: typeof SITIO | null, pedirAlSitio: (p: Request) => Promise<Response>) => crearLaComunidad({
    repartidor: repartidorDePrueba(c.db, { enFila: true }), firmar: c.firmar, pais: PAIS,
    origen: "https://comunidad.ejemplo.test", sitio: "https://www.ejemplo.test", copia, pedirAlSitio,
    anotarFallo: (e) => { fallos.push(e); },
  });
  const camino = `https://funcion.ejemplo.test${PREFIJO_DE_LA_COMUNIDAD}${CAMINO_DE_LA_COPIA}`;
  const DEL_RELOJ = { [ENCABEZADO_DEL_RELOJ]: RELOJ_DE_LA_COPIA };

  it("por POST corre la copia entera y responde lo que hizo, sin datos de ninguna pregunta y sin guardarse", async () => {
    await pasaLaHora();
    const q = delSitio(0);
    const atender = armar(SITIO, sitioDePrueba([q]).pedir);
    const r = await atender(new Request(camino, { method: "POST", headers: DEL_RELOJ }));
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("cache-control"), "no-store");
    const cuerpo = await r.text();
    assert.equal((JSON.parse(cuerpo) as { estado: string }).estado, "terminada");
    assert.ok(!cuerpo.includes(q.texto) && !cuerpo.includes(q.id));
    assert.equal((await copiada(q.id))?.texto, q.texto);
  });

  it("si no le toca responde enseguida; si el sitio se cae, 503 para que el reloj lo anote", async () => {
    const atender = armar(SITIO, sitioDePrueba([]).pedir);
    const r = await atender(new Request(camino, { method: "POST", headers: DEL_RELOJ }));
    assert.deepEqual([r.status, JSON.parse(await r.text())], [200, { estado: "no_le_toca" }]);
    await pasaLaHora();
    const caido = armar(SITIO, async () => new Response("caído", { status: 503 }));
    assert.equal((await caido(new Request(camino, { method: "POST", headers: DEL_RELOJ }))).status, 503);
  });

  it("con GET no corre nada, y sin la base del sitio en la configuración no existe", async () => {
    await pasaLaHora();
    const pedidos: Request[] = [];
    const atender = armar(SITIO, async (p) => { pedidos.push(p); return new Response("{}"); });
    const r = await atender(new Request(camino, { headers: DEL_RELOJ }));
    assert.deepEqual([r.status, r.headers.get("allow")], [405, "POST"]);
    // Sin el encabezado del reloj, que el Worker descarta de afuera, no existe.
    assert.equal((await atender(new Request(camino, { method: "POST" }))).status, 404);
    const sinCopia = armar(null, async (p) => { pedidos.push(p); return new Response("{}"); });
    assert.equal((await sinCopia(new Request(camino, { method: "POST", headers: DEL_RELOJ }))).status, 404);
    assert.equal(pedidos.length, 0);
  });
});
