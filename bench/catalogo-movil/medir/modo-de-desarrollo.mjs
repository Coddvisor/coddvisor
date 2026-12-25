// ¿El catálogo funciona también mientras se trabaja («storybook dev»), y no
// solo construido? Lo arranca en un puerto libre, abre una historia en el
// otro modo, cambia las esquinas con la vista abierta y lo apaga.
//
// Uso, desde bench/catalogo-movil/:  node medir/modo-de-desarrollo.mjs
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const tema = JSON.parse(readFileSync(new URL("../tema/tema.movil.json", import.meta.url), "utf8"));

const puertoLibre = () =>
  new Promise((resolver) => {
    const sonda = createServer();
    sonda.listen(0, "127.0.0.1", () => {
      const { port } = sonda.address();
      sonda.close(() => resolver(port));
    });
  });

const enElNavegador = ([r, g, b]) => `rgb(${r}, ${g}, ${b})`;

export async function medirElModoDeDesarrollo() {
  const puerto = await puertoLibre();
  const origen = `http://localhost:${puerto}`;
  const inicio = performance.now();
  const servidor = spawn(
    "node_modules/.bin/storybook",
    ["dev", "--port", String(puerto), "--exact-port", "--no-open", "--ci"],
    { cwd: RAIZ, stdio: "ignore" },
  );
  try {
    let listo = false;
    for (let intento = 0; intento < 240 && !listo; intento++) {
      await new Promise((resolver) => setTimeout(resolver, 250));
      listo = await fetch(`${origen}/index.json`).then(
        (respuesta) => respuesta.ok,
        () => false,
      );
    }
    if (!listo) return { arranca: false };
    const arranqueMs = Math.round(performance.now() - inicio);

    const [, otroModo] = tema.modos;
    const [deFabrica, , otraEscala] = Object.keys(tema.escalasDeRadio);
    const navegador = await chromium.launch();
    try {
      const pagina = await navegador.newPage({ viewport: { width: 375, height: 812 } });
      const errores = [];
      pagina.on("console", (mensaje) => mensaje.type() === "error" && errores.push(mensaje.text()));
      pagina.on("pageerror", (error) => errores.push(error.message));
      const alAbrir = performance.now();
      await pagina.goto(
        `${origen}/iframe.html?id=teléfono-esquinas--con-la-vista-abierta&viewMode=story&globals=modo:${otroModo.nombre};radios:${deFabrica}`,
      );
      await pagina.getByTestId("boton").waitFor({ timeout: 60_000 });
      const primeraHistoriaMs = Math.round(performance.now() - alAbrir);
      const visto = () =>
        pagina.evaluate(() => {
          const estilo = (id) => getComputedStyle(document.querySelector(`[data-testid="${id}"]`));
          return {
            fondo: estilo("fondo").backgroundColor,
            tarjeta: estilo("tarjeta").backgroundColor,
            esquinas: estilo("boton").borderTopLeftRadius,
          };
        });
      const antes = await visto();
      await pagina.getByTestId(`escala-${otraEscala}`).click();
      const despues = await visto();
      const esperado = tema.valores[otroModo.nombre];
      return {
        arranca: true,
        orden: "storybook dev --port <libre> --exact-port --no-open --ci",
        arranqueMs,
        primeraHistoriaMs,
        coloresDelOtroModo:
          antes.fondo === enElNavegador(esperado["--color-background"].canales) &&
          antes.tarjeta === enElNavegador(esperado["--color-card"].canales),
        esquinasConLaVistaAbierta:
          antes.esquinas === `${tema.escalasDeRadio[deFabrica]["--radius-button"]}px` &&
          despues.esquinas === `${tema.escalasDeRadio[otraEscala]["--radius-button"]}px`,
        erroresDeConsola: errores,
      };
    } finally {
      await navegador.close();
    }
  } finally {
    servidor.kill("SIGTERM");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await medirElModoDeDesarrollo(), null, 2));
}
