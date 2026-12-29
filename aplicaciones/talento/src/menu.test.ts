// EX-26 (R12, solicitud 3, T29): cada ruta dice su lado, su pestaña y su ancho, y de ahí sale el menú del
// Marco. Una prueba recorre TODAS las rutas del enrutador y frena la que no declara los tres: sin eso, una
// página nueva aparecería sin menú, o con dos pestañas marcadas, y nadie lo notaría hasta abrirla.
import { describe, expect, it } from "vitest";
import { DONDE } from "../pruebas-e2e/rutas-por-quien.ts";
import { router } from "./enrutador.ts";
import {
  ANCHOS,
  type ClaveDePestana,
  type DatosDeLaRuta,
  faltasDeLaRuta,
  LADOS,
  type Lado,
  menuDeLaRuta,
  PESTANAS,
  type Quien,
  RUTAS_SIN_CUENTA,
  VISITA,
} from "./menu.ts";

const persona: Quien = { ...VISITA, entro: true };
const revisora: Quien = { ...persona, revisaAvisos: true };
const deCifras: Quien = { ...persona, veCifras: true };
const duena: Quien = {
  entro: true,
  tieneNegocio: true,
  veSuEquipo: true,
  revisaPostulantes: true,
  publica: true,
  revisaAvisos: false,
  veCifras: false,
};
const encargada: Quien = {
  entro: true,
  tieneNegocio: true,
  veSuEquipo: false,
  revisaPostulantes: true,
  publica: false,
  revisaAvisos: false,
  veCifras: false,
};

const rutas = Object.values(router.routesById);

/** Lo que una ruta declara en su `staticData`. */
const declarado = (ruta: (typeof rutas)[number]) => ruta.options.staticData;

