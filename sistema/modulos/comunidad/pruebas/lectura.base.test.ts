// Lo que lee la comunidad para sus páginas, contra la base en memoria y con el
// rol de la aplicación, como lo hará el servicio: las tres vistas con su
// cursor, en todo el país y en un espacio; un hilo armado; la búsqueda; los
// espacios; la apertura; cómo se presenta cada perfil y el caso de lo sin
// firma. Y que ninguna consulta del módulo lea el negocio de un perfil sin
// pasar por el mínimo de perfiles.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, describe, it } from "node:test";
import {
  armarHilo, buscar, casos, escribirCursor, espaciosDeCadaPerfil, leerCursor, leerCursorDeLaVista, leerHilo, leerVista, LIMITES_DE_LA_COMUNIDAD, listarEspacios,
  listarHilos, listarParaElMapa, negocioJuntoASusEspacios, perfilDeLaCuenta, permiteLeer, presentaciones, sacarUnaDeLaTanda, TOPE_DEL_INSTANTE_US,
  type HiloEnLista,
} from "#modulos/comunidad";
import { crearComunidad, PAIS, uuid7, type Comunidad, type Persona } from "./apoyo.ts";

let c: Comunidad;
const vecinas: Persona[] = [];
const ids = (hilos: readonly HiloEnLista[]): string[] => hilos.map((h) => h.raiz);

before(async () => {
  c = await crearComunidad();
  // Doce bodegas de Arequipa de 2 a 5: su descripción alcanza el mínimo de 10.
  for (let i = 0; i < 12; i += 1) vecinas.push(await c.persona("Vecina"));
});
after(async () => { await c.cerrar(); });

describe("las vistas y el cursor, puros", () => {
  it("la vista que pide la dirección, la de omisión, y ninguna inventada", () => {
    assert.equal(leerVista(null), "sirvio");
    assert.equal(leerVista(""), "sirvio");
    assert.equal(leerVista("nuevo"), "nuevo");
    assert.equal(leerVista("sin_responder"), "sin_responder");
    assert.equal(leerVista("todo"), null);
  });

  it("un cursor se lee sin creerle: con forma, dentro de un bigint y sin ceros adelante", () => {
    const raiz = uuid7();
    assert.equal(leerCursor(null), null);
    assert.deepEqual(leerCursor(`123.${raiz}`), { clave: "123", raiz });
    assert.deepEqual(leerCursor(`-45.${raiz}`), { clave: "-45", raiz });
    assert.deepEqual(leerCursor(escribirCursor({ clave: "9223372036854775807", raiz })), { clave: "9223372036854775807", raiz });
    for (const malo of [`9223372036854775808.${raiz}`, `0123.${raiz}`, `-0.${raiz}`, `12.${raiz.toUpperCase()}`, "12", `12.${raiz}.1`, `1e5.${raiz}`, `12 .${raiz}`]) {
      assert.equal(leerCursor(malo), undefined, malo);
    }
  });

  it("el cursor de «Lo nuevo» y «Sin responder» es un instante: ni negativo ni después del año 10000; el de «Lo que más sirvió», cualquier puntaje", () => {
    const raiz = uuid7();
    for (const vista of ["nuevo", "sin_responder"] as const) {
      assert.deepEqual(leerCursorDeLaVista(`0.${raiz}`, vista), { clave: "0", raiz });
      assert.deepEqual(leerCursorDeLaVista(`${TOPE_DEL_INSTANTE_US}.${raiz}`, vista), { clave: TOPE_DEL_INSTANTE_US, raiz });
      for (const malo of ["-1", "-9223372036854775807", "253402300800000001", "999999999999999999", "9223372036854775807"]) {
        assert.equal(leerCursorDeLaVista(`${malo}.${raiz}`, vista), undefined, `${vista} ${malo}`);
      }
      assert.equal(leerCursorDeLaVista(null, vista), null);
      assert.equal(leerCursorDeLaVista("sin-forma", vista), undefined);
    }
    for (const borde of ["-9223372036854775807", "9223372036854775807"]) assert.deepEqual(leerCursorDeLaVista(`${borde}.${raiz}`, "sirvio"), { clave: borde, raiz });
  });

  it("lo del negocio de quien publica sale junto a sus espacios solo si ya dice lo mismo que ellos", () => {
    const comercioEnLima = { rubro: null, rubroAmplio: "comercio", region: "lima", tamano: null };
    const bodegaEnArequipa = { rubro: "bodega", rubroAmplio: null, region: "arequipa", tamano: "2-5" };
    const nada = { rubro: null, rubroAmplio: null, region: null, tamano: null };
    const tema = { rubro: null, region: null };
    assert.deepEqual(negocioJuntoASusEspacios(comercioEnLima, []), comercioEnLima);
    assert.deepEqual(negocioJuntoASusEspacios(comercioEnLima, [tema]), comercioEnLima);
    // «Botica» diría el rubro que la descripción calló; «Arequipa», una región que no dice.
    assert.deepEqual(negocioJuntoASusEspacios(comercioEnLima, [tema, { rubro: "botica", region: null }]), nada);
    assert.deepEqual(negocioJuntoASusEspacios(comercioEnLima, [{ rubro: null, region: "arequipa" }]), nada);
    assert.deepEqual(negocioJuntoASusEspacios(comercioEnLima, [{ rubro: null, region: "lima" }]), comercioEnLima);
    assert.deepEqual(negocioJuntoASusEspacios(bodegaEnArequipa, [tema, { rubro: "bodega", region: null }]), bodegaEnArequipa);
    // Un espacio que no está en el catálogo podría decir cualquier cosa: se calla.
    assert.deepEqual(negocioJuntoASusEspacios(bodegaEnArequipa, [undefined]), nada);
  });

  it("el hilo: la elegida arriba, después lo que sirvió a más personas, y lo retirado sin respuestas no aparece", () => {
    const r = (id: string, nivel: 1 | 2, padre: string, personas: number, publicadoMs: number, enCirculacion = true) => ({ id, nivel, padre, personas, publicadoMs, enCirculacion });
    const ramas = armarHilo([
      r("a", 1, "p", 1, 10), r("b", 1, "p", 5, 20), r("c", 1, "p", 5, 15), r("d", 1, "p", 9, 30, false), r("e", 1, "p", 0, 40, false),
      r("d1", 2, "d", 0, 50), r("b2", 2, "b", 0, 70), r("b1", 2, "b", 3, 60), r("b3", 2, "b", 0, 80, false),
    ], "a");
    assert.deepEqual(ramas.map((x) => x.respuesta.id), ["a", "d", "c", "b"]);
    assert.deepEqual(ramas.map((x) => x.esLaElegida), [true, false, false, false]);
    assert.deepEqual(ramas.find((x) => x.respuesta.id === "b")?.respuestas.map((x) => x.id), ["b1", "b2"]);
  });
});

