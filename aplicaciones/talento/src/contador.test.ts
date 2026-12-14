// RF-TAL-24: el contador de visitas del navegador (R13, solicitud 4a, T21).
// Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo, fila O y
// decisión 2. Solo cuenta una página que se abre de verdad: una recarga,
// volver atrás o adelante, un navegador manejado por un programa y el panel
// del equipo no mandan nada. Nunca dice quién visita ni qué aviso: la página
// va por tipo. Y si mandar falla, la página sigue igual.
import { describe, expect, it } from "vitest";
import { type Apertura, contarVisita, visitaDe } from "./contador.ts";

/** Una apertura de página común: la portada, abierta desde un enlace de Google. */
const apertura = (cambios: Partial<Apertura> = {}): Apertura => ({
  ruta: "/",
  busqueda: "",
  referente: "https://www.google.com/",
  navegacion: "nueva",
  automatizado: false,
  ...cambios,
});

describe("RF-TAL-24: qué apertura se cuenta", () => {
  it("RF-TAL-24: una página que se abre se cuenta por su tipo, con de dónde llegó", () => {
    expect(visitaDe(apertura())).toEqual({
      pagina: "portada",
      referente: "https://www.google.com",
      marca: null,
    });
  });

  it("RF-TAL-24: un aviso se cuenta como «aviso», sin decir cuál", () => {
    const v = visitaDe(apertura({ ruta: "/trabajos/0193f7a2-0000-7000-8000-000000000001" }));
    expect(v?.pagina).toBe("aviso");
    expect(JSON.stringify(v)).not.toContain("0193f7a2");
  });

  it("RF-TAL-24: de dónde llegó va sin su camino ni su búsqueda: solo el sitio", () => {
    const v = visitaDe(
      apertura({ referente: "https://www.google.com/search?q=rosa+quispe+cocinera" }),
    );
    expect(v?.referente).toBe("https://www.google.com");
    expect(visitaDe(apertura({ referente: "no es una dirección" }))?.referente).toBeNull();
  });

  it("RF-TAL-24: la marca del enlace (?de=cartel) va con la visita", () => {
    expect(visitaDe(apertura({ busqueda: "?de=cartel" }))?.marca).toBe("cartel");
  });

  it("RF-TAL-24: una recarga no se cuenta", () => {
    expect(visitaDe(apertura({ navegacion: "recarga" }))).toBeNull();
  });

  it("RF-TAL-24: volver atrás o adelante no se cuenta", () => {
    expect(visitaDe(apertura({ navegacion: "atras_o_adelante" }))).toBeNull();
  });

  it("RF-TAL-24: un navegador manejado por un programa no se cuenta", () => {
    expect(visitaDe(apertura({ automatizado: true }))).toBeNull();
  });

  it("RF-TAL-24: el panel del equipo no se cuenta", () => {
    expect(visitaDe(apertura({ ruta: "/equipo" }))).toBeNull();
    expect(visitaDe(apertura({ ruta: "/equipo/0193f7a2-0000-7000-8000-000000000001" }))).toBeNull();
    // El enrutador no distingue mayúsculas: /Equipo también es el panel.
    expect(visitaDe(apertura({ ruta: "/Equipo" }))).toBeNull();
  });
});

describe("RF-TAL-24: si contar falla, la página no cambia", () => {
  it("RF-TAL-24: un envío que falla al salir no lanza nada", () => {
    expect(() =>
      contarVisita(apertura(), () => {
        throw new Error("sin red");
      }),
    ).not.toThrow();
  });

  it("RF-TAL-24: un envío que se rechaza después tampoco deja un error suelto", async () => {
    let rechazo: Promise<unknown> | undefined;
    contarVisita(apertura(), () => {
      rechazo = Promise.reject(new Error("el servidor no respondió"));
      return rechazo;
    });
    // Si el rechazo quedara suelto, Vitest fallaría por «unhandled rejection».
    await expect(rechazo).rejects.toThrow();
  });

  it("RF-TAL-24: lo que no se cuenta no se manda", () => {
    const enviadas: unknown[] = [];
    contarVisita(apertura({ navegacion: "recarga" }), (v) => {
      enviadas.push(v);
    });
    expect(enviadas).toEqual([]);
  });
});
