// Las páginas de la comunidad de punta a punta, contra la base en memoria: lo
// que responde cada dirección, con el país abierto y cerrado; las direcciones
// sin forma; la tanda, una vez por minuto y aparte del pedido; y que un fallo
// llegue al registro sin los datos.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { leerCursor } from "#modulos/comunidad";
import { uuid7, type Persona } from "../../../../modulos/comunidad/pruebas/apoyo.ts";
import { crearLaComunidad, LIMITES_DE_LAS_PAGINAS, registroSinDatos } from "../rutas.ts";
import { montarLaComunidad, type MontajeDeLaComunidad } from "./montaje.ts";

let m: MontajeDeLaComunidad;
let ahora = Date.UTC(2026, 10, 28, 15, 0, 0);
let rosa: Persona;
let luz: Persona;
let pregunta: string;
let respuesta: string;
const MALO = `<script>alert("hola")</script>`;

const texto = async (r: Response): Promise<string> => await r.text();

before(async () => {
  m = await montarLaComunidad({ reloj: () => ahora });
  for (let i = 0; i < 11; i += 1) await m.comunidad.persona("Vecina");
  rosa = await m.comunidad.persona("Rosa");
  luz = await m.comunidad.persona("Luz", { rubro: "botica", region: "lima", tamano: "1" });
  pregunta = await m.comunidad.publicar(rosa, { segundo: "bodega", texto: `¿Cómo cuadro la caja cuando me pagan con Yape? ${MALO}` });
  respuesta = await m.comunidad.responder(luz, pregunta, "Anoto cada yapeo en el cuaderno y lo cruzo al cerrar.");
});
after(async () => { await m.cerrar(); });