describe("las tres vistas, con el rol de la aplicación", () => {
  it("«Lo nuevo» del país, de la más nueva a la más vieja, por páginas que siguen donde quedaron", async () => {
    const rosa = await c.persona("Rosa");
    const publicadas: string[] = [];
    for (let i = 0; i < LIMITES_DE_LA_COMUNIDAD.hilosPorPagina + 3; i += 1) {
      const id = await c.publicar(rosa, { texto: `Pregunta número ${String(i)} sobre la caja del negocio.` });
      await c.envejecer(id, 1000 - i);
      publicadas.push(id);
    }
    const primera = await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio: null }, "nuevo", null));
    assert.equal(primera.hilos.length, LIMITES_DE_LA_COMUNIDAD.hilosPorPagina);
    assert.notEqual(primera.siguiente, null);
    const segunda = await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio: null }, "nuevo", primera.siguiente));
    const todas = [...ids(primera.hilos), ...ids(segunda.hilos)];
    // Las de esta prueba, en orden, sin repetirse y sin saltarse ninguna.
    const nuestras = todas.filter((id) => publicadas.includes(id));
    assert.deepEqual(nuestras, [...publicadas].reverse().slice(0, nuestras.length));
    assert.equal(new Set(todas).size, todas.length);
  });

  it("«Lo que más sirvió» pone arriba lo que sirvió a más personas", async () => {
    const [rosa, luz] = [await c.persona("Rosa"), await c.persona("Luz")];
    const poco = await c.publicar(rosa, { espacio: "planilla", texto: "¿Cuánto le pago a mi ayudante por la gratificación?" });
    const mucho = await c.publicar(luz, { espacio: "planilla", texto: "¿Cómo calculo la CTS de mi ayudante de la bodega?" });
    for (const v of vecinas.slice(0, 4)) await c.marcar(v, mucho);
    await c.marcar(vecinas[5] as Persona, poco);
    const pagina = await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio: "planilla" }, "sirvio", null));
    assert.deepEqual(ids(pagina.hilos).filter((id) => id === poco || id === mucho), [mucho, poco]);
    assert.equal(pagina.hilos.find((h) => h.raiz === mucho)?.personas, 4);
  });

  it("«Sin responder» trae solo preguntas sin respuestas de otros, y lo que responde quien preguntó no cuenta", async () => {
    const [rosa, luz] = [await c.persona("Rosa"), await c.persona("Luz")];
    const sola = await c.publicar(rosa, { espacio: "inventario", texto: "¿Cada cuánto cuento el inventario de la bodega?" });
    await c.responder(rosa, sola, "Lo pregunto porque me faltan cosas cada semana.");
    const respondida = await c.publicar(rosa, { espacio: "inventario", texto: "¿Cómo guardo el arroz para que no se dañe?" });
    await c.responder(luz, respondida, "En baldes con tapa, lejos del piso y de la humedad.");
    const corto = await c.publicar(rosa, { espacio: "inventario", tipo: "corto", texto: "Hoy llegó la mercadería completa." });
    const pagina = await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio: "inventario" }, "sin_responder", null));
    assert.ok(ids(pagina.hilos).includes(sola));
    assert.ok(!ids(pagina.hilos).includes(respondida));
    assert.ok(!ids(pagina.hilos).includes(corto));
  });

  it("en el espacio de un rubro sale lo que se puso también ahí; lo retirado no sale en ninguna", async () => {
    const rosa = await c.persona("Rosa");
    const doble = await c.publicar(rosa, { espacio: "caja", segundo: "bodega", texto: "¿Cómo cuadro la caja de la bodega al cerrar?" });
    const retirada = await c.publicar(rosa, { espacio: "caja", segundo: "bodega", texto: "Esta pregunta la voy a retirar enseguida." });
    await c.retirar(rosa, retirada);
    for (const espacio of ["bodega", "caja"]) {
      const pagina = await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio }, "nuevo", null));
      assert.ok(ids(pagina.hilos).includes(doble), espacio);
      assert.ok(!ids(pagina.hilos).includes(retirada), espacio);
    }
    const hilo = (await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio: "bodega" }, "nuevo", null))).hilos.find((h) => h.raiz === doble);
    assert.deepEqual([hilo?.espacio, hilo?.segundoEspacio], [{ codigo: "caja", tipo: "tema" }, { codigo: "bodega", tipo: "rubro" }]);
  });

  it("un cursor de otra vista o inventado no rompe nada: sigue desde ese punto", async () => {
    const cursor = leerCursor(`5.${uuid7()}`);
    assert.ok(cursor);
    const pagina = await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio: null }, "sirvio", cursor));
    assert.ok(pagina.hilos.every((h) => h.personas >= 0));
  });
});

