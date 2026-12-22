// Mide cuánto tarda la web de Talento en responder a un toque (R12, decisión 13; EX-20). No es una prueba ni corre en
// `pnpm verificar`: lo que mide varía de una máquina a otra, y se anota al validar (tarea T83).
//
// Uso, desde la raíz del repositorio, con la web construida (`pnpm --dir aplicaciones/talento construir`):
//
//   pnpm --dir aplicaciones/talento medir [--veces 30] [--toques abrir-aviso,quiero-postular]
//
// Cómo mide: arranca pruebas-e2e/servidor.ts en un puerto libre (PGlite, Google falso, datos inventados), siembra
// pruebas-e2e/escenario.ts y abre la web en Chromium a 360 px, con pantalla táctil, la CPU frenada cuatro veces y
// una red de 1,6 Mbps con 150 ms de ida y vuelta (herramientas/medicion.ts). Cada toque se repite el número de veces
// pedido, recargando la página entre una y otra, y la primera vuelta de cada toque se descarta: calienta el navegador.
// La caché del navegador se vacía antes de cada vuelta: cada vuelta es la primera vez que se piden los datos.
// La página se carga sin freno; el freno se enciende un momento antes del toque y se apaga después de medirlo.
//
// De cada toque da dos tiempos, los dos desde que el dedo toca la pantalla:
//   - el siguiente cuadro: cuándo la pantalla pudo pintar lo primero que cambió (la respuesta a un toque, EX-20);
//   - el resultado a la vista: cuándo está en la pantalla lo que la persona esperaba (la página abierta, el menú, el
//     mensaje escrito). Incluye ir a buscar los datos al servidor.
// De cada uno, la mediana y el 95 %, frente a la meta de 200 ms. También dice qué pedidos a la API hizo la última
// vuelta de cada toque: lo que explica un tiempo que es un múltiplo de la ida y vuelta de la red.
//
// Un freno de CPU en una computadora no es un teléfono: pesimista para lo que cruza procesos y optimista para lo demás.
// Solo la medición en un Galaxy A16 o A07 de verdad confirma estas cifras (plan de R12, decisión 13).
//
// Si el Chromium que trae Playwright no está instalado, `TALENTO_NAVEGADOR` da la ruta de otro (la de un
// chrome-headless-shell, por ejemplo); la herramienta dice con cuál midió.
import { arch, cpus, loadavg, release, totalmem, type } from "node:os";
import { texto } from "@coddvisor/textos";
import {
  type Browser,
  type BrowserContext,
  chromium,
  type Locator,
  type Page,
  type Request,
} from "@playwright/test";
import {
  CONDICIONES,
  META_EN_MS,
  redDelProtocolo,
  resumir,
  type ToqueMedido,
  tablaDeResultados,
} from "./medicion.ts";
import { arrancarElServidor } from "./servidor-de-prueba.ts";

/** Cuánto se espera, como máximo, a que se vea el resultado de un toque. */
const LIMITE_DEL_TOQUE_EN_MS = 15_000;
/** Las vueltas que se piden si no se dice otra cosa. */
const VUELTAS_POR_DEFECTO = 30;
/** Lo que se deja pasar entre encender el freno y tocar, para que lo que la página hacía por detrás se asiente. */
const ASIENTO_EN_MS = 300;

/** Dónde se mira que ya se ve lo que el toque debía traer: un elemento a la vista que trae este texto. */
interface Listo {
  /** Un selector de CSS. */
  readonly en: string;
  /** Lo que debe decir; vacío si basta con que esté a la vista. */
  readonly texto: string;
}

/** Lo que cada vuelta deja listo antes de tocar: dónde tocar y qué esperar. */
interface Preparado {
  readonly objetivo: Locator;
  readonly listo: Listo;
}

type Quien = "visita" | "persona" | "nueva" | "duena";

interface Toque {
  /** Con el que se pide en `--toques`. */
  readonly clave: string;
  /** Con el que se anota. */
  readonly nombre: string;
  /** Con la sesión de quién se mide. */
  readonly quien: Quien;
  /** Lleva la página a donde la persona está antes de tocar. `vuelta` cuenta desde 0, la de calentar. */
  readonly preparar: (page: Page, vuelta: number) => Promise<Preparado>;
}

