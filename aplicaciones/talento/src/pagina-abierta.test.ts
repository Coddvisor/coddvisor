// WCAG 2.4.2 y 2.4.3 (RF-TAL-19): cada página de la web se llama como su título,
// y al cambiar de página el foco va a él, para que el lector de pantalla diga
// dónde quedó la persona. El título que la puerta pegó para un aviso compartido
// (RF-TAL-31) no se pisa.
import { afterEach, describe, expect, it, vi } from "vitest";
import { type EnrutadorQueSeSigue, seguirLaPagina } from "./pagina-abierta.ts";

const MARCA = "Coddvisor Talento";

/** Un documento de mentira: un título, un #contenido con su h1 y lo que tiene el foco. */
function documento(tituloInicial = MARCA) {
  const d = {
    title: tituloInicial,
    activeElement: null as unknown,
    h1: null as string | null,
    enfocados: [] as string[],
    dentro: [] as unknown[],
    dialogo: false,
  };
  const contenido = {
    querySelector: (s: string) => {
      if (s !== "h1" || d.h1 === null) return null;
      const texto = d.h1;
      return {
        textContent: texto,
        setAttribute: () => {},
        focus: () => d.enfocados.push(texto),
      };
    },
    contains: (e: unknown) => d.dentro.includes(e),
    focus: () => d.enfocados.push("#contenido"),
    setAttribute: () => {},
  };
  vi.stubGlobal("document", {
    get title() {
      return d.title;
    },
    set title(v: string) {
      d.title = v;
    },
    get activeElement() {
      return d.activeElement;
    },
    getElementById: (id: string) => (id === "contenido" ? contenido : null),
    querySelector: () => (d.dialogo ? {} : null),
  });
  return d;
}

/** Un enrutador de mentira: `abrir` pinta una ruta, como `onRendered`. */
function enrutador() {
  let avisar: (e: { toLocation: { pathname: string } }) => void = () => {};
  const router: EnrutadorQueSeSigue = {
    subscribe: (_, cb) => {
      avisar = cb;
      return () => {};
    },
  };
  return { router, abrir: (pathname: string) => avisar({ toLocation: { pathname } }) };
}

describe("RF-TAL-19: el título y el foco de cada página", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("RF-TAL-19: la pestaña dice el nombre de la página y la marca, sin mover el foco al cargar", () => {
    const d = documento();
    const { router, abrir } = enrutador();
    seguirLaPagina(router);
    d.h1 = "Mis avisos";
    abrir("/avisos");
    expect(d.title).toBe("Mis avisos, en Coddvisor Talento");
    expect(d.enfocados).toEqual([]);
  });

  it("RF-TAL-19: al cambiar de página, el título cambia y el foco va a su encabezado", () => {
    const d = documento();
    const { router, abrir } = enrutador();
    seguirLaPagina(router);
    d.h1 = "Trabajo cerca de su casa";
    abrir("/");
    d.h1 = "Ayudante de panadería";
    abrir("/aviso/ayudante-de-panaderia-1");
    expect(d.title).toBe("Ayudante de panadería, en Coddvisor Talento");
    expect(d.enfocados).toEqual(["Ayudante de panadería"]);
  });

  it("RF-TAL-19, EX-20: una página que todavía espera saber quién mira se nombra, y toma el foco, cuando muestra su título", async () => {
    const d = documento();
    const { router, abrir } = enrutador();
    let mostrarse = () => {};
    let falta: Promise<void> | null = null;
    seguirLaPagina(router, () => falta);
    d.h1 = "Trabajo cerca de su casa";
    abrir("/");
    falta = new Promise((listo) => {
      mostrarse = listo;
    });
    d.h1 = null;
    abrir("/aviso/ayudante-de-panaderia-1");
    expect(d.enfocados).toEqual([]);
    d.h1 = "Ayudante de panadería";
    mostrarse();
    await vi.waitFor(() => expect(d.title).toBe("Ayudante de panadería, en Coddvisor Talento"));
    expect(d.enfocados).toEqual(["Ayudante de panadería"]);
  });

  it("RF-TAL-19, EX-20: si la persona se fue antes de que se mostrara, la página que esperaba no nombra ni toma el foco de la otra", async () => {
    const d = documento();
    const { router, abrir } = enrutador();
    let falta: Promise<void> | null = Promise.resolve();
    seguirLaPagina(router, () => falta);
    abrir("/aviso/ayudante-de-panaderia-1");
    falta = null;
    d.h1 = "Para negocios";
    abrir("/para-negocios");
    d.h1 = "Otro título";
    await new Promise((r) => setTimeout(r, 20));
    expect(d.title).toBe("Para negocios, en Coddvisor Talento");
    expect(d.enfocados).toEqual(["Para negocios"]);
  });

  it("RF-TAL-19: el inicio se llama como la marca", () => {
    const d = documento();
    const { router, abrir } = enrutador();
    seguirLaPagina(router);
    d.h1 = "Encuentre gente para su negocio, cerca de su local.";
    abrir("/");
    expect(d.title).toBe(MARCA);
  });

  it("RF-TAL-19: un título que ya dice la marca no la repite", () => {
    const d = documento();
    const { router, abrir } = enrutador();
    seguirLaPagina(router);
    d.h1 = "Entre a Coddvisor Talento";
    abrir("/entrar");
    expect(d.title).toBe("Entre a Coddvisor Talento");
  });

  it("RF-TAL-31: el título que pegó la puerta se respeta, también al volver a ese aviso", () => {
    const d = documento("Se necesita personal, en Coddvisor Talento");
    const { router, abrir } = enrutador();
    seguirLaPagina(router);
    d.h1 = "Cocinera, llame al 999";
    abrir("/aviso/uno");
    expect(d.title).toBe("Se necesita personal, en Coddvisor Talento");
    d.h1 = "Mi perfil";
    abrir("/perfil");
    expect(d.title).toBe("Mi perfil, en Coddvisor Talento");
    d.h1 = "Cocinera, llame al 999";
    abrir("/aviso/uno");
    expect(d.title).toBe("Se necesita personal, en Coddvisor Talento");
  });

  it("RF-TAL-19: releer la misma página actualiza el título y no roba el foco", () => {
    const d = documento();
    const { router, abrir } = enrutador();
    seguirLaPagina(router);
    d.h1 = "Quienes postulan";
    abrir("/postulaciones/1");
    d.h1 = "Cocinera";
    abrir("/postulaciones/1");
    expect(d.title).toBe("Cocinera, en Coddvisor Talento");
    expect(d.enfocados).toEqual([]);
  });

  it("RF-TAL-19: si la página ya puso el foco dentro, o hay un diálogo abierto, se respeta", () => {
    const d = documento();
    const { router, abrir } = enrutador();
    seguirLaPagina(router);
    abrir("/");
    const campo = {};
    d.h1 = "Mi perfil";
    d.activeElement = campo;
    d.dentro = [campo];
    abrir("/perfil");
    d.dentro = [];
    d.dialogo = true;
    d.h1 = "Mi cuenta";
    abrir("/cuenta");
    expect(d.enfocados).toEqual([]);
  });

  it("RF-TAL-19: una página sin encabezado lleva el foco al contenido y se llama como la marca", () => {
    const d = documento();
    const { router, abrir } = enrutador();
    seguirLaPagina(router);
    abrir("/");
    d.h1 = null;
    abrir("/algo");
    expect(d.title).toBe(MARCA);
    expect(d.enfocados).toEqual(["#contenido"]);
  });
});