describe("RF-TAL-19, EX-26: cada ruta declara su lado, su pestaña y su ancho", () => {
  it("RF-TAL-19, EX-26: el enrutador tiene las rutas de la web, con la raíz", () => {
    const caminos = rutas.map((r) => r.fullPath);
    for (const camino of ["/", "/entrar", "/cuenta", "/avisos", "/mis-postulaciones", "/equipo"])
      expect(caminos).toContain(camino);
    expect(rutas.length).toBeGreaterThanOrEqual(18);
  });

  it("RF-TAL-19, EX-26: todas las rutas declaran los tres, y ninguna está de más", () => {
    const faltas = rutas.flatMap((r) =>
      faltasDeLaRuta(declarado(r)).map((falta) => `${r.id}: ${falta}`),
    );
    expect(faltas).toEqual([]);
  });

  it("RF-TAL-19, EX-26, control: una ruta que no declara los tres se frena, y dice cuál falta", () => {
    expect(faltasDeLaRuta(undefined)).toHaveLength(3);
    expect(faltasDeLaRuta({ lado: "persona" })).toEqual([
      expect.stringContaining("pestana"),
      expect.stringContaining("ancho"),
    ]);
    expect(faltasDeLaRuta({ lado: "persona", pestana: null, ancho: "ancha" })).toEqual([]);
    // La portada es opcional; si la hay, la página la pone con sus datos y aquí solo dice que la pone (R36).
    const conPortada = { lado: "persona", pestana: "avisos", ancho: "ancha" } as const;
    expect(faltasDeLaRuta({ ...conPortada, portada: true })).toEqual([]);
    // Ni las claves de antes, ni un «no» escrito: sin portada no se dice nada.
    for (const portada of [{ titulo: "talento.inicio.titulo" }, "alta", false])
      expect(faltasDeLaRuta({ ...conPortada, portada })).toEqual([
        expect.stringContaining("portada"),
      ]);
    // Con portada, la página es la ancha (EX-33): en otra, el contenido no empezaría donde la firma.
    for (const ancho of ["angosta", "entrar", "columna"])
      expect(faltasDeLaRuta({ ...conPortada, ancho, portada: true })).toEqual([
        expect.stringContaining("ancho"),
      ]);
    // Un lado que no existe, y un ancho que Pagina no tiene.
    expect(faltasDeLaRuta({ lado: "visita", pestana: null, ancho: "ancha" })).toHaveLength(1);
    expect(faltasDeLaRuta({ lado: "persona", pestana: null, ancho: "enorme" })).toHaveLength(1);
  });

  /**
   * Las rutas que dicen que ponen su portada y no la ponen, o que la ponen sin decirlo. Se mira el código
   * de su componente: llama a Encabezado con `portada`, o a una pieza que se llama «Portada…». Si una ruta
   * va dentro de otra, la portada la pone la madre. Que se pinte bien lo mide marco-en-todas-las-rutas.e2e.ts.
   */
  interface RutaConPortada {
    readonly id: string;
    readonly parentRoute?: unknown;
    readonly options: { readonly staticData?: { portada?: unknown }; readonly component?: unknown };
  }
  const pinta = (r: RutaConPortada) =>
    /\bPortada[A-Z]\w*|\bEncabezado\b[^;]*?\bportada:/.test(String(r.options.component ?? ""));
  const conMadres = (r: RutaConPortada): RutaConPortada[] => {
    const madre = r.parentRoute as RutaConPortada | undefined;
    return madre ? [r, ...conMadres(madre)] : [r];
  };
  const faltasDePortada = (las: readonly RutaConPortada[]) =>
    las.flatMap((r) => {
      const dice = r.options.staticData?.portada === true;
      if (dice && !conMadres(r).some((m) => m.options.staticData?.portada === true && pinta(m)))
        return [`${r.id}: dice que pone su portada y no la pone`];
      return !dice && pinta(r) ? [`${r.id}: pone una portada y no lo dice (portada: true)`] : [];
    });

  it("RF-TAL-19, EX-26: la página que dice que pone su portada la pone, y la que la pone lo dice", () => {
    expect(faltasDePortada(rutas as unknown as RutaConPortada[])).toEqual([]);
    const conPortada = rutas.filter((r) => declarado(r)?.portada).map((r) => r.id);
    expect(conPortada.length).toBeGreaterThan(0);
  });

  it("RF-TAL-19, EX-26, control: una ruta que olvida su portada, y una que no la declara, se frenan con su nombre", () => {
    const PortadaDePrueba = () => null;
    const conPortada = () => PortadaDePrueba();
    const sinPortada = () => null;
    const madre = {
      id: "madre",
      options: { staticData: { portada: true }, component: conPortada },
    };
    expect(faltasDePortada([madre])).toEqual([]);
    expect(
      faltasDePortada([
        {
          id: "hija",
          parentRoute: madre,
          options: { staticData: { portada: true }, component: sinPortada },
        },
      ]),
    ).toEqual([]);
    expect(
      faltasDePortada([
        { id: "olvida", options: { staticData: { portada: true }, component: sinPortada } },
        { id: "calla", options: { staticData: {}, component: conPortada } },
      ]),
    ).toEqual([expect.stringContaining("olvida"), expect.stringContaining("calla")]);
  });

  it("RF-TAL-19, EX-26: la pestaña de una ruta es de su lado, y lo que no es de ningún lado no la tiene", () => {
    const mal = rutas.flatMap((r) => {
      const d = declarado(r);
      if (!d?.pestana) return [];
      const suya = PESTANAS[d.pestana];
      return d.lado === suya.lado ? [] : [`${r.id}: ${d.pestana} es del lado ${suya.lado}`];
    });
    expect(mal).toEqual([]);
    const sinLado = rutas.filter((r) => declarado(r)?.lado === "ninguno" && declarado(r)?.pestana);
    expect(sinLado.map((r) => r.id)).toEqual([]);
  });

  it("RF-TAL-19, EX-26: los anchos y los lados que se declaran son los de la lista cerrada", () => {
    expect([...ANCHOS].sort()).toEqual(["ancha", "angosta", "columna", "entrar"]);
    expect([...LADOS].sort()).toEqual(["equipo", "negocio", "ninguno", "persona"]);
  });

  it("RF-TAL-19, EX-26: las páginas de cada lado llevan a su pestaña, y las que no tienen fila no marcan ninguna", () => {
    const de = (camino: string) => {
      const r = rutas.find((x) => x.id !== "__root__" && x.fullPath === camino);
      if (!r) throw new Error(`No hay ruta ${camino}`);
      return declarado(r);
    };
    expect(de("/")).toMatchObject({ lado: "persona", pestana: "avisos", portada: true });
    expect(de("/trabajos/$id")).toMatchObject({ lado: "persona", pestana: "avisos" });
    expect(de("/aviso/$direccion")).toMatchObject({ lado: "persona", pestana: "avisos" });
    expect(de("/mis-postulaciones/$id")).toMatchObject({
      lado: "persona",
      pestana: "mis_postulaciones",
    });
    // Mi perfil es de quien busca trabajo, pero no tiene fila en el menú.
    expect(de("/perfil")).toMatchObject({ lado: "persona", pestana: null });
    // Mi cuenta, Abrir su negocio, la invitación y Entrar no son de ningún lado.
    for (const camino of ["/cuenta", "/abrir-negocio", "/corregir-ruc", "/invitacion", "/entrar"])
      expect(de(camino)).toMatchObject({ lado: "ninguno", pestana: null });
    // Publicar y cambiar un aviso son parte de Mis avisos.
    for (const camino of ["/avisos", "/avisos/nuevo", "/avisos/$id"])
      expect(de(camino)).toMatchObject({ lado: "negocio", pestana: "mis_avisos" });
    // Postulantes tiene la suya desde R41 (RF-TAL-49), de cualquier aviso y con una ficha abierta.
    for (const camino of [
      "/postulantes",
      "/avisos/$id/postulaciones",
      "/avisos/$id/postulaciones/$postulacion",
      "/postulaciones/$id",
    ])
      expect(de(camino)).toMatchObject({ lado: "negocio", pestana: "postulantes" });
    expect(de("/negocio/equipo")).toMatchObject({ lado: "negocio", pestana: "su_equipo" });
    // Mi negocio va en el menú de la cuenta, no en las pestañas (R46).
    expect(de("/negocio")).toMatchObject({ lado: "negocio", pestana: null });
    for (const camino of ["/equipo", "/equipo/$id", "/equipo/ficha/$id"])
      expect(de(camino)).toMatchObject({ lado: "equipo", pestana: "revision" });
    expect(de("/equipo/cifras")).toMatchObject({ lado: "equipo", pestana: "cifras" });
  });

  it("EX-20: solo la portada se ve sin esperar la cuenta, y lo dicen también las rutas que van dentro de ella", () => {
    const sinEsperar = rutas.filter((r) => declarado(r)?.sinEsperarLaCuenta).map((r) => r.fullPath);
    expect(new Set(sinEsperar)).toEqual(new Set(["/"]));
    // La hoja de la portada es la que se mira al cargar: si ella no lo dijera, la raíz esperaría.
    const hoja = rutas.find((r) => r.id !== "__root__" && r.to === "/" && !r.children);
    expect(declarado(hoja as (typeof rutas)[number])).toMatchObject({ sinEsperarLaCuenta: true });
  });

  it("EX-08, EX-26: Entrar va en la página de entrar; «Para negocios» tiene su fila y también (R12, T43 y T44)", () => {
    const de = (camino: string) =>
      rutas.find((x) => x.id !== "__root__" && x.fullPath === camino)?.options.staticData;
    expect(de("/entrar")).toMatchObject({ ancho: "entrar", pestana: null });
    expect(de("/para-negocios")).toMatchObject({
      lado: "persona",
      pestana: "para_negocios",
      ancho: "entrar",
    });
  });

  it("EX-08: Mi cuenta va en una columna del ancho de la de entrar, como su par en la maqueta (antes, R12 T58, en la angosta)", () => {
    const de = (camino: string) =>
      rutas.find((x) => x.id !== "__root__" && x.fullPath === camino)?.options.staticData;
    expect(de("/cuenta")).toMatchObject({ ancho: "entrar" });
  });

  it("EX-08, EX-33: Registre su negocio va en la página ancha, con su portada (antes, R36 T12, en una de 1024 px)", () => {
    const suya = rutas.find((x) => x.id !== "__root__" && x.fullPath === "/abrir-negocio");
    expect(suya?.options.staticData).toMatchObject({ ancho: "ancha", portada: true });
  });

  it("EX-08: Mi perfil va en la página ancha, con sus dos columnas (R12, T57)", () => {
    const de = (camino: string) =>
      rutas.find((x) => x.id !== "__root__" && x.fullPath === camino)?.options.staticData;
    expect(de("/perfil")).toMatchObject({ ancho: "ancha" });
  });
});