describe("la respuesta que muestra cada tarjeta", () => {
  it("es la que se ve primero al abrir el hilo: la elegida, si no la que sirvió a más; sin texto retirado; con su comienzo y su procedencia", async () => {
    const [rosa, luz, ana] = [await c.persona("Rosa"), await c.persona("Luz"), await c.persona("Ana")];
    // Con espacios de más al comienzo y entre frases: la tarjeta los junta en uno.
    const larga = "Sí, siempre que se lo pague completo y le dé su boleta. ".repeat(10);
    const pregunta = await c.publicar(rosa, { espacio: "finanzas", texto: "¿Puedo pagar a mi proveedor con Yape?" });
    await c.responder(luz, pregunta, "Yo le pago así desde hace un año.");
    const elegida = await c.responder(ana, pregunta, `   ${larga.replace(/\. /g, ".\n\n  ")}`);
    const sinRespuestas = await c.publicar(rosa, { espacio: "finanzas", texto: "¿Cuánto debo guardar para el alquiler?" });
    const leer = async (): Promise<readonly HiloEnLista[]> =>
      (await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio: "finanzas" }, "nuevo", null))).hilos;

    // Sin elegida ni marcas, la más vieja: la que el hilo muestra primero.
    let hilos = await leer();
    assert.equal(hilos.find((h) => h.raiz === pregunta)?.primeraRespuesta?.texto, "Yo le pago así desde hace un año.");
    assert.equal(hilos.find((h) => h.raiz === sinRespuestas)?.primeraRespuesta, null);

    // Elegida, va primero aunque llegó después; trae solo su comienzo: hasta el tope y una letra más, para cortar en una palabra.
    await c.elegir(rosa, pregunta, elegida);
    hilos = await leer();
    const vista = hilos.find((h) => h.raiz === pregunta)?.primeraRespuesta;
    assert.equal(vista?.texto, larga.trim().slice(0, LIMITES_DE_LA_COMUNIDAD.largoDeLaPrimeraRespuesta + 1));
    assert.equal(vista?.autoria, "perfil");
    assert.deepEqual(vista?.procedencia, { origen: "comunidad", guia: null, verificadaEl: null, fuentes: [] });

    // Retirada, ya no tiene texto: la tarjeta muestra la siguiente.
    await c.retirar(ana, elegida);
    hilos = await leer();
    assert.equal(hilos.find((h) => h.raiz === pregunta)?.primeraRespuesta?.texto, "Yo le pago así desde hace un año.");
  });

  it("lo que agrega quien preguntó no cuenta: la tarjeta no dice «Sin respuestas» con una debajo", async () => {
    const rosa = await c.persona("Rosa");
    const pregunta = await c.publicar(rosa, { espacio: "sunat", texto: "¿Puedo emitir boletas desde el celular?" });
    await c.responder(rosa, pregunta, "Me olvidé decir: es una bodega chica.");
    const leer = async (): Promise<HiloEnLista | undefined> =>
      (await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio: "sunat" }, "nuevo", null))).hilos.find((h) => h.raiz === pregunta);
    assert.equal((await leer())?.respuestas, 0);
    assert.equal((await leer())?.primeraRespuesta, null);
    await c.responder(await c.persona("Luz"), pregunta, "Sí, con la app de SUNAT.");
    assert.equal((await leer())?.primeraRespuesta?.texto, "Sí, con la app de SUNAT.");
  });

  it("en cada hilo de una página, es la primera respuesta de otros que muestra su hilo, también en las de ejemplo", async () => {
    for (const vista of ["sirvio", "nuevo"] as const) {
      const { hilos } = await c.comoLaAplicacion(async (t) => await listarHilos(t, { pais: PAIS, espacio: null }, vista, null));
      for (const h of hilos) {
        const leido = await c.comoLaAplicacion(async (t) => await leerHilo(t, PAIS, h.raiz));
        assert.ok(leido !== null);
        // La primera rama en circulación que cuenta como respuesta: no la de quien preguntó.
        const propia = (r: (typeof leido.respuestas)[number]): boolean => r.autor.autoria === "quien_pregunto"
          || (r.autor.autoria === "perfil" && r.autor.perfil === leido.publicacion.autor.perfil && leido.publicacion.autor.autoria === "perfil");
        const primera = armarHilo(leido.respuestas, leido.publicacion.elegida).map((x) => x.respuesta).find((r) => r.enCirculacion && !propia(r));
        const esperado = primera?.texto?.replace(/\s+/g, " ").trim().slice(0, LIMITES_DE_LA_COMUNIDAD.largoDeLaPrimeraRespuesta + 1) ?? null;
        assert.equal(h.primeraRespuesta?.texto ?? null, esperado, h.raiz);
        assert.equal(h.primeraRespuesta?.procedencia.fuentes.length ?? 0, primera?.procedencia.fuentes.length ?? 0, h.raiz);
      }
    }
  });

  it("la búsqueda también la trae", async () => {
    const rosa = await c.persona("Rosa");
    const pregunta = await c.publicar(rosa, { espacio: "caja", texto: "¿Cómo registro un adelanto de un cliente zorzalino?" });
    await c.responder(await c.persona("Luz"), pregunta, "Como un cobro a cuenta, con su recibo.");
    const { hilos } = await c.comoLaAplicacion(async (t) => await buscar(t, PAIS, "zorzalino"));
    assert.equal(hilos.find((h) => h.raiz === pregunta)?.primeraRespuesta?.texto, "Como un cobro a cuenta, con su recibo.");
  });
});

