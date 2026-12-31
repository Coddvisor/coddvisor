// Dos pestañas de Talento (R24, decisión 4; RNF-SEG-01, EX-12): la sesión es de
// la computadora, no de la pestaña. Si una pestaña dice que está en un negocio y
// la sesión está en otro, lo que intente no se guarda en el que no corresponde.
// Lo de la persona, lo público y lo que no dice quién es siguen como siempre.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import {
  ENCABEZADO_DE_LA_CUENTA,
  ENCABEZADO_DEL_NEGOCIO,
  LIBRES_DE_IDENTIDAD,
  type Ruta,
} from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DE_LA_PERSONA_CON_SU_CUENTA,
  DE_LA_PERSONA_EN_TALENTO,
  LIBRES_DE_TALENTO,
} from "../src/talento.ts";
import { negocioEnPeru, servidorEnPGlite } from "./apoyo.ts";
import { conPlan, darSegundoPaso } from "./integrantes-apoyo.ts";
import {
  avisoVisible,
  cerrarAviso,
  escenarioEnPGlite,
  fichaDe,
  leer,
  type Negocio,
  negocio,
  PERFIL_COMPLETO,
  type Persona,
  personaConPerfil,
  postulada,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
});

interface Pestana {
  readonly cuenta: string;
  readonly negocio: string;
}
/** Un pedido como lo manda la pestaña: con la persona y el negocio en que cree estar. */
const desde = (
  p: Pestana | null,
  { n }: Persona,
  metodo: string,
  ruta: string,
  cuerpo?: unknown,
): Promise<Response> =>
  n.pedir(ruta, {
    method: metodo,
    headers: p ? { [ENCABEZADO_DE_LA_CUENTA]: p.cuenta, [ENCABEZADO_DEL_NEGOCIO]: p.negocio } : {},
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
  });