/** Lo que mide una vuelta, en milisegundos desde el toque. */
interface Medida {
  readonly cuadro: number;
  readonly listo: number;
}

/** La página queda quieta: sin pedidos en vuelo, listos para tocar. */
async function asentada(page: Page, objetivo: Locator): Promise<void> {
  await objetivo.waitFor({ state: "visible" });
  await page.waitForLoadState("networkidle");
}

/**
 * Deja la página lista para medir un toque: el que se va a tocar todavía no trae lo que se espera, y los eventos
 * del dedo y los cambios de la página quedan escuchados. La promesa que deja en `window.__toque` se cumple cuando
 * ya se pintó el siguiente cuadro y se ve el resultado, con el tiempo de cada uno desde el `pointerdown` (la hora
 * del evento es del mismo reloj que `performance.now()`).
 */
async function armar(page: Page, listo: Listo): Promise<void> {
  await page.evaluate(
    ({ en, texto, limite }) => {
      const aLaVista = (el: Element) =>
        el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
      const seVe = () =>
        [...document.querySelectorAll(en)].some(
          (el) => aLaVista(el) && (el.textContent ?? "").includes(texto),
        );
      if (seVe())
        throw new Error(`Ya se veía «${texto}» en «${en}» antes del toque: no mediría nada.`);
      // Después del cuadro: el pintado que lleva el cambio ya empezó.
      const despuesDelCuadro = (hacer: () => void) =>
        requestAnimationFrame(() => setTimeout(hacer, 0));
      const anotado = { desde: -1, cuadro: -1, listo: -1 };
      let esperando = false;
      (window as unknown as { __toque: Promise<Medida> }).__toque = new Promise<Medida>(
        (cumplir, fallar) => {
          const terminar = () => {
            if (anotado.cuadro < 0 || anotado.listo < 0) return;
            observador.disconnect();
            cumplir({ cuadro: anotado.cuadro, listo: anotado.listo });
          };
          const mirar = () => {
            if (anotado.desde < 0 || anotado.listo >= 0 || esperando || !seVe()) return;
            esperando = true;
            despuesDelCuadro(() => {
              anotado.listo = performance.now() - anotado.desde;
              terminar();
            });
          };
          const observador = new MutationObserver(mirar);
          observador.observe(document, {
            subtree: true,
            childList: true,
            attributes: true,
            characterData: true,
          });
          // Un menú que se abre solo cambia su estado, no su contenido: el navegador avisa con `toggle`.
          addEventListener("toggle", mirar, true);
          addEventListener(
            "pointerdown",
            (e) => {
              anotado.desde = e.timeStamp;
            },
            { capture: true, once: true },
          );
          addEventListener(
            "click",
            () =>
              despuesDelCuadro(() => {
                anotado.cuadro = performance.now() - anotado.desde;
                terminar();
              }),
            { capture: true, once: true },
          );
          setTimeout(
            () => fallar(new Error(`No se vio «${texto}» en «${en}» a los ${limite} ms.`)),
            limite,
          );
        },
      );
    },
    { ...listo, limite: LIMITE_DEL_TOQUE_EN_MS },
  );
}

