// R41, T6 y T7 (RF-TAL-49, RF-TAL-10, RF-TAL-12), por las rutas del servidor:
// el negocio pide a quienes postularon por etapa, con cuántas hay en cada una,
// sigue leyendo una etapa, ve el nombre de quien ya abrió y sabe con qué puede
// responder. Las reglas de la etapa las prueba la base
// (paquetes/base/pruebas/postulantes-por-etapa.test.ts); aquí, lo que llega.
import {
  ETAPAS_DE_POSTULACION,
  PostulacionesDelAviso,
  PostulacionesPorEtapa,
  Seguimiento,
} from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cancelarMia, propuesta, seguimiento } from "./entrevistas-apoyo.ts";
import { conPlan, invitada, sumarLocal } from "./integrantes-apoyo.ts";
import {
  avisoVisible,
  bloquear,
  cerrarAviso,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  leer,
  negocio,
  PERFIL_COMPLETO,
  type Persona,
  personaConPerfil,
  postulada,
  problema,
  responder,
  retirarPostulacion,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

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

const pedirLista = (g: Persona, aviso: string, query = "") =>
  g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones${query}`);

/** La lista de siempre, o la página de una etapa, mirada contra el contrato. */
async function pagina(g: Persona, aviso: string, query = "") {
  const r = await pedirLista(g, aviso, query);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  return PostulacionesDelAviso.parse(await r.json());
}
/** Las etapas del aviso, miradas contra el contrato. */
async function etapas(g: Persona, aviso: string, limite?: number) {
  const r = await pedirLista(g, aviso, `?por=etapa${limite ? `&limite=${limite}` : ""}`);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  return PostulacionesPorEtapa.parse(await r.json()).etapas;
}
/** Cuántas dice cada etapa, sin las que no tienen a nadie. */
const cuantas = async (g: Persona, aviso: string) =>
  Object.fromEntries(
    (await etapas(g, aviso)).filter((x) => x.cuantas > 0).map((x) => [x.etapa, x.cuantas]),
  );
const vistas = async () =>
  (await e.dueno<{ n: number }>("select count(*)::int as n from control.postulacion_vista"))[0]?.n;

/** El negocio la abre y, si se dice, la responde. */
async function abrir(g: Persona, id: string, toque?: string, motivo: string | null = null) {
  const leida = await leer(g, id);
  expect(leida.status, await leida.clone().text()).toBe(200);
  const { version } = (await leida.json()) as { version: number };
  if (!toque) return;
  const r = await responder(g, id, toque, version, motivo);
  expect(r.status, await r.clone().text()).toBe(200);
}

describe("RF-TAL-49: las postulaciones por etapa", () => {
  it("RF-TAL-49: cada etapa trae sus postulaciones y cuántas tiene, siempre las seis y en su orden, sin gastar lecturas", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const ids: string[] = [];
    for (let i = 0; i < 6; i++) ids.push(await postulada(e, await personaConPerfil(e), aviso));
    const [interesa = "", entrevista = "", proxima = "", no = "", nueva = "", otra = ""] = ids;
    await abrir(g, interesa, "me_interesa");
    await abrir(g, entrevista, "me_interesa");
    await propuesta(g, entrevista);
    await abrir(g, proxima, "para_la_proxima");
    await abrir(g, no, "esta_vez_no", "otra_persona");
    const antes = await vistas();

    const lista = await etapas(g, aviso);
    expect(lista.map((x) => x.etapa)).toEqual([...ETAPAS_DE_POSTULACION]);
    expect(
      Object.fromEntries(lista.map((x) => [x.etapa, x.postulaciones.map((p) => p.id)])),
    ).toEqual({
      nuevos: [otra, nueva],
      me_interesan: [interesa],
      entrevista: [entrevista],
      para_la_proxima: [proxima],
      esta_vez_no: [no],
      cerradas: [],
    });
    for (const x of lista) {
      expect(x.cuantas).toBe(x.postulaciones.length);
      expect(x.siguiente).toBeNull();
      for (const p of x.postulaciones) expect(p.etapa).toBe(x.etapa);
    }
    expect(await vistas()).toBe(antes);
  });

  it("RF-TAL-49: con más de una página, la cantidad las cuenta todas y la etapa se sigue leyendo sin repetir ni saltar, aunque se responda en medio", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push(await postulada(e, await personaConPerfil(e), aviso));
    const nuevos = (await etapas(g, aviso, 2)).find((x) => x.etapa === "nuevos");
    expect(nuevos?.cuantas).toBe(5);
    expect(nuevos?.postulaciones.map((p) => p.id)).toEqual([ids[4], ids[3]]);
    expect(nuevos?.siguiente).toBe(ids[3]);

    // Otra persona del equipo responde la última que se vio: ya no está en Nuevos.
    await abrir(g, ids[3] ?? "", "me_interesa");
    const segunda = await pagina(g, aviso, `?etapa=nuevos&limite=2&cursor=${nuevos?.siguiente}`);
    expect(segunda.postulaciones.map((p) => p.id)).toEqual([ids[2], ids[1]]);
    const tercera = await pagina(g, aviso, `?etapa=nuevos&limite=2&cursor=${segunda.siguiente}`);
    expect(tercera.postulaciones.map((p) => p.id)).toEqual([ids[0]]);
    expect(tercera.siguiente).toBeNull();
    expect(await cuantas(g, aviso)).toEqual({ nuevos: 4, me_interesan: 1 });
  });

  it("RF-TAL-49 y RF-TAL-14: si la entrevista se cancela, la persona vuelve a Me interesan", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    await abrir(g, id, "me_interesa");
    const entrevista = await propuesta(g, id);
    expect(await cuantas(g, aviso)).toEqual({ entrevista: 1 });
    expect((await cancelarMia(p, entrevista, 1)).status).toBe(200);
    expect(await cuantas(g, aviso)).toEqual({ me_interesan: 1 });
  });

  it("RF-TAL-49: al cerrar el aviso, quien esperaba está en Cerradas y ya no se puede responder", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const id = await postulada(e, await personaConPerfil(e), aviso);
    await abrir(g, id);
    expect((await pagina(g, aviso)).postulaciones[0]?.sePuedeResponder).toBe(true);
    expect((await cerrarAviso(g, aviso)).status).toBe(200);
    expect(await cuantas(g, aviso)).toEqual({ cerradas: 1 });
    expect((await pagina(g, aviso, "?etapa=cerradas")).postulaciones).toMatchObject([
      { id, etapa: "cerradas", sePuedeResponder: false },
    ]);
  });

  it("RF-TAL-49: quien se retira o bloquea al negocio deja de contar en su etapa, y su nombre sale", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const retira = await personaConPerfil(e, { nombre: "Ana Torres" });
    const bloquea = await personaConPerfil(e, { nombre: "Carlos Mendoza" });
    const retirada = await postulada(e, retira, aviso);
    const bloqueada = await postulada(e, bloquea, aviso);
    await abrir(g, retirada);
    await abrir(g, bloqueada);
    expect(await cuantas(g, aviso)).toEqual({ nuevos: 2 });
    expect((await retirarPostulacion(retira, retirada)).status).toBe(200);
    expect(await cuantas(g, aviso)).toEqual({ nuevos: 1 });
    expect((await bloquear(bloquea, bloqueada)).status).toBe(200);
    for (const query of ["", "?por=etapa", "?etapa=nuevos"]) {
      const texto = await (await pedirLista(g, aviso, query)).text();
      for (const dato of [retirada, bloqueada, "Ana Torres", "Carlos Mendoza"])
        expect(texto).not.toContain(dato);
    }
    expect(await cuantas(g, aviso)).toEqual({});
  });

  it("RF-TAL-49: una etapa que no existe, pedir dos cosas a la vez o seguir desde otro aviso se rechaza con 400", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const otro = await avisoVisible(e, g);
    const deOtro = await postulada(e, await personaConPerfil(e), otro);
    for (const query of [
      "?etapa=contratados",
      "?por=distrito",
      "?por=etapa&etapa=nuevos",
      `?por=etapa&cursor=${deOtro}`,
      `?cursor=${deOtro}`,
      `?etapa=nuevos&cursor=${deOtro}`,
    ]) {
      const r = await pedirLista(g, aviso, query);
      expect(r.status, query).toBe(400);
      expect((await problema(r)).clave).toBe("talento.errores.datos_invalidos");
    }
  });

  it("RF-TAL-49 y RF-TAL-18: otro negocio, quien revisa en otro local y quien no revisa no reciben las etapas", async () => {
    const g = await negocio(e);
    await conPlan(e, g);
    const aviso = await avisoVisible(e, g);
    await postulada(e, await personaConPerfil(e), aviso);
    const ajeno = await negocio(e);
    const encargada = await invitada(e, g, "encargado", await sumarLocal(g));
    const vendedor = await integrante(e, g, "vendedor");
    for (const query of ["?por=etapa", "?etapa=nuevos"]) {
      expect((await pedirLista(ajeno, aviso, query)).status).toBe(404);
      expect((await pedirLista(encargada, aviso, query)).status).toBe(404);
      const r = await pedirLista(vendedor, aviso, query);
      expect(r.status).toBe(403);
      expect((await problema(r)).clave).toBe("talento.errores.sin_permiso_revisar");
    }
  });
});

describe("RF-TAL-10: el nombre, solo de lo que el negocio ya abrió", () => {
  it("RF-TAL-10: sin abrir no hay nombre ni con qué responder; abierta, lo ve otro integrante del local sin otra vista", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const abierta = await postulada(e, await personaConPerfil(e), aviso);
    const cerrada = await postulada(e, await personaConPerfil(e, { nombre: "Ana Torres" }), aviso);
    await abrir(g, abierta);
    const socio = await integrante(e, g, "dueno");
    const antes = await vistas();
    for (const query of ["", "?etapa=nuevos"])
      expect((await pagina(socio, aviso, query)).postulaciones).toMatchObject([
        {
          id: cerrada,
          nombre: null,
          distrito: null,
          experiencia: null,
          sePuedeResponder: false,
          pasos: [],
        },
        {
          id: abierta,
          nombre: PERFIL_COMPLETO.nombre,
          distrito: PERFIL_COMPLETO.distrito,
          // No la eligió de la lista: lo que escribió a mano no sale aquí.
          experiencia: null,
          sePuedeResponder: true,
          pasos: [
            { toque: "esta_vez_no", requiereMotivo: true },
            { toque: "me_interesa", requiereMotivo: false },
            { toque: "para_la_proxima", requiereMotivo: false },
          ],
        },
      ]);
    const porEtapa = await (await pedirLista(socio, aviso, "?por=etapa")).text();
    expect(porEtapa).toContain(PERFIL_COMPLETO.nombre);
    // De la persona, solo el nombre, el distrito y los años de experiencia que eligió.
    for (const dato of [
      "Ana Torres",
      PERFIL_COMPLETO.celular,
      PERFIL_COMPLETO.presentacion,
      PERFIL_COMPLETO.experiencia,
      PERFIL_COMPLETO.fechaNacimiento,
    ])
      expect(porEtapa).not.toContain(dato);
    expect(await vistas()).toBe(antes);
  });

  it("RF-TAL-10: el pedido de la web de hoy, sin etapa, trae lo mismo que antes y nada cambia de nombre ni de lugar", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const primera = await postulada(e, await personaConPerfil(e), aviso);
    const segunda = await postulada(e, await personaConPerfil(e), aviso);
    await abrir(g, primera, "me_interesa");
    const r = await pedirLista(g, aviso);
    const cuerpo = (await r.json()) as { postulaciones: Record<string, unknown>[] };
    expect(Object.keys(cuerpo).sort()).toEqual(["postulaciones", "siguiente"]);
    expect(cuerpo.postulaciones.map((p) => p.id)).toEqual([segunda, primera]);
    const [sinAbrir] = cuerpo.postulaciones;
    expect(sinAbrir).toEqual({
      id: segunda,
      opcionId: expect.any(String),
      situacion: "enviada",
      motivo: null,
      enviadaEn: expect.any(String),
      vistaPrimeraEn: null,
      respondidaEn: null,
      version: 1,
      entrevistaSituacion: null,
      entrevistaEn: null,
      esSuya: false,
      // Lo que suma R41: la web de antes no lo mira.
      etapa: "nuevos",
      nombre: null,
      sePuedeResponder: false,
      pasos: [],
      distrito: null,
      experiencia: null,
    });
  });
});

/** En qué va la postulación, mirado contra el contrato. */
async function seguir(g: Persona, id: string) {
  const r = await seguimiento(g, id);
  expect(r.status, await r.clone().text()).toBe(200);
  return Seguimiento.parse(await r.json());
}

describe("RF-TAL-12 y RF-TAL-49: responder desde la lista, con lo que dice el seguimiento", () => {
  it("RF-TAL-49: una que nadie abrió no trae con qué responder y se rechaza; abierta, trae lo mismo que la ficha", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g, { pideExperiencia: true });
    const id = await postulada(e, await personaConPerfil(e), aviso);
    const sinAbrir = await seguir(g, id);
    expect(sinAbrir).toMatchObject({ abierta: false, pasos: [], motivos: [] });
    const r = await responder(g, id, "me_interesa", sinAbrir.version);
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.sin_leer");
    expect(await vistas()).toBe(0);

    const leida = (await (await leer(g, id)).json()) as { pasos: unknown[]; motivos: unknown[] };
    expect(leida.pasos.length).toBeGreaterThan(0);
    expect(leida.motivos.length).toBeGreaterThan(0);
    expect(await seguir(g, id)).toMatchObject({
      abierta: true,
      pasos: leida.pasos,
      motivos: leida.motivos,
    });
    expect(await vistas()).toBe(1);
  });

  it("RF-TAL-49: otro día y sin lecturas disponibles, la ya abierta se responde desde la lista sin gastar ninguna", async () => {
    await e.dueno(
      "update configuracion.derecho set valor = 1 where plan_codigo = 'gratis' and clave = 'talento.lecturas_al_dia'",
    );
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const deAyer = await postulada(e, await personaConPerfil(e), aviso);
    const deHoy = await postulada(e, await personaConPerfil(e), aviso);
    // La abrió otro día: lo anotado no se cambia, así que se anota directamente con esa fecha. Dos días antes
    // en la hora de la base es otro día también en la del local.
    await e.dueno(
      `insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, usa_cupo, puerta)
       select gen_random_uuid(), $1, $2, m.id, now() - interval '2 days', current_date - 2, true, 'leer_postulaciones'
         from identidad.membresia m where m.tenant_id = $1 and m.cuenta_id = $3`,
      [g.negocioId, deAyer, g.cuenta],
    );
    await e.dueno(
      "update empleo.postulacion set vista_primera_en = now() - interval '2 days' where id = $1",
      [deAyer],
    );
    await abrir(g, deHoy);
    const antes = await vistas();
    // Abrirla otra vez pediría otra lectura, y hoy ya no queda.
    expect((await leer(g, deAyer)).status).toBe(422);

    const { version, pasos } = await seguir(g, deAyer);
    expect(pasos?.map((p) => p.toque)).toContain("me_interesa");
    expect((await responder(g, deAyer, "me_interesa", version)).status).toBe(200);
    expect(await cuantas(g, aviso)).toEqual({ nuevos: 1, me_interesan: 1 });
    expect(await vistas()).toBe(antes);
  });

  it("RF-TAL-49 y RF-TAL-14: con una entrevista en curso, el seguimiento trae la que hay que mandar para responder", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const id = await postulada(e, await personaConPerfil(e), aviso);
    await abrir(g, id, "me_interesa");
    await propuesta(g, id);
    const { version, entrevista } = await seguir(g, id);
    // Quien no dice qué entrevista vio no la cancela sin saberlo.
    const aCiegas = await responder(g, id, "para_la_proxima", version);
    expect(aCiegas.status).toBe(409);
    expect((await problema(aCiegas)).clave).toBe("talento.errores.no_se_respondio");
    expect(await cuantas(g, aviso)).toEqual({ entrevista: 1 });
    const vista = entrevista && { id: entrevista.id, version: entrevista.version };
    expect(vista).not.toBeNull();
    const r = await responder(g, id, "para_la_proxima", version, null, undefined, vista);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await cuantas(g, aviso)).toEqual({ para_la_proxima: 1 });
  });

  it("RF-TAL-12: a la que ya no le queda ninguna respuesta no le ofrece toques ni motivos", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const id = await postulada(e, await personaConPerfil(e), aviso);
    await abrir(g, id, "esta_vez_no", "otra_persona");
    expect(await seguir(g, id)).toMatchObject({ abierta: true, pasos: [], motivos: [] });
    expect((await pagina(g, aviso)).postulaciones).toMatchObject([
      { id, etapa: "esta_vez_no", sePuedeResponder: false },
    ]);
  });
});