/** Una dueña con dos negocios: el primero, y el segundo, donde quedó su sesión. */
async function duenaDeDos(): Promise<{ g: Negocio; primero: string }> {
  const { n, cuenta, negocioId: primero } = await negocio(e);
  const r = await n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(rucDePrueba("activo"))),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  const { negocioId } = (await r.json()) as { negocioId: string };
  const { locales } = (await (await n.pedir("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  return { primero, g: { n, cuenta, negocioId, localId: locales[0]?.id ?? "" } };
}

const datosDelAviso = (g: Negocio) => ({
  establecimientoId: g.localId,
  oficio: "cocina",
  puesto: "Ayudante de cocina",
  tareas: "Picar, lavar y ordenar la cocina.",
  pideExperiencia: false,
  opciones: [
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ],
});

/** Todo lo que un negocio guarda, en un texto: si nada se guardó, sale igual. */
async function comoEstaLaBase(): Promise<Record<string, string>> {
  const foto: Record<string, string> = {};
  for (const tabla of [
    "identidad.invitacion",
    "identidad.membresia",
    "nucleo.establecimiento",
    "empleo.aviso",
    "empleo.aviso_opcion",
    "empleo.postulacion",
    "empleo.operacion",
  ]) {
    const [f] = await e.dueno<{ todo: string }>(
      `select count(*) || ' ' || coalesce(md5(string_agg(t::text, '|' order by t::text)), '') as todo from ${tabla} t`,
    );
    foto[tabla] = f?.todo ?? "";
  }
  return foto;
}

describe("RNF-SEG-01: lo que intenta una pestaña de otro negocio no se guarda", () => {
  it("RNF-SEG-01: invitar, sumar un local, guardar y publicar un aviso y responder dan 409 y la base queda igual; desde el negocio de la sesión, se guardan", async () => {
    const { g, primero } = await duenaDeDos();
    await darSegundoPaso(e, g.n);
    await conPlan(e, g);
    const visible = await avisoVisible(e, g);
    const postulacion = await postulada(e, await personaConPerfil(e), visible);
    const { version } = (await (await leer(g, postulacion)).json()) as { version: number };
    const borrador = crypto.randomUUID();
    const guardado = await desde(null, g, "POST", "/api/talento/avisos", {
      id: borrador,
      opId: crypto.randomUUID(),
      ...datosDelAviso(g),
    });
    expect(guardado.status, await guardado.clone().text()).toBe(201);
    const { version: delBorrador } = (await guardado.json()) as { version: number };

    const intentos: [nombre: string, metodo: string, ruta: string, cuerpo: object][] = [
      [
        "invitar",
        "POST",
        "/api/negocio/invitaciones",
        { correo: "invitada@example.com", rol: "vendedor", localId: g.localId },
      ],
      [
        "sumar un local",
        "POST",
        "/api/negocio/locales",
        {
          nombre: "Segundo local",
          direccion: "Avenida Siempre Viva 100",
          distrito: "Ate",
          zonaHoraria: "America/Lima",
        },
      ],
      [
        "guardar un aviso nuevo",
        "POST",
        "/api/talento/avisos",
        { id: crypto.randomUUID(), ...datosDelAviso(g) },
      ],
      [
        "guardar un aviso que ya existe",
        "PUT",
        `/api/talento/avisos/${borrador}`,
        { version: delBorrador, ...datosDelAviso(g), puesto: "Cocinera" },
      ],
      ["publicar", "POST", `/api/talento/avisos/${borrador}/publicar`, {}],
      [
        "responder una postulación",
        "POST",
        `/api/talento/negocio/postulaciones/${postulacion}/toques`,
        { toque: "me_interesa", motivo: null, version },
      ],
    ];
    const antes = await comoEstaLaBase();
    for (const [nombre, metodo, ruta, cuerpo] of intentos) {
      const r = await desde({ cuenta: g.cuenta, negocio: primero }, g, metodo, ruta, {
        opId: crypto.randomUUID(),
        ...cuerpo,
      });
      expect(r.status, `${nombre}: ${await r.clone().text()}`).toBe(409);
      expect((await problema(r)).clave, nombre).toBe("identidad.errores.otro_negocio_activo");
      expect(r.headers.get("cache-control"), nombre).toBe("private, no-store");
    }
    expect(await comoEstaLaBase()).toEqual(antes);
    // Control: los mismos pedidos, desde la pestaña del negocio de la sesión.
    for (const [nombre, metodo, ruta, cuerpo] of intentos) {
      const r = await desde({ cuenta: g.cuenta, negocio: g.negocioId }, g, metodo, ruta, {
        opId: crypto.randomUUID(),
        ...cuerpo,
      });
      expect([200, 201], `${nombre}: ${await r.clone().text()}`).toContain(r.status);
    }
  });

  it("RNF-SEG-01: con otra persona, 409 con su propio texto; leer también se compara", async () => {
    const { g, primero } = await duenaDeDos();
    const otra = { cuenta: crypto.randomUUID(), negocio: g.negocioId };
    const local = { opId: crypto.randomUUID(), nombre: "Otro", direccion: "x", distrito: "Ate" };
    const r = await desde(otra, g, "POST", "/api/negocio/locales", {
      ...local,
      zonaHoraria: "America/Lima",
    });
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("identidad.errores.otra_persona");
    for (const ruta of ["/api/negocio", "/api/negocio/integrantes", "/api/talento/avisos"])
      expect(
        (await desde({ cuenta: g.cuenta, negocio: primero }, g, "GET", ruta)).status,
        ruta,
      ).toBe(409);
  });

  it("RNF-SEG-01: la comprobación y la ruta leen la sesión una sola vez, también si el cuerpo llega sin su largo", async () => {
    const { g, primero } = await duenaDeDos();
    const consultas = vi.spyOn(e.s.pg, "query");
    const lecturas = () =>
      consultas.mock.calls.filter(([sql]) => /^select .* from "control"\."sesion"/i.test(sql))
        .length;
    const sumar = (negocioId: string, enPartes: boolean) => {
      const texto = JSON.stringify({
        opId: crypto.randomUUID(),
        nombre: `Local ${crypto.randomUUID().slice(0, 8)}`,
        direccion: "Avenida Siempre Viva 100",
        distrito: "Ate",
        zonaHoraria: "America/Lima",
      });
      return g.n.pedir("/api/negocio/locales", {
        method: "POST",
        headers: {
          [ENCABEZADO_DE_LA_CUENTA]: g.cuenta,
          [ENCABEZADO_DEL_NEGOCIO]: negocioId,
          ...(enPartes ? {} : { "content-length": String(Buffer.byteLength(texto)) }),
        },
        ...(enPartes
          ? { body: new Blob([texto]).stream(), duplex: "half" as const }
          : { body: texto }),
      });
    };
    try {
      for (const enPartes of [false, true]) {
        consultas.mockClear();
        expect((await sumar(g.negocioId, enPartes)).status, `en partes: ${enPartes}`).toBe(201);
        expect(lecturas(), `en partes: ${enPartes}`).toBe(1);
        expect((await sumar(primero, enPartes)).status, `en partes: ${enPartes}`).toBe(409);
      }
    } finally {
      consultas.mockRestore();
    }
  });
});

describe("RF-TAL-02: lo que no es de un negocio no se compara", () => {
  it("RF-TAL-02: postular, el perfil, lo público, elegir y abrir un negocio pasan aunque la pestaña esté en otro", async () => {
    const aviso = await avisoVisible(e, await negocio(e));
    const { g } = await duenaDeDos();
    const deOtra = { cuenta: crypto.randomUUID(), negocio: crypto.randomUUID() };
    const perfil = await desde(deOtra, g, "PUT", "/api/talento/perfil", {
      opId: crypto.randomUUID(),
      version: null,
      ...PERFIL_COMPLETO,
    });
    expect(perfil.status, await perfil.clone().text()).toBe(200);
    expect((await desde(deOtra, g, "GET", "/api/talento/perfil")).status).toBe(200);
    const catalogos = await desde(deOtra, g, "GET", "/api/talento/publico/catalogos");
    expect(catalogos.status).toBe(200);
    const { consentimiento } = (await catalogos.json()) as { consentimiento: { numero: number } };
    const postular = await desde(deOtra, g, "POST", "/api/talento/postulaciones", {
      opId: crypto.randomUUID(),
      ...(await fichaDe(e, aviso)),
      consentimiento: consentimiento.numero,
    });
    expect(postular.status, await postular.clone().text()).toBe(201);
    const mias = await desde(deOtra, g, "GET", "/api/talento/mis-postulaciones?pais=PE");
    expect(mias.status).toBe(200);
    expect((await desde(deOtra, g, "GET", "/api/negocios")).status).toBe(200);
    expect(
      (await desde(deOtra, g, "POST", "/api/sesion/negocio", { negocioId: g.negocioId })).status,
    ).toBe(200);
    const otroMas = await desde(
      deOtra,
      g,
      "POST",
      "/api/negocios",
      negocioEnPeru(rucDePrueba("activo")),
    );
    expect(otroMas.status, await otroMas.clone().text()).toBe(201);
  });

  it("EX-12: una página que todavía no manda los encabezados guarda como siempre", async () => {
    const { g } = await duenaDeDos();
    const aviso = await avisoVisible(e, g);
    expect((await cerrarAviso(g, aviso)).status).toBe(200);
  });
});

describe("RNF-SEG-01: cada ruta de Talento dice de quién es", () => {
  /** Lo que cuelga de estas es de un negocio, y nace comparado. */
  const DE_UN_NEGOCIO: readonly Ruta[] = [
    { camino: /^\/api\/negocio(\/|$)/ },
    { camino: /^\/api\/talento\/avisos(\/|$)/ },
    { camino: /^\/api\/talento\/negocio\// },
    { camino: /^\/api\/talento\/para-publicar$/ },
    { camino: /^\/api\/talento\/publicaciones-del-mes$/ },
  ];
  it("RNF-SEG-01: cada una está en un solo grupo, y ninguna regla quedó sin ruta", async () => {
    const s = await servidorEnPGlite();
    const rutas = [
      ...new Set(
        s.app.routes
          .filter((r) => r.method !== "ALL" && r.path.startsWith("/api/"))
          .map((r) => `${r.method} ${r.path}`),
      ),
    ].map((r) => r.split(" ") as [string, string]);
    expect(rutas.length).toBeGreaterThan(50);
    const coincide = (reglas: readonly Ruta[], [metodo, camino]: [string, string]) =>
      reglas.some((r) => (!r.metodo || r.metodo === metodo) && r.camino.test(camino));
    const libres = [...LIBRES_DE_IDENTIDAD, ...LIBRES_DE_TALENTO];
    const grupos = Object.fromEntries(
      rutas.map((r) => [
        r.join(" "),
        [
          ...(coincide(libres, r) ? ["libre"] : []),
          ...(coincide(DE_LA_PERSONA_EN_TALENTO, r) ? ["persona"] : []),
          ...(coincide(DE_LA_PERSONA_CON_SU_CUENTA, r) ? ["persona con su cuenta"] : []),
          ...(coincide(DE_UN_NEGOCIO, r) ? ["negocio"] : []),
        ],
      ]),
    );
    // Una ruta nueva que no está en ningún grupo se compara (falla cerrado), y
    // aquí hay que decir de quién es: su regla, en src/talento.ts.
    expect(Object.entries(grupos).filter(([, g]) => g.length !== 1)).toEqual([]);
    expect(grupos["POST /api/negocios"]).toEqual(["libre"]);
    expect(grupos["GET /api/negocio"]).toEqual(["negocio"]);
    expect(grupos["POST /api/talento/postulaciones"]).toEqual(["persona"]);
    const sinRuta = [
      ...LIBRES_DE_TALENTO,
      ...DE_LA_PERSONA_EN_TALENTO,
      ...DE_LA_PERSONA_CON_SU_CUENTA,
      ...DE_UN_NEGOCIO,
    ].filter((regla) => !rutas.some((r) => coincide([regla], r)));
    expect(sinRuta).toEqual([]);
  });
});