describe("un hilo", () => {
  it("trae la publicación con sus respuestas, la elegida y a cuántas personas les sirvió cada una", async () => {
    const [rosa, luz, ana, eva] = [await c.persona("Rosa"), await c.persona("Luz"), await c.persona("Ana"), await c.persona("Eva")];
    const raiz = await c.publicar(rosa, { texto: "¿Le entrego el producto si el cliente me muestra el yapeo en su celular?" });
    const r1 = await c.responder(luz, raiz, "No, hasta verlo en los movimientos de la app de su negocio.");
    const r2 = await c.responder(ana, r1, "Yo hago lo mismo. Y no me fío del mensaje de texto.");
    const r3 = await c.responder(eva, raiz, "Espere a que le llegue el aviso de la app, aunque haya cola.");
    await c.elegir(rosa, raiz, r3);
    await c.marcar(ana, r1);
    const hilo = await c.comoLaAplicacion(async (t) => await leerHilo(t, PAIS, raiz));
    assert.ok(hilo);
    assert.deepEqual([hilo.publicacion.enCirculacion, hilo.publicacion.respuestas, hilo.publicacion.elegida], [true, 2, r3]);
    assert.equal(hilo.publicacion.autor.autoria, "perfil");
    assert.equal(hilo.publicacion.autor.perfil, rosa.perfil);
    const ramas = armarHilo(hilo.respuestas, hilo.publicacion.elegida);
    assert.deepEqual(ramas.map((x) => x.respuesta.id), [r3, r1]);
    assert.deepEqual(ramas[1]?.respuestas.map((x) => x.id), [r2]);
    assert.equal(ramas[1]?.respuesta.personas, 1);
  });

  it("lo retirado vuelve sin su texto; un hilo retirado, con las respuestas de los demás; uno de otro país o que no existe, nada", async () => {
    const [rosa, luz, ana] = [await c.persona("Rosa"), await c.persona("Luz"), await c.persona("Ana")];
    const raiz = await c.publicar(rosa);
    const r1 = await c.responder(luz, raiz);
    await c.responder(ana, r1, "Gracias, a mí también me sirvió saberlo.");
    await c.retirar(luz, r1);
    const hilo = await c.comoLaAplicacion(async (t) => await leerHilo(t, PAIS, raiz));
    const retirada = hilo?.respuestas.find((x) => x.id === r1);
    assert.deepEqual([retirada?.texto, retirada?.enCirculacion], [null, false]);
    // Queda su lugar, porque tiene una respuesta de otra persona.
    assert.equal(armarHilo(hilo?.respuestas ?? [], null)[0]?.respuesta.id, r1);
    await c.retirar(rosa, raiz);
    const fuera = await c.comoLaAplicacion(async (t) => await leerHilo(t, PAIS, raiz));
    assert.deepEqual([fuera?.publicacion.enCirculacion, fuera?.publicacion.texto], [false, null]);
    // Siguen las respuestas de los demás (sección 5): la de Ana, colgada del lugar de la de Luz.
    assert.deepEqual(fuera?.respuestas.filter((x) => x.enCirculacion).map((x) => x.texto), ["Gracias, a mí también me sirvió saberlo."]);
    assert.equal(await c.comoLaAplicacion(async (t) => await leerHilo(t, "CO", raiz)), null);
    assert.equal(await c.comoLaAplicacion(async (t) => await leerHilo(t, PAIS, uuid7())), null);
  });
});

