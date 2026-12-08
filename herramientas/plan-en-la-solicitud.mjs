// La revisión «Plan antes del código», tal como la corre GitHub
// (.github/workflows/plan-antes-del-codigo.yml, con pull_request_target: este
// programa es el de main, no el de la solicitud). Lee el evento y git, y se los
// pasa a plan-en-la-solicitud.ts, que decide. Sale con 1 si frena.
//
// La solicitud se trae solo como datos (git fetch, diff, show): nada de ella se
// corre. Su descripción es texto de cualquiera: se lee del archivo del evento.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const { CANDADO, leerCandado } = await import("../.claude/hooks/plan-reglas.ts");
const { revisarSolicitud, sinSolicitud } = await import("./plan-en-la-solicitud.ts");

const raiz = fileURLToPath(new URL("../", import.meta.url));

const git = (args) =>
  execFileSync("git", ["-C", raiz, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  });
const leerEn = (commit, ruta) => {
  try {
    return git(["show", `${commit}:${ruta}`]);
  } catch {
    return null;
  }
};
// Sin juntar los cambios de nombre: un archivo que sale de una carpeta cerrada
// también cuenta, con su nombre viejo.
const cambiadosEntre = (desde, hasta) =>
  git(["diff", "--name-only", "--no-renames", "-z", `${desde}...${hasta}`])
    .split("\0")
    .filter(Boolean);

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
  // Lanzada a mano: lo que la rama cambia respecto de main.
  responder(sinSolicitud(process.env.GITHUB_REF_NAME ?? "", cambiadosEntre("origin/main", "HEAD")));
} else {
  const numero = Number(pr.number);
  if (!Number.isInteger(numero) || numero <= 0)
    throw new Error("El evento no trae el número de la solicitud.");
  // Los commits de la solicitud, como datos.
  git([
    "fetch",
    "--no-tags",
    "--quiet",
    "origin",
    `+refs/pull/${numero}/head:refs/remotes/solicitud/cabeza`,
  ]);
  const base = pr.base.sha;
  const cabeza = pr.head.sha;
  // El día de autor del commit más antiguo de la rama: se conserva si la rama
  // se rebasa después del encendido.
  const primerCommit =
    git(["log", "--reverse", "--format=%as", `${base}..${cabeza}`])
      .split("\n")
      .find(Boolean) ?? null;
  // El último main que la solicitud ya contiene. Con pull_request_target, lo
  // que se copió es main, así que HEAD es main hoy. No se compara con main hoy:
  // main sigue recibiendo cambios mientras la solicitud espera.
  const mainQueTrae = git(["merge-base", "HEAD", cabeza]).trim();
  // El candado se lee de main: una solicitud no se alarga la transición sola.
  const candado = leerCandado(
    leerEn(base, CANDADO) ?? readFileSync(new URL(`../${CANDADO}`, import.meta.url), "utf8"),
  );
  responder(
    revisarSolicitud(
      {
        autor: pr.user?.login ?? "",
        cuerpo: pr.body ?? "",
        cambiados: cambiadosEntre(base, cabeza),
        hoy: new Date().toISOString().slice(0, 10),
        primerCommit,
      },
      {
        leerEnBase: (ruta) => leerEn(base, ruta),
        leerEnCabeza: (ruta) => leerEn(cabeza, ruta),
        leerEnMain: (ruta) => leerEn(mainQueTrae, ruta),
      },
      candado,
    ),
  );
}
