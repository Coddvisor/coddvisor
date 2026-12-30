// RF-TAL-63 (R56, T8): el número de la campana. La página no lo espera, y si no llega no se dice que no hay nada.
import { afterEach, describe, expect, it, vi } from "vitest";
import { alCambiarLasNovedades, operar, pedir } from "./cliente.ts";
import { type DelNumero, loQueDiceLaCampana, seguirElNumero } from "./numero-de-novedades.ts";

type Hacer = () => Promise<void>;
type Leido = Awaited<ReturnType<DelNumero["leer"]>>;
const cuantas = (n: number): Leido => ({ ok: true, estado: 200, datos: { cuantas: n } });
const FALLA: Leido = { ok: false, estado: 0, clave: "identidad.errores.sin_red" };

/** Un seguimiento con las lecturas en la mano: cada una responde cuando la prueba lo dice. */
function seguir() {
  const lecturas: ((r: Leido) => void)[] = [];
  const llegaron: number[] = [];
  let alVolver: Hacer | null = null;
  let alCambiar: Hacer | null = null;
  const dejar = seguirElNumero((n) => llegaron.push(n), {
    leer: () => new Promise((listo) => lecturas.push(listo)),
    alVolver: (h) => {
      alVolver = h;
      return () => {
        alVolver = null;
      };
    },
    alCambiar: (h) => {
      alCambiar = h;
      return () => {
        alCambiar = null;
      };
    },
  });
  const responde = async (cual: number, r: Leido) => {
    lecturas[cual]?.(r);
    await Promise.resolve();
    await Promise.resolve();
  };
  return {
    lecturas,
    llegaron,
    dejar,
    responde,
    volver: () => void alVolver?.(),
    cambiar: () => void alCambiar?.(),
    escucha: () => [alVolver, alCambiar].some(Boolean),
  };
}

describe("RF-TAL-63: lo que dice la campana", () => {
  it("RF-TAL-63: de 1 a 9 dice el número; pasadas las nueve, «9+», y su nombre también", () => {
    expect(loQueDiceLaCampana(1)).toEqual({ etiqueta: "Novedades, 1 pendiente", cifra: "1" });
    expect(loQueDiceLaCampana(9)).toEqual({ etiqueta: "Novedades, 9 pendientes", cifra: "9" });
    expect(loQueDiceLaCampana(10)).toEqual({
      etiqueta: "Novedades, más de 9 pendientes",
      cifra: "9+",
    });
  });

  it("RF-TAL-63: sin número o con cero, va sola y no dice que no hay nada", () => {
    for (const n of [null, 0]) expect(loQueDiceLaCampana(n)).toEqual({ etiqueta: "Novedades" });
  });
});

describe("RF-TAL-63, EX-20: cuándo se pide el número", () => {
  it("RF-TAL-63: al empezar, al volver y al cambiar algo; si falla, queda lo último que se supo", async () => {
    const s = seguir();
    expect(s.lecturas).toHaveLength(1);
    await s.responde(0, cuantas(2));
    s.volver();
    await s.responde(1, FALLA);
    s.cambiar();
    await s.responde(2, cuantas(1));
    expect(s.llegaron).toEqual([2, 1]);
  });

  it("RF-TAL-63: una respuesta vieja que llega tarde no pisa a la nueva", async () => {
    const s = seguir();
    s.cambiar();
    await s.responde(1, cuantas(0));
    await s.responde(0, cuantas(5));
    expect(s.llegaron).toEqual([0]);
  });

  it("RF-TAL-63: al cambiar quién mira, lo que estaba en camino no se muestra y nadie queda escuchando", async () => {
    const s = seguir();
    s.dejar();
    await s.responde(0, cuantas(7));
    expect(s.llegaron).toEqual([]);
    expect(s.escucha()).toBe(false);
  });

  it("RF-TAL-63: una respuesta que no es un número (un portal que contesta 200) no se muestra", async () => {
    const s = seguir();
    await s.responde(0, { ok: true, estado: 200, datos: null } as unknown as Leido);
    expect(s.llegaron).toEqual([]);
  });
});

describe("RF-TAL-63: qué guardar vuelve a pedir el número", () => {
  afterEach(() => vi.unstubAllGlobals());
  const responder = (estado: number) =>
    vi.stubGlobal("fetch", async () => new Response("{}", { status: estado }));

  it("RF-TAL-63: aceptar una entrevista, marcar vistas o guardar algo del negocio avisa; leer, fallar u otra cosa, no", async () => {
    const aviso = vi.fn();
    const dejar = alCambiarLasNovedades(aviso);
    responder(200);
    await operar("a", "/api/talento/entrevistas/1/aceptar", {});
    await pedir("/api/talento/mis-novedades/vistas", { metodo: "POST", cuerpo: {} });
    expect(aviso).toHaveBeenCalledTimes(2);
    await operar("n", "/api/talento/negocio/postulaciones/1/toques", {});
    await pedir("/api/talento/negocio/novedades/vistas", { metodo: "POST", cuerpo: {} });
    expect(aviso).toHaveBeenCalledTimes(4);
    aviso.mockClear();
    await pedir("/api/talento/mis-novedades/cuenta");
    await pedir("/api/talento/negocio/novedades/cuenta");
    await operar("b", "/api/talento/perfil", {});
    responder(500);
    await operar("c", "/api/talento/entrevistas/1/aceptar", {});
    dejar();
    responder(200);
    await operar("d", "/api/talento/entrevistas/1/aceptar", {});
    expect(aviso).not.toHaveBeenCalled();
  });
});
