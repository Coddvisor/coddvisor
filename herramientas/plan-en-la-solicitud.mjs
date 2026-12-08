// La revisión «Plan antes del código», tal como la corre GitHub
// (.github/workflows/plan-antes-del-codigo.yml). Lee el evento de la solicitud
// y git, y se los pasa a plan-en-la-solicitud.ts, que decide. Sale con 1 si
// frena.
//
// La descripción de la solicitud es texto de cualquiera: se lee del archivo del
// evento y se trata como datos. Nada de ella llega a una orden.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const { leerCandado, revisarSolicitud, sinSolicitud } = await import("./plan-en-la-solicitud.ts");

const raiz = fileURLToPath(new URL("../", import.meta.url));
const CANDADO = "arquitectura/funciones/candado.json";

const git = (args) =>
  execFileSync("git", ["-C", raiz, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  });
const existe = (args) => {
  try {
    git(args);
    return true;
  } catch {
    return false;
  }
};

function responder({ pasa, motivo }) {
  if (pasa) {
    console.log(`Plan antes del código: ${motivo}`);
  } else {
    console.error(`Plan antes del código: esta solicitud no puede unirse todavía.\n\n${motivo}\n`);
    process.exitCode = 1;
  }
}

const rutaDelEvento = process.env.GITHUB_EVENT_PATH;
const evento = rutaDelEvento ? JSON.parse(readFileSync(rutaDelEvento, "utf8")) : null;
const pr = evento?.pull_request;

if (!pr) {
  responder(sinSolicitud(process.env.GITHUB_REF_NAME ?? ""));
} else {
  const base = pr.base.sha;
  const cabeza = pr.head.sha;
  const cambiados = git(["diff", "--name-only", "-z", `${base}...${cabeza}`])
    .split("\0")
    .filter(Boolean);
  // El día de autor del commit más antiguo de la rama: se conserva si la rama
  // se rebasa después del encendido.
  const primerCommit =
    git(["log", "--reverse", "--format=%as", `${base}..${cabeza}`])
      .split("\n")
      .find(Boolean) ?? null;
  // El candado se lee de main: una solicitud no se alarga la transición sola.
  // Antes de que exista en main (la solicitud que lo trae), se lee el de la rama.
  const candado = leerCandado(
    existe(["cat-file", "-e", `${base}:${CANDADO}`])
      ? git(["show", `${base}:${CANDADO}`])
      : readFileSync(new URL(`../${CANDADO}`, import.meta.url), "utf8"),
  );
  const cambiosDe = (ruta) => {
    const lineas = git(["diff", "-U0", `${base}...${cabeza}`, "--", ruta]).split("\n");
    return {
      quitadas: lineas
        .filter((l) => l.startsWith("-") && !l.startsWith("---"))
        .map((l) => l.slice(1)),
      agregadas: lineas
        .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
        .map((l) => l.slice(1)),
    };
  };
  responder(
    revisarSolicitud(
      {
        autor: pr.user?.login ?? "",
        cuerpo: pr.body ?? "",
        cambiados,
        hoy: new Date().toISOString().slice(0, 10),
        primerCommit,
      },
      { tieneArchivo: (ruta) => existe(["cat-file", "-e", `${base}:${ruta}`]), cambiosDe },
      candado,
    ),
  );
}
