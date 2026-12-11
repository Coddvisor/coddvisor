import { describe, expect, it } from "vitest";
import { anclaDe, armarSecciones, contarSellos, leerCambios } from "./brujula-pagina.ts";

const REPO = "https://github.com/ejemplo/repo";

const seccion = (n: string, titulo: string, cuerpo: string) => ({
  nombre: `${n}-${titulo.toLowerCase().replaceAll(" ", "-")}.md`,
  texto: `# La brújula de Coddvisor\n\n[Índice](LEEME.md)\n\n## ${Number(n)}. ${titulo}\n\n${cuerpo}\n\n---\n\nAnterior: [x](00-x.md) | [Índice](LEEME.md)\n`,
});

describe("armar las secciones de la página", () => {
  const archivos = [
    seccion("01", "Uno", "### La regla de oro\n\nVer [la otra](02-dos.md#el-detalle)."),
    seccion(
      "02",
      "Dos",
      "### El detalle\n\nVolver a [la regla](#la-regla-de-oro) o al [índice](LEEME.md).",
    ),
    { nombre: "LEEME.md", texto: "# La brújula\n" },
  ];
  const secs = armarSecciones(archivos.toReversed(), REPO);

  it("una sección por archivo numerado, en orden, sin el LEEME", () => {
    expect(secs.map((s) => [s.id, s.numero, s.titulo])).toEqual([
      ["s1", 1, "Uno"],
      ["s2", 2, "Dos"],
    ]);
  });

  it("quita la navegación de arriba y la de abajo", () => {
    expect(secs[0]?.md.startsWith("## 1. Uno")).toBe(true);
    expect(secs[0]?.md).not.toContain("Anterior:");
  });

  it("un enlace a otra sección o a un encabezado lleva a su sección en la página", () => {
    expect(secs[0]?.md).toContain("[la otra](#s2)");
    expect(secs[1]?.md).toContain("[la regla](#s1)");
    expect(secs[1]?.md).toContain("[índice](#indice)");
  });

  it("un enlace a otro archivo del repositorio lleva a GitHub", () => {
    const [s] = armarSecciones(
      [seccion("03", "Tres", "Ver [la base](../bases/04-experiencia.md#ex-19).")],
      REPO,
    );
    expect(s?.md).toContain(
      `[la base](${REPO}/blob/main/arquitectura/bases/04-experiencia.md#ex-19)`,
    );
  });

  it("deja igual un enlace a otro sitio", () => {
    const [s] = armarSecciones([seccion("04", "Cuatro", "[ley](https://www.gob.pe/6988)")], REPO);
    expect(s?.md).toContain("[ley](https://www.gob.pe/6988)");
  });
});

describe("los sellos", () => {
  it("cuenta cada sello, con o sin fecha o referencia", () => {
    const c = contarSellos(
      "[DECIDIDO 11-dic] a [ABIERTO] b [ABIERTO: A2] [HIPÓTESIS] [PROPUESTA: x]",
    );
    expect(c).toEqual({ DECIDIDO: 1, APROBADO: 0, PROPUESTA: 1, HIPÓTESIS: 1, ABIERTO: 2 });
  });

  it("no confunde una palabra en mayúsculas sin corchete", () => {
    expect(contarSellos("queda ABIERTO hasta mañana").ABIERTO).toBe(0);
  });
});

describe("el ancla de un encabezado", () => {
  it("sigue la forma de GitHub, con tildes y sin signos", () => {
    expect(anclaDe("10. Estética e identidad")).toBe("10-estética-e-identidad");
    expect(anclaDe("¿Qué cambia?")).toBe("qué-cambia");
  });
});

describe("los cambios", () => {
  it("lee la fecha y el asunto, y salta lo que no tiene esa forma", () => {
    expect(
      leerCambios("2026-12-12\tSe decide el costo del gratis\n\nbasura\n2026-12-11\tLa brújula"),
    ).toEqual([
      { fecha: "2026-12-12", resumen: "Se decide el costo del gratis" },
      { fecha: "2026-12-11", resumen: "La brújula" },
    ]);
  });
});