describe("RF-TAL-27: cada pantalla con cuenta baja en su propio archivo, al abrirla (R25)", () => {
  interface RutaConPantalla {
    readonly id: string;
    readonly fullPath: string;
    readonly options: { readonly component?: unknown };
  }
  /** Las rutas con cuenta cuya pantalla llegaría con la primera bajada: su componente no sabe bajar nada. */
  const sinSuPantallaAparte = (las: readonly RutaConPantalla[]) =>
    las
      .filter((r) => r.id !== "__root__" && r.options.component !== undefined)
      .filter((r) => !(RUTAS_SIN_CUENTA as readonly string[]).includes(r.fullPath))
      .filter((r) => typeof (r.options.component as { preload?: unknown }).preload !== "function")
      .map((r) => `${r.id}: su pantalla va en su propio archivo (archivo-aparte.ts)`);

  it("RF-TAL-27: toda ruta que no se abre sin cuenta tiene su pantalla aparte", () => {
    expect(sinSuPantallaAparte(rutas as unknown as RutaConPantalla[])).toEqual([]);
  });

  it("RF-TAL-27, control: una pantalla nueva dentro de la primera bajada se frena, y dice cuál", () => {
    const pantalla = () => null;
    const aparte = Object.assign(() => null, { preload: async () => {} });
    expect(
      sinSuPantallaAparte([
        { id: "/nueva", fullPath: "/nueva", options: { component: pantalla } },
        { id: "/aparte", fullPath: "/aparte", options: { component: aparte } },
        // Solo lleva a otra: no tiene pantalla.
        { id: "/de-antes", fullPath: "/de-antes", options: {} },
        { id: "/entrar", fullPath: "/entrar", options: { component: pantalla } },
      ]),
    ).toEqual([expect.stringContaining("/nueva")]);
  });

  it("RF-TAL-27: las que se abren sin cuenta son las que mira una visita, y todas existen", () => {
    const deLaVisita = Object.keys(DONDE).filter((c) => DONDE[c]?.quien.includes("visita"));
    expect([...RUTAS_SIN_CUENTA].sort()).toEqual(deLaVisita.sort());
  });
});

