// Las páginas de la comunidad de punta a punta, contra la base en memoria: lo
// que responde cada dirección, con el país abierto y cerrado; las direcciones
// sin forma o fuera de rango; la tanda, una vez por minuto y aparte del pedido;
// lo que reciben los buscadores; y que un fallo llegue al registro sin los datos.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { leerCursor, TOPE_DEL_INSTANTE_US } from "#modulos/comunidad";
import { uuid7, type Persona } from "../../../../modulos/comunidad/pruebas/apoyo.ts";
import { cuando, type Reloj } from "../frases.ts";
import { DEL_SITIO } from "../paginas.ts";
import { IDIOMA, TEXTOS } from "../textos.ts";
import { crearLaComunidad, ENCABEZADO_DEL_TIPO, LIMITES_DE_LAS_PAGINAS } from "../rutas.ts";
import { montarLaComunidad, ORIGENES_DE_PRUEBA, type MontajeDeLaComunidad } from "./montaje.ts";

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
    // Supabase cambia el text/html a text/plain: el Worker pone el tipo desde este nombre.
    assert.equal(r.headers.get(ENCABEZADO_DEL_TIPO), "html");
  });

  it("las tres vistas y su cursor; una vista o un cursor sin forma no existen", async () => {
    for (const vista of ["sirvio", "nuevo", "sin_responder"]) assert.equal((await m.pedir(`/?vista=${vista}`)).status, 200, vista);
    assert.equal((await m.pedir(`/?vista=nuevo&desde=123.${uuid7()}`)).status, 200);
    assert.equal((await m.pedir("/?vista=todo")).status, 404);
    assert.equal((await m.pedir("/?desde=no-es-un-cursor")).status, 404);
    assert.equal(leerCursor("no-es-un-cursor"), undefined);
  });

  it("un cursor con forma pero fuera de su vista no existe, en los dos bordes, sin un error de la base", async () => {
    const id = uuid7();
    const fallosAntes = m.fallos.length;
    // «Lo nuevo» y «Sin responder» siguen por un instante: de 0 al 1 de enero del año 10000.
    for (const vista of ["nuevo", "sin_responder"]) {
      for (const base of ["/", "/espacio/caja"]) {
        assert.equal((await m.pedir(`${base}?vista=${vista}&desde=0.${id}`)).status, 200, `${base} ${vista} 0`);
        assert.equal((await m.pedir(`${base}?vista=${vista}&desde=${TOPE_DEL_INSTANTE_US}.${id}`)).status, 200, `${base} ${vista} tope`);
        for (const malo of ["-1", "-300000000000000000", "-9223372036854775807", "253402300800000001", "9223372036854775807"]) {
          const r = await m.pedir(`${base}?vista=${vista}&desde=${malo}.${id}`);
          assert.equal(r.status, 404, `${base} ${vista} ${malo}`);
        }
      }
    }
    // «Lo que más sirvió» sigue por un puntaje: cualquier entero de 64 bits.
    for (const borde of ["-9223372036854775807", "9223372036854775807"]) assert.equal((await m.pedir(`/?desde=${borde}.${id}`)).status, 200, borde);
    assert.equal(m.fallos.length, fallosAntes);
  });

  it("los espacios: el índice, y la página de todo espacio del país, de cualquier tipo; uno inventado o sin forma no existe", async () => {
    const indice = await texto(await m.pedir("/espacios"));
    assert.ok(indice.includes('href="/espacio/caja"') && indice.includes('href="/espacio/bodega"'));
    const caja = await m.pedir("/espacio/caja");
    assert.equal(caja.status, 200);
    assert.ok((await texto(caja)).includes("¿Cómo cuadro la caja"));
    assert.ok((await texto(await m.pedir("/espacio/bodega"))).includes("¿Cómo cuadro la caja"));
    // Una región y «Oportunidades» no están en el índice, pero lo que se publique ahí tiene adónde llevar.
    assert.ok((await texto(await m.pedir("/espacio/arequipa"))).includes("<h1>Arequipa</h1>"));
    assert.ok((await texto(await m.pedir("/espacio/oportunidades"))).includes("<h1>Oportunidades</h1>"));
    for (const camino of ["/espacio/no-existe", "/espacio/Caja", "/espacio/caja/otra", `/espacio/${"a".repeat(50)}`]) {
      assert.equal((await m.pedir(camino)).status, 404, camino);
    }
  });

  it("lo publicado en un espacio de región sale con su nombre y su miga, y la miga lleva a una página que existe", async () => {
    const enLaRegion = await m.comunidad.publicar(rosa, { espacio: "arequipa", texto: "¿Alguien conoce un proveedor de abarrotes en Arequipa?" });
    const html = await texto(await m.pedir(`/hilo/${enLaRegion}`));
    assert.match(html, /<a class="miga-enlace" href="\/espacio\/arequipa"><svg\b[^]*?<\/svg><span>Arequipa<\/span><\/a>/);
    assert.ok((await texto(await m.pedir("/?vista=nuevo"))).includes("Arequipa"));
    await m.comunidad.retirar(rosa, enLaRegion);
  });

  it("quien publica también en el espacio de su rubro no dice de su negocio más de lo que ese espacio permite (sección 2)", async () => {
    // Luz es la única botica de Lima. Sola, se presenta como «un comercio»; en el espacio «Botica», eso diría «una botica en Lima».
    // Se decide por persona: su nombre une sus publicaciones y sus respuestas (segunda revisión de la #130, N1).
    const otra = await m.comunidad.publicar(luz, { espacio: "sunat", texto: "¿Cada cuánto declaro a SUNAT si vendo poco en mi negocio?" });
    const suya = await m.comunidad.publicar(luz, { segundo: "botica", texto: "¿Qué medicamentos puedo vender sin receta en mi botica?" });
    await m.comunidad.responder(luz, suya, "Me respondo: lo pregunté también en la guía.");
    const html = await texto(await m.pedir(`/hilo/${suya}`));
    assert.ok(html.includes('href="/espacio/botica"'));
    assert.ok(html.includes("<b>Luz</b>"));
    assert.ok(!html.includes("un comercio") && !html.includes("una botica"), "ni en su publicación ni en su respuesta");
    assert.ok(html.includes("de un negocio"));
    // En el hilo de Rosa, y en su otra publicación, tampoco: Luz no dice su negocio en ninguna parte.
    const enElDeRosa = await texto(await m.pedir(`/hilo/${pregunta}`));
    assert.ok(enElDeRosa.includes("<b>Luz</b>") && !enElDeRosa.includes("un comercio"));
    assert.ok(!(await texto(await m.pedir(`/hilo/${otra}`))).includes("un comercio"));
    for (const camino of ["/", "/espacio/botica", "/?vista=nuevo", "/buscar?q=medicamentos%20receta", "/buscar?q=sunat"]) {
      const lista = await texto(await m.pedir(camino));
      assert.ok(!lista.includes("un comercio"), camino);
    }
    // Cuando retira lo de «Botica», su descripción vuelve donde alcanza.
    await m.comunidad.retirar(luz, suya);
    assert.ok((await texto(await m.pedir(`/hilo/${otra}`))).includes("un comercio"));
    await m.comunidad.retirar(luz, otra);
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

  it("si quien publicó la retira, lo que ella misma respondió tampoco se ve; sin nada de los demás, ya no está (410)", async () => {
    const suya = await m.comunidad.publicar(rosa, { texto: "¿Puedo tener a mi sobrino trabajando sin planilla unos meses?" });
    await m.comunidad.responder(rosa, suya, "Les cuento: tengo a mi sobrino y a dos chicas más sin planilla desde enero.");
    await m.comunidad.responder(luz, suya, "Mejor regularícelo: la multa sale más cara que la planilla.");
    await m.comunidad.retirar(rosa, suya);
    const html = await texto(await m.pedir(`/hilo/${suya}`));
    assert.ok(html.includes("Mejor regularícelo"));
    assert.ok(!html.includes("mi sobrino") && !html.includes("dos chicas más"));
    assert.match(html, /<h1>/);
    // Si solo había respondido ella, no queda nada de los demás.
    const sola = await m.comunidad.publicar(rosa, { texto: "¿Cómo le pido a mi proveedor que me dé factura?" });
    await m.comunidad.responder(rosa, sola, "Ya me dio, gracias igual.");
    await m.comunidad.retirar(rosa, sola);
    assert.equal((await m.pedir(`/hilo/${sola}`)).status, 410);
  });

  it("si quien publicó la retira, las respuestas de los demás siguen a la vista, sin que Google guarde la página (sección 5)", async () => {
    const suya = await m.comunidad.publicar(rosa, { texto: "¿Conviene cerrar la caja dos veces al día cuando hay mucha venta?" });
    await m.comunidad.responder(luz, suya, "Yo la cierro al mediodía y en la noche, y así encuentro antes los descuadres.");
    await m.comunidad.retirar(rosa, suya);
    const r = await m.pedir(`/hilo/${suya}`);
    assert.equal(r.status, 200);
    const html = await texto(r);
    assert.ok(html.includes("Quien la escribió retiró esta publicación."));
    assert.ok(html.includes("Yo la cierro al mediodía"));
    assert.ok(!html.includes("cerrar la caja dos veces"));
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.ok(!html.includes('rel="canonical"'));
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

  it("buscar con caracteres de control (un nulo, un salto) busca las palabras, sin un error de la base", async () => {
    const fallosAntes = m.fallos.length;
    for (const q of ["caja%00yape", "caja%01%7Fyape", "caja%0Ayape", "%00"]) {
      const r = await m.pedir(`/buscar?q=${q}`);
      assert.equal(r.status, 200, q);
      if (q !== "%00") assert.ok((await texto(r)).includes("¿Cómo cuadro la caja"), q);
    }
    assert.equal(m.fallos.length, fallosAntes);
  });

  it("solo lee: HEAD responde como GET sin el cuerpo; otro método no se atiende", async () => {
    const cabeza = await m.pedir("/", "HEAD");
    assert.equal(cabeza.status, 200);
    assert.equal(await cabeza.text(), "");
    assert.equal(cabeza.headers.get("cache-control"), `public, max-age=0, s-maxage=${String(LIMITES_DE_LAS_PAGINAS.guardarEnCloudflareS)}`);
    assert.equal((await m.pedir(`/hilo/${uuid7()}`, "HEAD")).status, 404);
    const r = await m.pedir("/", "POST");
    assert.equal(r.status, 405);
    assert.equal(r.headers.get("allow"), "GET, HEAD");
    assert.equal(r.headers.get("cache-control"), "no-store");
  });

  it("un camino que no es de ninguna página responde que no existe sin tocar la base", async () => {
    const ordenes = m.repartidor.ordenes.length;
    for (const camino of ["/no-existe", "/favicon.ico", "/wp-login.php", "/espacio/", "/hilo/"]) assert.equal((await m.pedir(camino)).status, 404, camino);
    assert.equal(m.repartidor.ordenes.length, ordenes);
  });

  it("cada página que Google guarda dice su dirección única, sin lo que sobra en la consulta", async () => {
    const { origen } = ORIGENES_DE_PRUEBA;
    const canonico = async (camino: string): Promise<string | undefined> => /<link rel="canonical" href="([^"]*)">/.exec(await texto(await m.pedir(camino)))?.[1];
    assert.equal(await canonico("/"), `${origen}/`);
    assert.equal(await canonico("/?vista=sirvio&utm_source=whatsapp"), `${origen}/`);
    assert.equal(await canonico("/?vista=nuevo"), `${origen}/?vista=nuevo`);
    assert.equal(await canonico("/espacios"), `${origen}/espacios`);
    assert.equal(await canonico("/espacio/caja?vista=sin_responder&fbclid=1"), `${origen}/espacio/caja?vista=sin_responder`);
    assert.equal(await canonico(`/hilo/${pregunta}?ref=1`), `${origen}/hilo/${pregunta}`);
    assert.equal(await canonico("/buscar?q=yape"), undefined);
    // Una lista con cursor no se guarda: su dirección cambia con cada publicación.
    const conCursor = await texto(await m.pedir(`/?vista=nuevo&desde=0.${uuid7()}`));
    assert.ok(!conCursor.includes('rel="canonical"') && conCursor.includes('<meta name="robots" content="noindex">'));
  });

  it("toda página lleva el pie del sitio: el correo del equipo, el libro de reclamaciones y la privacidad", async () => {
    const { sitio } = ORIGENES_DE_PRUEBA;
    for (const camino of ["/", "/espacios", "/espacio/caja", `/hilo/${pregunta}`, "/buscar?q=yape", "/no-existe", `/hilo/${uuid7()}`]) {
      const html = await texto(await m.pedir(camino));
      assert.ok(html.includes(`href="${sitio}${TEXTOS["comunidad.pie.libro.camino"]}"`), camino);
      assert.ok(html.includes(`href="${sitio}${TEXTOS["comunidad.pie.privacidad.camino"]}"`), camino);
      assert.ok(html.includes('href="mailto:equipo@coddvisor.com"'), camino);
      assert.ok(html.includes(`href="${sitio}${DEL_SITIO.guias}"`), camino);
    }
  });

  it("los buscadores: la lista de páginas lleva lo publicado en circulación y el índice, y la búsqueda no se recorre", async () => {
    const { origen } = ORIGENES_DE_PRUEBA;
    const r = await m.pedir("/sitemap.xml");
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type"), "application/xml; charset=utf-8");
    assert.equal(r.headers.get(ENCABEZADO_DEL_TIPO), "xml");
    const mapa = await texto(r);
    assert.ok(mapa.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(mapa.includes(`<loc>${origen}/hilo/${pregunta}</loc>`));
    assert.ok(mapa.includes(`<loc>${origen}/espacio/caja</loc>`) && mapa.includes(`<loc>${origen}/espacios</loc>`));
    assert.ok(!mapa.includes("/espacio/arequipa"));
    // Un espacio del índice sin nada publicado no es una página para buscar.
    assert.ok(!mapa.includes("/espacio/belleza"));
    assert.ok(!mapa.includes("buscar"));
    const retirada = await m.comunidad.publicar(rosa, { texto: "Una pregunta que se retira antes de que la vean los buscadores." });
    await m.comunidad.retirar(rosa, retirada);
    assert.ok(!(await texto(await m.pedir("/sitemap.xml"))).includes(retirada));
    const robots = await m.pedir("/robots.txt");
    assert.equal(robots.headers.get("content-type"), "text/plain; charset=utf-8");
    assert.equal(await texto(robots), `User-agent: *\nDisallow: /buscar\n\nSitemap: ${origen}/sitemap.xml\n`);
  });
});

describe("las fechas, con el día del país (EX-19)", () => {
  it("junto a lo publicado, hoy y ayer se cuentan en la zona horaria del país (nucleo.pais), ni en UTC ni en la de esta computadora", async () => {
    // Una zona que no es UTC ni, casi seguro, la de esta computadora: así se ve de dónde sale el día.
    const ZONA = "Asia/Tokyo";
    const propia = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const [f] = await m.comunidad.comoQuienMigra(async (t) => {
      await t.consultar("update nucleo.pais set zona_horaria = $1 where codigo = 'PE'", [ZONA]);
      return await t.consultar("select (extract(epoch from publicado_en) * 1000)::int8::text as ms from comunidad.hilo where raiz_id = $1", [pregunta]);
    });
    try {
      const publicadoMs = Number(f?.["ms"]);
      const en = (zona: string, ms: number): string => cuando(TEXTOS, { idioma: IDIOMA, zona, ahoraMs: ms } satisfies Reloj, publicadoMs);
      // El primer momento, de media en media hora, en que el día del país dice otra cosa que el de UTC y el de esta computadora.
      let momento = publicadoMs;
      while (momento < publicadoMs + 2 * 24 * 3_600_000 && (en(ZONA, momento) === en("UTC", momento) || en(ZONA, momento) === en(propia, momento))) momento += 30 * 60_000;
      const esperado = en(ZONA, momento);
      assert.ok(esperado !== en("UTC", momento) && esperado !== en(propia, momento), `${esperado} a las ${new Date(momento).toISOString()}`);
      const otra = crearLaComunidad({ repartidor: m.repartidor, firmar: m.comunidad.firmar, pais: "PE", ...ORIGENES_DE_PRUEBA, reloj: () => momento });
      const html = await texto(await otra(new Request(`https://funcion.ejemplo.test/comunidad/hilo/${pregunta}`)));
      assert.ok(html.includes(`<span class="cuando">${esperado}</span>`), esperado);
    } finally {
      await m.comunidad.comoQuienMigra(async (t) => { await t.consultar("update nucleo.pais set zona_horaria = 'America/Lima' where codigo = 'PE'", []); });
    }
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
    await m.comunidad.anexarApertura({ leer: false, escribir: false });
    try {
      for (const camino of ["/", "/espacios", "/espacio/caja", `/hilo/${pregunta}`, "/buscar?q=yape"]) {
        const r = await m.pedir(camino);
        assert.equal(r.status, 404, camino);
        const html = await texto(r);
        assert.ok(html.includes("La comunidad abre pronto"), camino);
        assert.ok(!html.includes("¿Cómo cuadro la caja"), camino);
        assert.match(html, /noindex/, camino);
      }
      // Lo que no es de ninguna página no existe, abierta o cerrada; y la lista para los buscadores va vacía.
      assert.equal((await m.pedir("/no-existe")).status, 404);
      const mapa = await texto(await m.pedir("/sitemap.xml"));
      assert.ok(!mapa.includes("<url>"));
    } finally {
      await m.comunidad.anexarApertura({ leer: true, escribir: true });
    }
  });
});

describe("cuando algo falla adentro", () => {
  // Que el registro no lleve los datos de la base lo prueban aplicaciones/servicio/pruebas/registro.test.ts
  // y la función (supabase/functions/servicio/pruebas/index.test.ts): el que escribe el registro resume.
  it("la persona ve una página de error, y el fallo llega entero a quien escribe el registro", async () => {
    const fallo = Object.assign(new Error("new row violates check constraint"), { code: "23514", detail: "Failing row contains (texto secreto, cuenta)", where: "comunidad.publicar" });
    const fallos: unknown[] = [];
    const rota = crearLaComunidad({
      repartidor: { sesionPropia: true, sacar: async () => await Promise.reject(fallo), devolver: async () => { await Promise.resolve(); } },
      firmar: m.comunidad.firmar,
      pais: "PE",
      ...ORIGENES_DE_PRUEBA,
      reloj: () => ahora,
      anotarFallo: (f) => { fallos.push(f); },
    });
    const r = await rota(new Request("https://funcion.ejemplo.test/comunidad/"));
    assert.equal(r.status, 500);
    assert.ok((await texto(r)).includes("Algo falló de nuestro lado"));
    assert.ok(fallos.length >= 1);
    for (const f of fallos) assert.equal(f, fallo);
  });
});
