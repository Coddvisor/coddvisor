import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  anclaDe,
  armarPortada,
  armarSecciones,
  contarSellos,
  leerCambios,
  listarPendientes,
} from "./brujula-pagina.ts";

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

describe("la portada sale de la brújula", () => {
  const secs = armarSecciones(
    [
      seccion(
        "03",
        "Mision",
        "### La misión\n\n[DECIDIDO]\n\n> **Que sepa cuánto gana.**\n> Y crezca.\n\nTexto.",
      ),
      seccion(
        "13",
        "Ingresos",
        "### 13.2 Los planes\n\n| | **Básico** | **Emprende** |\n|---|---|---|\n| Precio al mes, con IGV | **S/ 0** | **S/ 1.049,90** |\n| Cajas vendiendo a la vez | 1 | 2 |\n| Sedes | 1 | 1 |\n\n### 13.3 Otra",
      ),
      seccion("14", "Numeros", "Hacen falta unos 11.000 activos y unos 550 pagantes."),
    ],
    REPO,
  );
  const fuente = {
    publico: { Básico: "Sin RUC", Emprende: "Sale del RUS" },
    cifras: [{ valor: "11.000", texto: "activos", seccion: 14 }],
    nota: "Nota",
  };

  it("lee la misión de su cita y los planes de su tabla, con el precio como número", () => {
    const { portada, errores } = armarPortada(secs, fuente);
    expect(errores).toEqual([]);
    expect(portada.mision).toBe("Que sepa cuánto gana. Y crezca.");
    expect(portada.planes).toEqual([
      { plan: "Básico", precio: 0, cajas: "1", sedes: "1", publico: "Sin RUC" },
      { plan: "Emprende", precio: 1049.9, cajas: "2", sedes: "1", publico: "Sale del RUS" },
    ]);
  });

  it("avisa si una cifra ya no está en su sección, sin confundir 55 con 550", () => {
    const { errores } = armarPortada(secs, {
      ...fuente,
      cifras: [{ valor: "55", texto: "pagantes", seccion: 14 }],
    });
    expect(errores).toEqual(["La cifra 55 («pagantes») ya no aparece en la sección 14."]);
  });

  it("avisa si la tabla y las etiquetas de los planes no coinciden", () => {
    const { errores } = armarPortada(secs, { ...fuente, publico: { Básico: "x", Pro: "y" } });
    expect(errores).toContain("portada.json no dice quién llega al plan Emprende.");
    expect(errores).toContain("portada.json nombra el plan Pro, que la tabla 13.2 ya no tiene.");
  });

  it("la portada de verdad coincide con la brújula de verdad", () => {
    const carpeta = join(import.meta.dirname, "..", "arquitectura", "brujula");
    const archivos = readdirSync(carpeta)
      .filter((n) => n.endsWith(".md"))
      .map((nombre) => ({ nombre, texto: readFileSync(join(carpeta, nombre), "utf8") }));
    const fuenteReal = JSON.parse(readFileSync(join(carpeta, "portada.json"), "utf8"));
    expect(armarPortada(armarSecciones(archivos, REPO), fuenteReal).errores).toEqual([]);
  });
});

describe("lo que falta decidir", () => {
  it("lista cada párrafo, viñeta o fila con [ABIERTO], en texto llano", () => {
    const [s] = armarSecciones(
      [
        seccion(
          "21",
          "Abiertas",
          "Párrafo [DECIDIDO].\n\n- El **costo** del gratis [ABIERTO: A1]\n- Otra cosa [DECIDIDO]\n\n| Tema | Estado |\n|---|---|\n| Voz | [ABIERTO] |",
        ),
      ],
      REPO,
    );
    expect(listarPendientes(s ? [s] : [])).toEqual([
      { seccion: "s21", numero: 21, texto: "El costo del gratis [ABIERTO: A1]" },
      { seccion: "s21", numero: 21, texto: "Voz [ABIERTO]" },
    ]);
  });

  it("al recortar un texto largo, guarda entero el sello", () => {
    const largo = `${"palabra ".repeat(60)}[ABIERTO: el costo del gratis] y algo más.`;
    const [s] = armarSecciones([seccion("21", "Abiertas", largo)], REPO);
    const [p] = listarPendientes(s ? [s] : [], 120);
    expect(p?.texto).toContain("[ABIERTO: el costo del gratis]");
    expect(p?.texto.length).toBeLessThanOrEqual(120);
  });
});