/** Los toques que se miden, con lo que hace falta de cada escenario. */
function toquesDe(deLaSiembra: {
  readonly puesto: string;
  readonly direccionDelAviso: string;
  readonly aviso: string;
  readonly fichaAbierta: string;
  readonly conversacion: string;
  readonly titulos: { readonly misPostulaciones: string; readonly postular: string };
  readonly textos: { readonly boton: string; readonly enviar: string; readonly mensaje: string };
}): readonly Toque[] {
  const { puesto, titulos, textos } = deLaSiembra;
  return [
    {
      clave: "abrir-aviso",
      nombre: "Abrir un aviso",
      quien: "visita",
      preparar: async (page) => {
        await page.goto("/");
        const tarjeta = page.locator('a[href^="/aviso/"]').first();
        await asentada(page, tarjeta);
        return { objetivo: tarjeta, listo: { en: "h1", texto: puesto } };
      },
    },
    {
      clave: "quiero-postular",
      nombre: "«Quiero postular»",
      quien: "nueva",
      preparar: async (page) => {
        await page.goto(deLaSiembra.direccionDelAviso);
        const boton = page.getByRole("button", { name: textos.boton });
        await asentada(page, boton);
        return { objetivo: boton, listo: { en: "h1, h2, h3, h4", texto: titulos.postular } };
      },
    },
    {
      clave: "abrir-menu",
      nombre: "Abrir un menú",
      quien: "persona",
      preparar: async (page) => {
        await page.goto("/");
        const boton = page.locator("nav button[aria-expanded]:visible").first();
        await asentada(page, boton);
        return { objetivo: boton, listo: { en: "[popover]:popover-open", texto: "" } };
      },
    },
    {
      clave: "cambiar-pestana",
      nombre: "Cambiar de pestaña",
      quien: "persona",
      preparar: async (page) => {
        await page.goto("/");
        const pestana = page.locator('nav a[href="/mis-postulaciones"]:visible');
        await asentada(page, pestana);
        return { objetivo: pestana, listo: { en: "h1", texto: titulos.misPostulaciones } };
      },
    },
    {
      clave: "abrir-ficha",
      nombre: "Abrir una ficha",
      quien: "duena",
      preparar: async (page) => {
        await page.goto(`/avisos/${deLaSiembra.aviso}/postulaciones`);
        const abrir = page.locator(`a[href="/postulaciones/${deLaSiembra.fichaAbierta}"]`);
        await asentada(page, abrir);
        return { objetivo: abrir, listo: { en: "h1", texto: puesto } };
      },
    },
    {
      clave: "enviar-mensaje",
      nombre: "Enviar un mensaje",
      quien: "persona",
      preparar: async (page, vuelta) => {
        await page.goto(`/mis-postulaciones/${deLaSiembra.conversacion}`);
        const campo = page.getByLabel(textos.mensaje);
        await asentada(page, campo);
        // Cada vuelta escribe un mensaje distinto: lo que se espera ver es ese.
        const escrito = `Mensaje de la medición ${vuelta}`;
        await campo.fill(escrito);
        const enviar = page.getByRole("button", { name: textos.enviar });
        return { objetivo: enviar, listo: { en: '[role="log"]', texto: escrito } };
      },
    },
  ];
}

/** Un número con coma decimal, como se escribe en español. */
const coma = (n: number) => String(n).replace(".", ",");

/** Enciende o apaga el freno de la CPU y de la red de esta página. */
async function frenar(cdp: Awaited<ReturnType<BrowserContext["newCDPSession"]>>, si: boolean) {
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: si ? CONDICIONES.frenoDeCpu : 1 });
  await cdp.send(
    "Network.emulateNetworkConditions",
    si
      ? redDelProtocolo(CONDICIONES.red)
      : { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 },
  );
}

function leerArgumentos(argumentos: readonly string[]): {
  vueltas: number;
  claves: string[] | null;
} {
  let vueltas = VUELTAS_POR_DEFECTO;
  let claves: string[] | null = null;
  for (let i = 0; i < argumentos.length; i++) {
    const [nombre, valor] = [argumentos[i], argumentos[i + 1]];
    if (nombre === "--veces" && valor !== undefined) {
      vueltas = Number(valor);
      i++;
    } else if (nombre === "--toques" && valor !== undefined) {
      claves = valor.split(",");
      i++;
    } else {
      throw new Error(
        `No entiendo «${nombre}». Se usa: medir [--veces 30] [--toques clave,clave].`,
      );
    }
  }
  if (!Number.isInteger(vueltas) || vueltas < 1)
    throw new Error("--veces es un número entero de uno o más.");
  return { vueltas, claves };
}

