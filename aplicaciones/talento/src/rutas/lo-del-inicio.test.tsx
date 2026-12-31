// Lo que dice el Inicio del negocio en cada caso (RF-TAL-58, R51), dibujado como HTML, sin navegador: los que el recorrido
// de inicio-del-negocio.e2e.ts no abre.
import type { InicioDelNegocio, PublicacionesDelMes } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/negocio";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, assert, beforeAll, describe, it, vi } from "vitest";

vi.mock("../enlaces.ts", () => {
  const Falso = ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  );
  return { BotonALaPagina: Falso, EnlaceALaPagina: Falso, EnlaceEnFraseALaPagina: Falso };
});
const { LoDelInicio } = await import("./lo-del-inicio.tsx");

const ZONA = "America/Lima";
const LOCAL = "0190a1b2-0000-7000-8000-000000000001";
const AVISO = {
  avisoId: "0190a1b2-0000-7000-8000-000000000002",
  puesto: "Caja",
  establecimientoId: LOCAL,
};
const NEGOCIO: MiNegocio = {
  id: "0190a1b2-0000-7000-8000-000000000003",
  nombre: "Bodega de Prueba",
  empresa: { identificadorTributario: null, paisCodigo: "PE" },
  locales: [{ id: LOCAL, nombre: "Principal", direccion: "Calle 1", distrito: "Comas" }],
};
type Revisa = NonNullable<InicioDelNegocio["revisa"]>;
const REVISA: Revisa = {
  esperan: 0,
  postularon: 0,
  avisoQueLleva: null,
  entrevistas: { dias: 7, cuantas: 0, proxima: null },
};
const VACIO: InicioDelNegocio = {
  zonaHoraria: ZONA,
  avisos: { hay: true, abiertos: 1 },
  revisa: REVISA,
  porResolver: { filas: [], total: 0 },
};
const dibujar = (
  inicio: Partial<InicioDelNegocio>,
  publica = true,
  uso: PublicacionesDelMes | null = null,
) =>
  renderToStaticMarkup(
    <LoDelInicio
      nombre="Rosa"
      negocio={NEGOCIO}
      publica={publica}
      inicio={{ ...VACIO, ...inicio }}
      uso={uso}
    />,
  );
const de = (clave: string, datos?: Record<string, string>) =>
  texto(`talento.inicio_del_negocio.${clave}`, datos);
const conFilas = (...filas: InicioDelNegocio["porResolver"]["filas"]) => ({
  porResolver: { filas, total: filas.length },
});

beforeAll(() => {
  vi.useFakeTimers({ now: new Date("2026-12-28T09:00:00-05:00") });
});
afterAll(() => {
  vi.useRealTimers();
});

describe("RF-TAL-58: la próxima entrevista", () => {
  const proxima = { iniciaEn: "2026-12-30T15:40:00-05:00", zonaHoraria: ZONA, primerNombre: null };
  const entrevistas = { dias: 1, cuantas: 1, proxima };

  it("RF-TAL-10: si el negocio no abrió esa postulación, dice cuándo y no de quién", () => {
    const h = dibujar({ revisa: { ...REVISA, entrevistas } });
    assert.include(h, de("proxima_sin_nombre", { cuando: "30/12/2026, 15:40" }));
    assert.include(h, de("entrevistas.una"));
    assert.notInclude(h, "15:40,");
  });

  it("RF-TAL-58: sin ningún aviso que contar, una entrevista acordada se dice igual", () => {
    const h = dibujar({
      avisos: { hay: false, abiertos: 0 },
      revisa: { ...REVISA, entrevistas },
    });
    assert.include(h, "30/12/2026, 15:40");
    assert.include(h, de("sin_avisos_titulo"));
  });
});

describe("RF-TAL-62, RF-TAL-51: «Ver planes» junto a lo que usó de su plan", () => {
  const uso = { plan: "talento.planes.gratis", usadas: 2, delMes: 3, vuelven: "2027-01-01" };
  const lograron = { revisa: { ...REVISA, postularon: 4 } };
  it("RF-TAL-62: dice cuántas usó y lleva a sus planes", () => {
    const h = dibujar(lograron, true, uso);
    assert.include(h, "usó 2 de 3 publicaciones de este mes");
    assert.include(h, 'href="/negocio/planes"');
  });
  it("RF-TAL-62: si el dato falla, o su plan no trae publicaciones, ni la frase ni el botón", () => {
    for (const nada of [null, { ...uso, delMes: 0 }]) {
      const h = dibujar(lograron, true, nada);
      assert.include(h, de("lograron"));
      assert.notInclude(h, "publicaciones de este mes");
      assert.notInclude(h, "/negocio/planes");
    }
  });
});

describe("RF-TAL-51: cuándo vence un aviso", () => {
  const vence = (diasParaVencer: number) =>
    dibujar(
      conFilas({
        tipo: "por_vencer",
        ...AVISO,
        diasParaVencer,
        venceEn: "2026-12-30T12:00:00-05:00",
        zonaHoraria: ZONA,
      }),
    );
  it("RF-TAL-51: hoy, mañana o en unos días, por el calendario de su local", () => {
    assert.include(vence(0), "Caja: vence hoy");
    assert.include(vence(1), "Caja: vence mañana");
    assert.include(vence(2), "Caja: vence en 2 días");
  });
});

describe("EX-31: no dice que está al día si queda algo por resolver", () => {
  it("RF-TAL-58: todos tienen respuesta, pero alguien escribió", () => {
    const h = dibujar(conFilas({ tipo: "escribieron", ...AVISO, cuantas: 1 }));
    assert.include(h, de("escribieron.una"));
    assert.notInclude(h, de("al_dia"));
    assert.notInclude(h, de("nada_por_resolver"));
    assert.include(dibujar({}), de("al_dia"), "control: sin nada, sí lo dice");
  });
});

describe("EX-14: sin nada que contar, cada quien lee lo que sí verá aquí", () => {
  const SIN = { hay: false, abiertos: 0 };
  it("RF-TAL-18: a quien solo publica no se le prometen postulantes", () => {
    const h = dibujar({ avisos: SIN, revisa: null });
    assert.include(h, de("sin_avisos_solo_publica"));
    assert.notInclude(h, "postula");
    assert.include(h, 'href="/avisos/nuevo"');
  });
  it("RF-TAL-18: a quien solo revisa no se le ofrece publicar", () => {
    const h = dibujar({ avisos: SIN }, false);
    assert.include(h, de("sin_avisos_sin_publicar"));
    assert.notInclude(h, "/avisos/nuevo");
  });
  it("RF-TAL-58: quien publica, sin ningún local activo, lee eso y no que le falta un papel", () => {
    const h = dibujar({ avisos: null, revisa: null });
    assert.include(h, de("sin_locales_titulo"));
    assert.notInclude(h, de("sin_papel_titulo"));
    assert.include(dibujar({ avisos: null, revisa: null }, false), de("sin_papel_titulo"));
  });
});