describe("un hilo con muchas respuestas", () => {
  it("la elegida y lo que más sirvió entran primero aunque lleguen tarde; debajo de cada una, las suyas hasta su tope", async () => {
    const [rosa, luz, ana, eva] = [await c.persona("Rosa"), await c.persona("Luz"), await c.persona("Ana"), await c.persona("Eva")];
    const raiz = await c.publicar(rosa, { texto: "¿Cuánto debo cobrar por el envío a otro distrito?" });
    const primera = await c.responder(luz, raiz, "Yo cobro lo que me cuesta el mototaxi, sin ganarle.");
    const util = await c.responder(ana, raiz, "Ponga un monto fijo por zona y péguelo en la puerta.");
    const elegida = await c.responder(eva, raiz, "Pregunte cuánto cobran los demás del barrio y cobre igual.");
    await c.elegir(rosa, raiz, elegida);
    await c.marcar(luz, util);
    await c.marcar(eva, util);
    const tope = LIMITES_DE_LA_COMUNIDAD.respuestasPorRespuesta;
    // Por orden de llegada: cada una espera a que la hora de la base pase la anterior, como en Postgres.
    for (let i = 0; i <= tope; i += 1) {
      await c.esperarQueLaHoraPase(await c.responder(vecinas[i % vecinas.length] as Persona, primera, `Gracias, me sirvió la número ${String(i)}.`));
    }
    const hilo = await c.comoLaAplicacion(async (t) => await leerHilo(t, PAIS, raiz));
    assert.ok(hilo);
    // Así las ordena la base, antes del tope del primer nivel: con más respuestas que el tope, igual entran estas.
    assert.deepEqual(hilo.respuestas.filter((x) => x.nivel === 1).map((x) => x.id), [elegida, util, primera]);
    const deLaPrimera = hilo.respuestas.filter((x) => x.nivel === 2);
    assert.equal(deLaPrimera.length, tope);
    assert.equal(deLaPrimera[0]?.texto, "Gracias, me sirvió la número 0.");
    assert.equal(hilo.hayMas, true);
  });
});