describe("con la comunidad abierta", () => {
  it("el inicio muestra lo publicado, con la firma achicada, escapado y guardable 60 segundos en Cloudflare", async () => {
    const r = await m.pedir("/");
    assert.equal(r.status, 200);
    const html = await texto(r);
    assert.ok(html.includes("¿Cómo cuadro la caja cuando me pagan con Yape?"));
    assert.ok(!html.includes(MALO) && html.includes("&lt;script&gt;"));
    // Rosa y once vecinas son bodegas de Arequipa de 2 a 5: alcanza el mínimo de 10.
    assert.ok(html.includes("Dueña de una bodega en Arequipa, 2 a 5 personas"));
    assert.equal(r.headers.get("cache-control"), `public, max-age=0, s-maxage=${String(LIMITES_DE_LAS_PAGINAS.guardarEnCloudflareS)}`);
    assert.match(r.headers.get("content-security-policy") ?? "", /default-src 'none'/);
    assert.equal(r.headers.get("content-type"), "text/html; charset=utf-8");
  });

  it("las tres vistas y su cursor; una vista o un cursor sin forma no existen", async () => {
    for (const vista of ["sirvio", "nuevo", "sin_responder"]) assert.equal((await m.pedir(`/?vista=${vista}`)).status, 200, vista);
    assert.equal((await m.pedir(`/?vista=nuevo&desde=123.${uuid7()}`)).status, 200);
    assert.equal((await m.pedir("/?vista=todo")).status, 404);
    assert.equal((await m.pedir("/?desde=no-es-un-cursor")).status, 404);
    assert.equal(leerCursor("no-es-un-cursor"), undefined);
  });

  it("los espacios, y un espacio de un tema o de un rubro; uno de región, inventado o sin forma, no existe", async () => {
    assert.equal((await m.pedir("/espacios")).status, 200);
    const caja = await m.pedir("/espacio/caja");
    assert.equal(caja.status, 200);
    assert.ok((await texto(caja)).includes("¿Cómo cuadro la caja"));
    assert.ok((await texto(await m.pedir("/espacio/bodega"))).includes("¿Cómo cuadro la caja"));
    for (const camino of ["/espacio/arequipa", "/espacio/no-existe", "/espacio/Caja", "/espacio/caja/otra", `/espacio/${"a".repeat(50)}`]) {
      assert.equal((await m.pedir(camino)).status, 404, camino);
    }
  });

  it("un hilo, con sus respuestas; uno retirado dice que ya no está (410); uno inventado o sin forma, que no existe", async () => {
    const r = await m.pedir(`/hilo/${pregunta}`);
    assert.equal(r.status, 200);
    const html = await texto(r);
    assert.ok(html.includes("Anoto cada yapeo en el cuaderno"));
    // Luz es la única botica de Lima: su descripción no alcanza y no dice su negocio.
    assert.ok(html.includes("<b>Luz</b>"));
    assert.ok(!html.includes("una botica"));
    assert.ok(html.includes(respuesta) === false);
    const retirada = await m.comunidad.publicar(rosa, { texto: "Esta pregunta la retiro enseguida, no me sirve." });
    await m.comunidad.retirar(rosa, retirada);
    const fuera = await m.pedir(`/hilo/${retirada}`);
    assert.equal(fuera.status, 410);
    assert.ok(!(await texto(fuera)).includes("la retiro enseguida"));
    assert.equal((await m.pedir(`/hilo/${uuid7()}`)).status, 404);
    assert.equal((await m.pedir("/hilo/no-es-un-id")).status, 404);
    assert.equal((await m.pedir(`/hilo/${pregunta.toUpperCase()}`)).status, 404);
  });

  it("lo sin firma: «Alguien de la comunidad», con su caso fijo, y nunca el nombre de quien lo escribió", async () => {
    const publico = await m.comunidad.publicadoSinFirma(rosa, { texto: "Me llegó una multa de SUNAT por no declarar un mes.", caso: { rubro: "bodega", region: "arequipa" } });
    const html = await texto(await m.pedir(`/hilo/${publico}`));
    assert.ok(html.includes("Alguien de la comunidad"));
    assert.ok(html.includes("Un comercio en Arequipa"));
    assert.ok(!html.includes("<b>Rosa</b>"));
  });

  it("buscar: encuentra sin tildes; vacío pide palabras; muy largo pide menos", async () => {
    const hallada = await texto(await m.pedir("/buscar?q=yape%20caja"));
    assert.ok(hallada.includes("¿Cómo cuadro la caja"));
    assert.ok((await texto(await m.pedir("/buscar"))).includes("Escriba una o dos palabras"));
    assert.ok((await texto(await m.pedir(`/buscar?q=${"palabra ".repeat(20)}`))).includes("Escriba menos"));
    assert.ok((await texto(await m.pedir("/buscar?q=zzzz"))).includes("No encontramos nada"));
  });

  it("solo lee: otro método no se atiende, y una dirección que no existe responde que no existe", async () => {
    const r = await m.pedir("/", "POST");
    assert.equal(r.status, 405);
    assert.equal(r.headers.get("allow"), "GET");
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.equal((await m.pedir("/no-existe")).status, 404);
  });
});

