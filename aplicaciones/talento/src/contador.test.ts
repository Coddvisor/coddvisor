// RF-TAL-24: el contador de visitas del navegador (R13, solicitud 4a, T21).
// Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo, fila O y
// decisión 2. Solo cuenta una página que se abre de verdad: una recarga,
// volver atrás o adelante, un navegador manejado por un programa y el panel
// del equipo no mandan nada. Nunca dice quién visita ni qué aviso: la página
// va por tipo. Y si mandar falla, la página sigue igual.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type Apertura,
  contarVisita,
  type EnrutadorQueSeCuenta,
  seguirLasVisitas,
  visitaDe,
} from "./contador.ts";

/** Una apertura de página común: la portada, abierta desde un enlace de Google. */
const apertura = (cambios: Partial<Apertura> = {}): Apertura => ({
  ruta: "/",
  busqueda: "",
  referente: "https://www.google.com/",
  navegacion: "nueva",
  automatizado: false,
  ...cambios,
});

describe("RF-TAL-24: «Para negocios» se cuenta como su tipo de página", () => {
  it("RF-TAL-24: /para-negocios es para_negocios", () => {
    expect(visitaDe(apertura({ ruta: "/para-negocios" }))?.pagina).toBe("para_negocios");
  });
});

describe("RF-TAL-29, RF-TAL-24: el CV a toques se cuenta como su tipo de página", () => {
  it("RF-TAL-29: /cv es cv, en cualquier pregunta; otra dirección que empieza igual, no", () => {
    expect(visitaDe(apertura({ ruta: "/cv" }))?.pagina).toBe("cv");
    expect(visitaDe(apertura({ ruta: "/cv", busqueda: "?paso=3" }))).toMatchObject({
      pagina: "cv",
      marca: null,
    });
    expect(visitaDe(apertura({ ruta: "/cvx" }))?.pagina).toBe("otra");
  });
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

  it("RF-TAL-31: la dirección que se lee se cuenta como «aviso», con la marca del cartel", () => {
    const v = visitaDe(
      apertura({ ruta: "/aviso/ayudante-los-olivos-ab23cd", busqueda: "?de=cartel" }),
    );
    expect(v).toMatchObject({ pagina: "aviso", marca: "cartel" });
    expect(JSON.stringify(v)).not.toContain("ab23cd");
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

describe("RF-TAL-24: la app de donde llega", () => {
  it("RF-TAL-24: la app de WhatsApp de Android (android-app://com.whatsapp/) no se pierde", () => {
    // El servidor la reconoce por su nombre (empleo.origen_de_visita, dominio
    // com.whatsapp; aplicaciones/servidor/pruebas/visitas.test.ts:102), pero
    // new URL(...).origin de android-app:// es "null" y el contador la manda
    // como null: el servidor la cuenta como «directo».
    const v = visitaDe(apertura({ referente: "android-app://com.whatsapp/" }));
    expect(v?.referente).not.toBeNull();
    expect(new URL(v?.referente ?? "x:").hostname).toBe("com.whatsapp");
  });
});

describe("RF-TAL-24: una redirección (REPLACE) no es otra apertura", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("RF-TAL-24: navigate({ replace: true }) no cuenta la página otra vez", async () => {
    vi.stubGlobal("performance", { getEntriesByType: () => [{ type: "navigate" }] });
    vi.stubGlobal("document", { referrer: "" });
    vi.stubGlobal("location", { href: "https://talento.example/avisos/nuevo" });
    vi.stubGlobal("navigator", { webdriver: false });
    vi.stubGlobal("requestAnimationFrame", (cb: () => void) => cb());

    const deHistoria: ((a: { action: { type: string } }) => void)[] = [];
    const resueltas: ((e: { toLocation: never }) => void)[] = [];
    const primera = {
      pathname: "/avisos/nuevo",
      searchStr: "",
      href: "/avisos/nuevo",
      state: { __TSR_key: "k1" },
    };
    const router = {
      state: { resolvedLocation: primera },
      history: {
        subscribe: (cb: (typeof deHistoria)[number]) => {
          deHistoria.push(cb);
          return () => {};
        },
      },
      subscribe: (_: "onResolved", cb: (typeof resueltas)[number]) => {
        resueltas.push(cb);
        return () => {};
      },
    } as unknown as EnrutadorQueSeCuenta;

    const enviadas: unknown[] = [];
    seguirLasVisitas(router, (v) => enviadas.push(v));
    // Guardar un aviso nuevo (editar-aviso.tsx:269): navigate con replace.
    // @tanstack/history le da una __TSR_key nueva a cada REPLACE.
    for (const cb of deHistoria) cb({ action: { type: "REPLACE" } });
    for (const cb of resueltas)
      cb({
        toLocation: {
          pathname: "/avisos/0193f7a2-0000-7000-8000-000000000001",
          searchStr: "?guardado=true",
          href: "/avisos/0193f7a2-0000-7000-8000-000000000001?guardado=true",
          state: { __TSR_key: "k2" },
        } as never,
      });
    await new Promise((r) => setTimeout(r, 0));

    // Una redirección es la misma apertura que la redirigió: se manda una.
    expect(enviadas).toHaveLength(1);
  });
});