describe("la lista para los buscadores", () => {
  it("lo publicado en circulación del país, de lo más nuevo a lo más viejo; nada retirado", async () => {
    const rosa = await c.persona("Rosa");
    const vieja = await c.publicar(rosa, { texto: "Una pregunta vieja para la lista de los buscadores." });
    await c.envejecer(vieja, 5000);
    const nueva = await c.publicar(rosa, { texto: "Una pregunta nueva para la lista de los buscadores." });
    const retirada = await c.publicar(rosa, { texto: "Una pregunta retirada que los buscadores no ven." });
    await c.retirar(rosa, retirada);
    const { publicaciones, espaciosConPublicaciones } = await c.comoLaAplicacion(async (t) => await listarParaElMapa(t, PAIS));
    assert.ok(publicaciones.length <= LIMITES_DE_LA_COMUNIDAD.paginasEnElMapa);
    assert.ok(publicaciones.indexOf(nueva) >= 0 && publicaciones.indexOf(nueva) < publicaciones.indexOf(vieja));
    assert.ok(!publicaciones.includes(retirada));
    // Los espacios con algo publicado en circulación; uno vacío no es una página para buscar.
    assert.ok(espaciosConPublicaciones.has("caja"));
    assert.ok(!espaciosConPublicaciones.has("belleza"));
    const deOtroPais = await c.comoLaAplicacion(async (t) => await listarParaElMapa(t, "CO"));
    assert.deepEqual([deOtroPais.publicaciones, [...deOtroPais.espaciosConPublicaciones]], [[], []]);
  });

  it("los espacios de un rubro o de una región donde cada perfil tiene algo en circulación (decisión h)", async () => {
    const [ana, eva] = [await c.persona("Ana"), await c.persona("Eva")];
    await c.publicar(ana, { espacio: "caja", segundo: "bodega", texto: "¿Cómo ordeno la caja de la bodega los domingos?" });
    await c.publicar(ana, { espacio: "arequipa", texto: "¿Quién vende harina por mayor en Arequipa?" });
    await c.publicar(ana, { espacio: "sunat", texto: "¿Qué comprobante doy si me pagan con Yape?" });
    const retirada = await c.publicar(eva, { espacio: "caja", segundo: "botica", texto: "Una pregunta en botica que se retira." });
    await c.retirar(eva, retirada);
    const mapa = await c.comoLaAplicacion(async (t) => await espaciosDeCadaPerfil(t, [ana.perfil, eva.perfil, ana.perfil]));
    const deAna = [...(mapa.get(ana.perfil) ?? [])].sort((a, b) => a.codigo.localeCompare(b.codigo));
    assert.deepEqual(deAna, [{ codigo: "arequipa", tipo: "region" }, { codigo: "bodega", tipo: "rubro" }]);
    // Lo retirado ya no cuenta, y lo que va solo en un tema no dice nada.
    assert.equal(mapa.has(eva.perfil), false);
  });
});