async function main() {
  const { vueltas, claves } = leerArgumentos(process.argv.slice(2));
  const { proceso, origen } = await arrancarElServidor();
  const carga = [loadavg()[0] ?? 0];
  let navegador: Browser | null = null;
  try {
    const rutaDelNavegador = process.env.TALENTO_NAVEGADOR;
    navegador = await chromium.launch(rutaDelNavegador ? { executablePath: rutaDelNavegador } : {});
    // El puerto ya quedó en la variable: la prueba toma de ella su origen.
    const { sembrarEscenario, entrarComo, otraPagina, api, perfilDe, PERFIL, PUESTO_LARGO } =
      await import("../pruebas-e2e/escenario.ts");
    const { PERSONAS } = await import("../pruebas-e2e/personas.ts");

    const pagDuena = await otraPagina(navegador);
    const escenario = await sembrarEscenario(navegador, pagDuena);
    const sesionDeLaDuena = await pagDuena.context().storageState();
    await pagDuena.context().close();

    /** Una persona entra con su Google falso, y su sesión queda guardada para abrirla en otro contexto. */
    async function sesionDe(perfil: ReturnType<typeof perfilDe>, conPerfil: boolean) {
      const pagina = await otraPagina(navegador as Browser);
      await entrarComo(pagina, perfil);
      if (conPerfil) {
        const guardado = await api(pagina, "/api/talento/perfil", "PUT", {
          ...PERFIL,
          nombre: perfil.name,
          opId: crypto.randomUUID(),
          version: null,
        });
        if (guardado.estado !== 200)
          throw new Error(
            `No se guardó el perfil de la persona: ${JSON.stringify(guardado.datos)}`,
          );
      }
      const sesion = await pagina.context().storageState();
      await pagina.context().close();
      return sesion;
    }
    const sesiones: Record<Quien, Awaited<ReturnType<typeof sesionDe>> | null> = {
      visita: null,
      duena: sesionDeLaDuena,
      persona: await sesionDe(escenario.postulaciones.meInteresa.persona, false),
      nueva: await sesionDe(perfilDe(PERSONAS.personaQueMide), true),
    };

    const contextoMovil = (sesion: Quien) =>
      (navegador as Browser).newContext({
        baseURL: origen,
        viewport: { width: CONDICIONES.ancho, height: 800 },
        isMobile: true,
        hasTouch: true,
        locale: "es-PE",
        timezoneId: "America/Lima",
        ...(sesiones[sesion] ? { storageState: sesiones[sesion] } : {}),
      });

    // La dirección pública del aviso la dice la lista: es lo que lleva a quien toca su tarjeta.
    const visita = await (await contextoMovil("visita")).newPage();
    await visita.goto("/");
    const direccionDelAviso = await visita
      .locator('a[href^="/aviso/"]')
      .first()
      .getAttribute("href");
    await visita.context().close();
    if (!direccionDelAviso) throw new Error("La lista pública no trae el aviso del escenario.");

    const todos = toquesDe({
      puesto: PUESTO_LARGO,
      direccionDelAviso,
      aviso: escenario.aviso,
      // Una postulación que el negocio ya abrió: abrirla otra vez no gasta otra lectura del día.
      fichaAbierta: escenario.postulaciones.estaVezNo.id,
      conversacion: escenario.postulaciones.meInteresa.id,
      titulos: {
        misPostulaciones: texto("talento.mis_postulaciones.titulo"),
        postular: texto("talento.postular.titulo"),
      },
      textos: {
        boton: texto("talento.postular.boton"),
        enviar: texto("talento.conversacion.enviar"),
        mensaje: texto("talento.conversacion.su_mensaje"),
      },
    });
    const desconocidos = (claves ?? []).filter((c) => !todos.some((t) => t.clave === c));
    if (desconocidos.length)
      throw new Error(
        `No conozco ${desconocidos.join(", ")}. Los toques son: ${todos.map((t) => t.clave).join(", ")}.`,
      );
    const elegidos = todos.filter((t) => claves === null || claves.includes(t.clave));

    const alVer: ToqueMedido[] = [];
    const alCuadro: ToqueMedido[] = [];
    const crudas: string[] = [];
    const pedidosPorToque: string[] = [];
    for (const toque of elegidos) {
      const contexto = await contextoMovil(toque.quien);
      const page = await contexto.newPage();
      const cdp = await contexto.newCDPSession(page);
      const medidas: Medida[] = [];
      // Los pedidos a la API desde el toque hasta que se ve el resultado, con los identificadores como «:id».
      let pedidos: string[] = [];
      const alPedir = (pedido: Request) => {
        const { pathname } = new URL(pedido.url());
        if (pathname.startsWith("/api/"))
          pedidos.push(
            `${pedido.method()} ${pathname.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, ":id")}`,
          );
      };
      page.on("request", alPedir);
      let deLaUltima: string[] = [];
      for (let vuelta = 0; vuelta <= vueltas; vuelta++) {
        try {
          await frenar(cdp, false);
          // Se vacía la caché del navegador: cada vuelta pide los datos por primera vez. Un aviso público que se
          // guardó en la vuelta anterior no cuesta el viaje al servidor, y la primera vez de una persona sí.
          await cdp.send("Network.clearBrowserCache");
          const { objetivo, listo } = await toque.preparar(page, vuelta);
          await objetivo.scrollIntoViewIfNeeded();
          await armar(page, listo);
          await frenar(cdp, true);
          await page.waitForTimeout(ASIENTO_EN_MS);
          pedidos = [];
          await objetivo.tap();
          const medida = await page.evaluate(
            () => (window as unknown as { __toque: Promise<Medida> }).__toque,
          );
          deLaUltima = [...pedidos];
          if (vuelta > 0) medidas.push(medida);
        } catch (error) {
          throw new Error(`${toque.nombre}, vuelta ${vuelta}: ${(error as Error).message}`);
        }
      }
      await frenar(cdp, false);
      page.off("request", alPedir);
      await contexto.close();
      alVer.push({ nombre: toque.nombre, resumen: resumir(medidas.map((m) => m.listo)) });
      alCuadro.push({ nombre: toque.nombre, resumen: resumir(medidas.map((m) => m.cuadro)) });
      const enMs = (campo: keyof Medida) => medidas.map((m) => Math.round(m[campo])).join(" ");
      crudas.push(
        `- ${toque.nombre}\n  - resultado a la vista (ms): ${enMs("listo")}\n  - siguiente cuadro (ms): ${enMs("cuadro")}`,
      );
      pedidosPorToque.push(
        `- ${toque.nombre}: ${deLaUltima.length ? deLaUltima.join(", ") : "ninguno"}`,
      );
    }
    carga.push(loadavg()[0] ?? 0);

    const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
    const equipo = cpus();
    console.log(
      [
        "## Condiciones",
        `- Fecha: ${hoy} (hora de Lima)`,
        `- Equipo: ${equipo[0]?.model ?? "?"}, ${equipo.length} núcleos, ${Math.round(totalmem() / 2 ** 30)} GiB, ${type()} ${release()} ${arch()}`,
        `- Navegador: ${navegador.version()}${rutaDelNavegador ? " (el que da TALENTO_NAVEGADOR)" : " (el de Playwright)"}, con pantalla táctil`,
        `- Pantalla: ${CONDICIONES.ancho} px de ancho, escala 1`,
        `- Freno de CPU: ${CONDICIONES.frenoDeCpu} veces, solo mientras se mide el toque`,
        `- Red: ${coma(CONDICIONES.red.megabitsPorSegundo)} Mbps de ida y de vuelta, ${CONDICIONES.red.idaYVueltaEnMs} ms de ida y vuelta, solo mientras se mide el toque`,
        "- Caché del navegador: vaciada antes de cada vuelta, así que cada vuelta pide los datos por primera vez",
        `- Servidor: el de la prueba de punta a punta, en esta misma máquina, sobre PGlite, con datos inventados`,
        `- Vueltas: ${vueltas} por toque, más una de calentamiento que no cuenta; la página se recarga entre una y otra`,
        `- Carga de la máquina (promedio de un minuto) al empezar y al terminar: ${carga.map((c) => coma(Math.round(c * 100) / 100)).join(" y ")}`,
        `- Meta: ${META_EN_MS} ms o menos`,
        "",
        "## Con el resultado a la vista",
        tablaDeResultados(alVer),
        "",
        "## El siguiente cuadro después del toque",
        tablaDeResultados(alCuadro),
        "",
        "## Los pedidos a la API que hizo cada toque (la última vuelta)",
        ...pedidosPorToque,
        "",
        "## Las medidas, vuelta por vuelta",
        ...crudas,
      ].join("\n"),
    );
  } finally {
    await navegador?.close();
    proceso.kill();
  }
}

await main();