describe("la tanda, antes de una página", () => {
  it("sale lo que espera, como mucho una vez por minuto en cada copia, y cada cosa en su transacción", async () => {
    ahora += LIMITES_DE_LAS_PAGINAS.tandaComoMuchoCadaMs;
    // Algo sin firma que ya espera su tanda: la página lo saca antes de mostrarse.
    const primero = await m.comunidad.comoLaAplicacion(async (t) => {
      const id = crypto.randomUUID();
      const huella = new Uint8Array(await crypto.subtle.digest("SHA-256", crypto.getRandomValues(new Uint8Array(32))));
      const campos = [id, rosa.cuenta].map((u) => Buffer.from(u.replaceAll("-", ""), "hex"));
      const f = await m.comunidad.firmar("comunidad_publicar_sin_firma", [campos[0] as Buffer, campos[1] as Buffer, Buffer.from("pregunta"), Buffer.from("sunat"), huella,
        new Uint8Array(0), new Uint8Array(0), new Uint8Array(0), Buffer.from("Una pregunta sin firma que espera su tanda.")]);
      await t.consultar("select comunidad.publicar_sin_firma($1, $2, 'pregunta', 'sunat', $3, null, null, null, $4, $5, $6, $7)",
        [id, rosa.cuenta, huella, "Una pregunta sin firma que espera su tanda.", f.venceS, f.numero, f.firma]);
      return id;
    });
    const llega = async (id: string): Promise<void> => {
      await m.comunidad.comoQuienMigra(async (t) => { await t.consultar(`update comunidad.sin_firma set tanda_en = now() - interval '1 hour' where id = $1`, [id]); });
    };
    const salio = async (id: string): Promise<boolean> =>
      (await m.comunidad.comoQuienMigra(async (t) => await t.consultar("select publicado_en is not null as salio from comunidad.sin_firma where id = $1", [id])))[0]?.["salio"] === true;
    await llega(primero);
    await m.pedir("/");
    assert.equal(await salio(primero), true);
    // Dentro del mismo minuto, la copia no la vuelve a llamar.
    const ordenes = m.repartidor.ordenes.length;
    await m.pedir("/");
    assert.ok(!m.repartidor.ordenes.slice(ordenes).some((o) => o.includes("sacar_la_tanda")));
    ahora += LIMITES_DE_LAS_PAGINAS.tandaComoMuchoCadaMs;
    await m.pedir("/");
    assert.ok(m.repartidor.ordenes.slice(ordenes).some((o) => o.includes("sacar_la_tanda")));
  });
});

describe("con la comunidad cerrada", () => {
  it("ninguna página muestra nada: todas dicen que abre pronto", async () => {
    await m.comunidad.comoQuienMigra(async (t) => {
      await t.consultar(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', clock_timestamp(), false, false)`, []);
    });
    try {
      for (const camino of ["/", "/espacios", "/espacio/caja", `/hilo/${pregunta}`, "/buscar?q=yape", "/no-existe"]) {
        const r = await m.pedir(camino);
        assert.equal(r.status, 404, camino);
        const html = await texto(r);
        assert.ok(html.includes("La comunidad abre pronto"), camino);
        assert.ok(!html.includes("¿Cómo cuadro la caja"), camino);
        assert.match(html, /noindex/, camino);
      }
    } finally {
      await m.comunidad.comoQuienMigra(async (t) => {
        await t.consultar(`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir) values ('PE', clock_timestamp(), true, true)`, []);
      });
    }
  });
});

describe("cuando algo falla adentro", () => {
  it("la persona ve una página de error, y el registro recibe el código y el mensaje, sin los datos de la base", async () => {
    const fallo = Object.assign(new Error("new row violates check constraint"), { code: "23514", detail: "Failing row contains (texto secreto, cuenta)", where: "comunidad.publicar" });
    const fallos: unknown[] = [];
    const rota = crearLaComunidad({
      repartidor: { sesionPropia: true, sacar: async () => await Promise.reject(fallo), devolver: async () => { await Promise.resolve(); } },
      firmar: m.comunidad.firmar,
      pais: "PE",
      reloj: () => ahora,
      anotarFallo: (f) => { fallos.push(f); },
    });
    const r = await rota(new Request("https://funcion.ejemplo.test/comunidad/"));
    assert.equal(r.status, 500);
    assert.ok((await texto(r)).includes("Algo falló de nuestro lado"));
    assert.ok(fallos.length >= 1);
    for (const f of fallos) {
      assert.deepEqual(f, { nombre: "Error", codigo: "23514", mensaje: "new row violates check constraint" });
      assert.ok(!JSON.stringify(f).includes("secreto"));
    }
    assert.deepEqual(registroSinDatos("texto"), { nombre: "string", codigo: null, mensaje: "" });
  });
});