describe("la búsqueda", () => {
  it("trae una página, y dice si hay más", async () => {
    const rosa = await c.persona("Rosa");
    const tope = LIMITES_DE_LA_COMUNIDAD.hilosPorPagina;
    for (let i = 0; i <= tope; i += 1) await c.publicar(rosa, { texto: `¿Cómo cuido la zanahoria número ${String(i)} en el almacén?` });
    const todas = await c.comoLaAplicacion(async (t) => await buscar(t, PAIS, "zanahoria"));
    assert.deepEqual([todas.hilos.length, todas.hayMas], [tope, true]);
  });

  it("encuentra sin tildes y por la raíz de la palabra, solo publicaciones en circulación del país", async () => {
    const rosa = await c.persona("Rosa");
    const credito = await c.publicar(rosa, { espacio: "finanzas", texto: "¿Dónde saco un Crédito para mi bodega en Tacna sin tanto papeleo?" });
    const ventas = await c.publicar(rosa, { espacio: "finanzas", texto: "Las ventas del último año bajaron en mi panadería de Tacna." });
    const encontradas = async (texto: string) => ids((await c.comoLaAplicacion(async (t) => await buscar(t, PAIS, texto))).hilos);
    assert.deepEqual(await encontradas("credito tacna"), [credito]);
    assert.deepEqual(await encontradas("venta panaderia"), [ventas]);
    assert.deepEqual(await encontradas("tacna"), (await encontradas("tacna")).filter((id) => id === credito || id === ventas));
    await c.retirar(rosa, credito);
    assert.deepEqual(await encontradas("credito tacna"), []);
    assert.deepEqual(await c.comoLaAplicacion(async (t) => await buscar(t, PAIS, "")), { hilos: [], hayMas: false });
    // Un país sin su búsqueda configurada no busca: un ajuste que falta rechaza la acción (CV306).
    await assert.rejects(c.comoLaAplicacion(async (t) => await buscar(t, "CO", "tacna")), { code: "CV306" });
  });
});

describe("los espacios, la apertura y las firmas", () => {
  it("los espacios del país: los temas primero, en su orden", async () => {
    const espacios = await c.comoLaAplicacion(async (t) => await listarEspacios(t, PAIS));
    assert.deepEqual(espacios.slice(0, 3).map((e) => e.codigo), ["planilla", "caja", "sunat"]);
    // Cada uno dice lo que dice de quien publica en él: su rubro o su región.
    assert.deepEqual(espacios.find((e) => e.codigo === "bodega"), { codigo: "bodega", tipo: "rubro", rubro: "bodega", region: null, vivo: true });
    assert.deepEqual(espacios.find((e) => e.codigo === "arequipa"), { codigo: "arequipa", tipo: "region", rubro: null, region: "arequipa", vivo: true });
    assert.deepEqual(espacios.find((e) => e.codigo === "caja"), { codigo: "caja", tipo: "tema", rubro: null, region: null, vivo: true });
    assert.deepEqual(await c.comoLaAplicacion(async (t) => await listarEspacios(t, "CO")), []);
  });

  it("la apertura: el Perú abierto para leer; un país sin fila, cerrado", async () => {
    assert.equal(await c.comoLaAplicacion(async (t) => await permiteLeer(t, PAIS)), true);
    assert.equal(await c.comoLaAplicacion(async (t) => await permiteLeer(t, "CO")), false);
  });

  it("cada perfil se presenta con lo que comparten al menos 10; el que dejó la comunidad, sin nada", async () => {
    const sola = await c.persona("Sola", { rubro: "taller", region: "tumbes", tamano: "1" });
    const vecina = vecinas[0] as Persona;
    await c.comoLaAplicacion(async (t) => {
      const f = await c.firmar("comunidad_archivar_perfil", [Buffer.from(sola.perfil.replaceAll("-", ""), "hex"), Buffer.from(sola.cuenta.replaceAll("-", ""), "hex")]);
      await t.consultar("select comunidad.archivar_perfil($1, $2, $3, $4, $5)", [sola.perfil, sola.cuenta, f.venceS, f.numero, f.firma]);
    });
    const p = await c.comoLaAplicacion(async (t) => await presentaciones(t, c.firmar, [vecina.perfil, sola.perfil, vecina.perfil]));
    // El escalón más fino que alcanza dice el rubro, así que no hace falta el rubro amplio.
    assert.deepEqual(p.get(vecina.perfil), { enLaComunidad: true, nombre: "Vecina", rol: "duena", rubro: "bodega", rubroAmplio: null, region: "arequipa", tamano: "2-5" });
    assert.deepEqual(p.get(sola.perfil), { enLaComunidad: false, nombre: null, rol: null, rubro: null, rubroAmplio: null, region: null, tamano: null });
  });

  it("el caso de lo sin firma sale de su puerta firmada, con su escalón fijo", async () => {
    const rosa = await c.persona("Rosa");
    const publico = await c.publicadoSinFirma(rosa, { caso: { rubro: "bodega", region: "arequipa" } });
    const sinCaso = await c.publicadoSinFirma(rosa);
    const encontrados = await c.comoLaAplicacion(async (t) => await casos(t, c.firmar, [publico, sinCaso]));
    assert.deepEqual(encontrados.get(publico), { rubro: null, rubroAmplio: "comercio", region: "arequipa", tamano: null });
    assert.equal(encontrados.has(sinCaso), false);
    const hilo = await c.comoLaAplicacion(async (t) => await leerHilo(t, PAIS, publico));
    assert.deepEqual([hilo?.publicacion.autor.autoria, hilo?.publicacion.autor.perfil], ["sin_firma", null]);
  });

  it("el perfil propio sale de su puerta firmada con la cuenta, con la versión que se firma al cambiarlo", async () => {
    const rosa = await c.persona("Rosa");
    const propio = await c.comoLaAplicacion(async (t) => await perfilDeLaCuenta(t, c.firmar, rosa.cuenta));
    assert.deepEqual(propio, { id: rosa.perfil, nombre: "Rosa", rol: "duena", rubro: "bodega", region: "arequipa", tamano: "2-5", pais: PAIS, version: 1 });
    // Una cuenta sin perfil vivo no devuelve nada.
    const sinPerfil = await c.comoLaAplicacion(async (t) => await perfilDeLaCuenta(t, c.firmar, uuid7()));
    assert.equal(sinPerfil, null);
  });

  it("la tanda, sola en su transacción: hace una cosa o dice que no quedaba nada", async () => {
    assert.equal(await c.comoLaAplicacion(async (t) => await sacarUnaDeLaTanda(t, c.firmar)), false);
  });
});

