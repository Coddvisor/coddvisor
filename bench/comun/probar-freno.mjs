// Demuestra que el freno de CPU de DevTools no alcanza a los Workers dedicados.
// Corre el mismo cálculo en la página y en un Worker, con freno 1x y 4x, y pide
// el freno también al Worker por CDP para mostrar la respuesta de Chrome.
// Uso: node comun/probar-freno.mjs --etiqueta=x1
//      comun/con-freno.sh 4 node comun/probar-freno.mjs --etiqueta=cgroup-x4   (calibra el freno del sistema)
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { arrancar } from "./servidor.mjs";

const etiqueta = process.argv.find((a) => a.startsWith("--etiqueta="))?.split("=")[1] ?? "x1";
const salida = { fecha: new Date().toISOString(), etiqueta, corridas: [] };

const { chromium } = createRequire(import.meta.url)("playwright");
const PAGINA = `<script>
const codigo = "onmessage=()=>{const t=performance.now();let x=0;for(let i=0;i<3e7;i++)x+=Math.sqrt(i);postMessage(performance.now()-t)}";
window.crear = () => { window.w = new Worker(URL.createObjectURL(new Blob([codigo]))); };
window.enWorker = () => new Promise(r => { w.onmessage = e => r(e.data); w.postMessage(0); });
window.enPagina = () => { const t = performance.now(); let x = 0; for (let i = 0; i < 3e7; i++) x += Math.sqrt(i); return performance.now() - t; };
</script>`;

const { servidor, url } = await arrancar();
const navegador = await chromium.launch();
for (const tasa of [1, 4]) {
  const contexto = await navegador.newContext();
  const p = await contexto.newPage();
  await p.goto(`${url}/sqlite/pagina.html`); // cualquier página del mismo origen
  await p.setContent(PAGINA);
  const cdp = await contexto.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: tasa });
  let respuestaDelWorker = null;
  cdp.on("Target.receivedMessageFromTarget", (e) => { if (e.message.includes('"id":1,')) respuestaDelWorker = e.message; });
  cdp.on("Target.attachedToTarget", (e) => {
    if (e.targetInfo.type !== "worker") return;
    cdp.send("Target.sendMessageToTarget", { sessionId: e.sessionId, message: JSON.stringify({ id: 1, method: "Emulation.setCPUThrottlingRate", params: { rate: tasa } }) }).catch(() => {});
    cdp.send("Target.sendMessageToTarget", { sessionId: e.sessionId, message: JSON.stringify({ id: 2, method: "Runtime.runIfWaitingForDebugger" }) }).catch(() => {});
  });
  await cdp.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: false });
  await p.evaluate(() => window.crear());
  await p.waitForTimeout(300);
  const worker = [], pagina = [];
  for (let i = 0; i < 3; i++) {
    worker.push(Math.round(await p.evaluate(() => window.enWorker())));
    pagina.push(Math.round(await p.evaluate(() => window.enPagina())));
  }
  console.log(`freno ${tasa}x: Worker ${worker.join(", ")} ms; página ${pagina.join(", ")} ms`);
  salida.corridas.push({ freno_devtools: tasa, worker_ms: worker, pagina_ms: pagina, respuesta_del_worker: tasa > 1 ? respuestaDelWorker : null });
  if (tasa > 1) console.log("Chrome, al pedirle el freno al Worker:", respuestaDelWorker);
  await contexto.close();
}
await navegador.close();
servidor.close();
writeFileSync(fileURLToPath(new URL(`../resultados/freno-${etiqueta}.json`, import.meta.url)), JSON.stringify(salida, null, 2));
