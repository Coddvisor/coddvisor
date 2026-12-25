// El ensayo no se publica: lo que se arma para la gente no trae la pantalla de
// ensayo ni nada de pruebas-e2e/. Se arma de verdad, en la memoria, las dos veces:
// si solo se mirara la publicada, la prueba pasaría también con la ruta mal escrita.
import { resolve } from "node:path";
import { build, type Rolldown } from "vite";
import { describe, expect, it } from "vitest";

const RAIZ = resolve(import.meta.dirname, "..");

/** Los archivos del repositorio que entran a lo que se arma, y todo su texto. */
async function armar(mode: string) {
  const r = (await build({
    root: RAIZ,
    mode,
    logLevel: "silent",
    build: { write: false },
  })) as Rolldown.RolldownOutput;
  const programas = r.output.flatMap((o) => (o.type === "chunk" ? [o] : []));
  const indice = r.output.find((o) => o.fileName === "index.html");
  return {
    archivos: programas
      .flatMap((p) => Object.keys(p.modules))
      .filter((m) => m.startsWith(RAIZ) && !m.includes("node_modules"))
      .map((m) => m.slice(RAIZ.length + 1)),
    texto: [
      ...programas.map((p) => p.code),
      indice?.type === "asset" ? String(indice.source) : "",
    ].join("\n"),
  };
}

describe("RNF-POR-01: el ensayo de la web", () => {
  it("RNF-POR-01: la pantalla de ensayo sale en el ensayo y no en lo que se arma para publicar", async () => {
    const [publicada, ensayo] = await Promise.all([armar("production"), armar("ensayo")]);
    expect(ensayo.archivos).toContain("pruebas-e2e/ensayo/formulario.tsx");
    expect(ensayo.texto).toContain("/ensayo/formulario");
    expect(publicada.archivos).toContain("src/rutas/entrar.tsx");
    expect(publicada.archivos.filter((a) => !a.startsWith("src/") && a !== "index.html")).toEqual(
      [],
    );
    expect(publicada.texto).not.toMatch(/ensayo/i);
  }, 60_000);
});