describe("RF-TAL-19, EX-26: el menú sale del lado de la ruta y de quien entró", () => {
  const ruta = (lado: Lado, pestana: ClaveDePestana | null = null): DatosDeLaRuta => ({
    lado,
    pestana,
    ancho: "columna",
  });
  const hrefs = (m: ReturnType<typeof menuDeLaRuta>) => m.pestanas.map((p) => p.href);

  it("RF-TAL-19, EX-26: la visita ve Avisos y la acción «Entrar», también en las páginas del negocio", () => {
    for (const lado of ["persona", "ninguno", "negocio", "equipo"] as const) {
      const m = menuDeLaRuta(ruta(lado), VISITA);
      expect(m.lado, lado).toBe("persona");
      expect(hrefs(m), lado).toEqual(["/", "/para-negocios"]);
      expect(m.accion?.href, lado).toBe("/entrar");
    }
  });

  it("RF-TAL-19, EX-26: quien busca trabajo ve Avisos y Mis postulaciones, sin acción", () => {
    const m = menuDeLaRuta(ruta("persona"), persona);
    expect(hrefs(m)).toEqual(["/", "/mis-postulaciones"]);
    expect(m.accion).toBeNull();
    // Una página que no es de ningún lado muestra el lado de quien busca trabajo.
    expect(hrefs(menuDeLaRuta(ruta("ninguno"), persona))).toEqual(["/", "/mis-postulaciones"]);
  });

  it("RF-TAL-19, EX-26: el negocio ve Mis avisos y, si su papel lo deja, Postulantes, Su equipo y «Publicar»", () => {
    const d = menuDeLaRuta(ruta("negocio"), duena);
    expect(d.lado).toBe("negocio");
    expect(hrefs(d)).toEqual(["/avisos", "/postulantes", "/negocio/equipo"]);
    expect(d.accion?.href).toBe("/avisos/nuevo");
    const e = menuDeLaRuta(ruta("negocio"), encargada);
    expect(hrefs(e)).toEqual(["/avisos", "/postulantes"]);
    expect(e.accion).toBeNull();
    // Quien no revisa postulantes no ve la fila (RF-TAL-49).
    const soloPublica = menuDeLaRuta(ruta("negocio"), { ...encargada, revisaPostulantes: false });
    expect(hrefs(soloPublica)).toEqual(["/avisos"]);
  });

  it("RF-TAL-19, EX-26: una cuenta con negocio ve el menú del lado donde está", () => {
    expect(hrefs(menuDeLaRuta(ruta("persona"), duena))).toEqual(["/", "/mis-postulaciones"]);
    expect(hrefs(menuDeLaRuta(ruta("ninguno"), duena))).toEqual(["/", "/mis-postulaciones"]);
    expect(hrefs(menuDeLaRuta(ruta("negocio"), duena))).toEqual([
      "/avisos",
      "/postulantes",
      "/negocio/equipo",
    ]);
  });

  it("RF-TAL-19, EX-26: quien no tiene negocio no ve el menú del negocio, y solo quien revisa avisos ve el del equipo", () => {
    expect(menuDeLaRuta(ruta("negocio"), persona).lado).toBe("persona");
    expect(menuDeLaRuta(ruta("equipo"), VISITA).lado).toBe("persona");
    // Ni entrar ni ser del equipo basta: sin la parte «cola», /equipo deja el menú de quien busca trabajo.
    const fuera = menuDeLaRuta(ruta("equipo"), persona);
    expect(fuera.lado).toBe("persona");
    expect(hrefs(fuera)).not.toContain("/equipo");
    expect(hrefs(menuDeLaRuta(ruta("equipo"), revisora))).toEqual(["/equipo"]);
    // Cada quien del equipo ve solo las filas de su rol (RF-TAL-25).
    expect(hrefs(menuDeLaRuta(ruta("equipo"), deCifras))).toEqual(["/equipo/cifras"]);
    expect(hrefs(menuDeLaRuta(ruta("equipo"), { ...revisora, veCifras: true }))).toEqual([
      "/equipo/cifras",
      "/equipo",
    ]);
  });

  it("RF-TAL-19, EX-26: marca una sola pestaña, la de la ruta, y ninguna si la página no tiene fila", () => {
    const marcadas = (m: ReturnType<typeof menuDeLaRuta>) =>
      m.pestanas.filter((p) => p.marcada).map((p) => p.href);
    expect(marcadas(menuDeLaRuta(ruta("persona", "avisos"), persona))).toEqual(["/"]);
    expect(marcadas(menuDeLaRuta(ruta("persona", "mis_postulaciones"), persona))).toEqual([
      "/mis-postulaciones",
    ]);
    expect(marcadas(menuDeLaRuta(ruta("persona"), persona))).toEqual([]);
    expect(marcadas(menuDeLaRuta(ruta("negocio", "su_equipo"), duena))).toEqual([
      "/negocio/equipo",
    ]);
    // Si la ruta es de un lado que esta cuenta no ve, la pestaña de ese lado no se marca en el otro.
    expect(marcadas(menuDeLaRuta(ruta("negocio", "mis_avisos"), persona))).toEqual([]);
    // Su equipo no se ve sin el papel: la ruta no marca nada.
    expect(marcadas(menuDeLaRuta(ruta("negocio", "su_equipo"), encargada))).toEqual([]);
  });

  it("RF-TAL-19, EX-26: el menú de la cuenta lleva al otro lado: «Ir a mi negocio» o «Buscar trabajo»", () => {
    const otros = (lado: Lado, quien: Quien) =>
      menuDeLaRuta(ruta(lado), quien).otrosLados.map((o) => [o.texto, o.href]);
    // Quien tiene negocio, en las páginas de quien busca trabajo y en las que no son de nadie, va al negocio.
    for (const lado of ["persona", "ninguno"] as const)
      expect(otros(lado, duena)).toEqual([["talento.menu.ir_a_mi_negocio", "/avisos"]]);
    // En las del negocio, a Mi negocio (R46) y a buscar trabajo.
    const delNegocio = [
      ["talento.negocio.titulo", "/negocio"],
      ["talento.menu.buscar_trabajo", "/"],
    ];
    expect(otros("negocio", duena)).toEqual(delNegocio);
    expect(otros("negocio", encargada)).toEqual(delNegocio);
    // Sin negocio, o sin haber entrado, no hay otro lado.
    expect(otros("persona", persona)).toEqual([]);
    expect(otros("negocio", persona)).toEqual([]);
    expect(otros("persona", VISITA)).toEqual([]);
    // El equipo de Coddvisor también puede ir a buscar trabajo, y a su negocio si lo tiene.
    expect(otros("equipo", revisora)).toEqual([["talento.menu.buscar_trabajo", "/"]]);
    expect(otros("equipo", { ...duena, revisaAvisos: true })).toEqual([
      ["talento.menu.buscar_trabajo", "/"],
      ["talento.menu.ir_a_mi_negocio", "/avisos"],
    ]);
  });

  it("EX-20, EX-26: mientras no se sabe quién mira, el menú solo dice lo que vale para todos, y guarda los otros lugares", () => {
    const m = menuDeLaRuta(ruta("persona", "avisos"), null);
    expect(hrefs(m)).toEqual(["/"]);
    expect(m.pestanas[0]?.marcada).toBe(true);
    // Ni «Entrar» ni la cuenta: cualquiera de los dos podría ser falso.
    expect(m.accion).toBeNull();
    expect(m.otrosLados).toEqual([]);
    // Los lugares de la barra del teléfono son los mismos al llegar la cuenta, haya entrado o no: nada salta.
    const lugares = (de: Quien) => {
      const despues = menuDeLaRuta(ruta("persona", "avisos"), de);
      return despues.pestanas.length + 1;
    };
    for (const quien of [VISITA, persona, duena, revisora])
      expect(m.pestanas.length + m.porLlegar).toBe(lugares(quien));
    // Al saberse quién mira, ya no falta nada.
    for (const quien of [VISITA, persona, duena])
      expect(menuDeLaRuta(ruta("persona", "avisos"), quien).porLlegar).toBe(0);
  });

  it("RF-TAL-19, EX-26: si la cuenta no responde, el menú es el de la visita, con «Entrar» y sin otro lado", () => {
    const m = menuDeLaRuta(ruta("negocio", "mis_avisos"), VISITA);
    expect(m.lado).toBe("persona");
    expect(m.accion).toEqual({ href: "/entrar", texto: "talento.menu.entrar", icono: "entrar" });
    expect(m.otrosLados).toEqual([]);
  });
});