describe("ninguna consulta lee el negocio de un perfil sin el mínimo de perfiles", () => {
  it("la aplicación no puede leer lo reservado de un perfil ni sus conteos, y la descripción pide la firma del servicio", async () => {
    const leer = async (sql: string): Promise<string> => {
      try {
        await c.comoLaAplicacion(async (t) => await t.consultar(sql, []));
        return "leyó";
      } catch (error) {
        return (error as { code?: string }).code ?? "otro";
      }
    };
    assert.equal(await leer("select * from comunidad.perfil_reservado"), "42501");
    assert.equal(await leer("select * from comunidad.conteo_reservado"), "42501");
    assert.equal(await leer("select comunidad.descripcion_de(array[gen_random_uuid()], 0, 0, '\\x00'::bytea)"), "CV101");
    // De la fila común del perfil, solo su id, su sello y su estado, que es el de
    // toda tabla (BD-18) y nadie cambia; la proyección vieja, vacía.
    const columnas = await c.comoLaAplicacion(async (t) => await t.consultar(
      "select column_name::text as columna from information_schema.columns where table_schema = 'comunidad' and table_name = 'perfil' order by ordinal_position", []));
    assert.deepEqual(columnas.map((f) => f["columna"]), ["id", "creado_en", "creado_por", "actualizado_en", "actualizado_por", "version", "estado"]);
    const [viejos] = await c.comoLaAplicacion(async (t) => await t.consultar("select count(*)::int as n from comunidad.conteo_descripcion", []));
    assert.equal(viejos?.["n"], 0);
  });

  it("las consultas del módulo no nombran la tabla de perfiles: lo de un perfil sale solo de sus puertas firmadas", async () => {
    const carpeta = new URL("../datos/", import.meta.url);
    for (const archivo of ["lectura.ts", "puertas.ts"]) {
      // Solo el código: los comentarios pueden nombrar la tabla para explicar por qué no se lee.
      const codigo = (await readFile(new URL(archivo, carpeta), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      // Si alguna consulta nombra la tabla de perfiles, es solo por descripcion_de.
      const nombraLaTabla = /comunidad\.perfil\b(?!_)/.test(codigo);
      // Desde la decisión g, la base tampoco lo deja (la prueba de arriba): lo del
      // negocio de un perfil sale de descripcion_de, y el propio, de perfil_de_la_cuenta.
      assert.equal(nombraLaTabla, false, `${archivo} lee comunidad.perfil directo`);
    }
  });
});
