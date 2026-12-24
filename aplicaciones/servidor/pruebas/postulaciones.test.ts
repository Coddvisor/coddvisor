// R3, postular y responder: el perfil y postular (RF-TAL-08), mis
// postulaciones y retirar (RF-TAL-09), la lista y la lectura del negocio
// (RF-TAL-10), los tres toques (RF-TAL-12) y el cupo de la persona
// (RF-TAL-15), por las rutas del servidor. Lo ajeno va en
// postulaciones-entre-personas.test.ts; las carreras, en carreras/.
import { ProblemaDeEmpleo } from "@coddvisor/empleo/contratos";
import { rutasDeEmpleo } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  contacto,
  escribir,
  mensajes,
  postulacionCon,
  proponer,
  seguimiento,
} from "./entrevistas-apoyo.ts";
import {
  avisoVisible,
  bloquear,
  consentimientoVigente,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  fichaDe,
  guardarPerfil,
  integrante,
  leer,
  negocio,
  PERFIL_COMPLETO,
  personaConPerfil,
  postulada,
  postular,
  problema,
  responder,
  retirarAviso,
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

type Lista = {
  postulaciones: { id: string; situacion: string; ocupaCupo: boolean; puesto: string }[];
  siguiente: string | null;
  cupo: { cupo: number; ocupadas: number; seLiberaEn: string | null };
};
const misPostulaciones = async (p: { n: { pedir: (r: string) => Promise<Response> } }) => {
  const r = await p.n.pedir("/api/talento/mis-postulaciones?pais=PE");
  expect(r.status).toBe(200);
  return (await r.json()) as Lista;
};
type Leida = {
  id: string;
  situacion: string;
  version: number;
  cumpleLaEdad: boolean;
  copia: Record<string, unknown> | null;
};

describe("RF-TAL-08: el perfil y postular", () => {
  it("RF-TAL-08: la persona guarda su perfil, lo vuelve a ver y no pisa lo que guardó en otra pestaña", async () => {
    const p = await entrar(e);
    const vacio = await p.n.pedir("/api/talento/perfil");
    expect(vacio.status).toBe(200);
    expect(vacio.headers.get("cache-control")).toBe("private, no-store");
    expect(await vacio.json()).toEqual({ perfil: null });

    const opId = crypto.randomUUID();
    const creado = await guardarPerfil(p, PERFIL_COMPLETO, null, opId);
    expect(creado.status, await creado.clone().text()).toBe(200);
    const { id, version } = (await creado.json()) as { id: string; version: number };
    // El mismo op_id no guarda dos veces.
    const repetido = await guardarPerfil(p, PERFIL_COMPLETO, null, opId);
    expect(repetido.status).toBe(200);
    expect(((await repetido.json()) as { id: string }).id).toBe(id);

    const visto = (await (await p.n.pedir("/api/talento/perfil")).json()) as {
      perfil: typeof PERFIL_COMPLETO & { version: number };
    };
    expect(visto.perfil).toMatchObject({ ...PERFIL_COMPLETO, version });

    const cambiado = await guardarPerfil(p, { ...PERFIL_COMPLETO, nombre: "Lucía R." }, version);
    expect(cambiado.status).toBe(200);
    const viejo = await guardarPerfil(p, { ...PERFIL_COMPLETO, nombre: "Otra" }, version);
    expect(viejo.status).toBe(409);
    expect((await problema(viejo)).clave).toBe("talento.errores.perfil_cambio");
  });

  it("RF-TAL-08: sin sesión no hay perfil ni postulación; un cuerpo inválido es 400", async () => {
    const anonimo = await entrar(e);
    anonimo.n.cookies.clear();
    const r = await anonimo.n.pedir("/api/talento/perfil");
    expect(r.status).toBe(403);
    expect((await problema(r)).clave).toBe("talento.errores.sin_sesion");
    const p = await entrar(e);
    const malo = await p.n.pedir("/api/talento/perfil", {
      method: "PUT",
      body: JSON.stringify({ opId: "no-es-un-uuid", version: null }),
    });
    expect(malo.status).toBe(400);
    const largo = await guardarPerfil(p, { presentacion: "x".repeat(501) });
    expect(largo.status).toBe(400);
  });

  it("RF-TAL-08: postular guarda la postulación una sola vez con el mismo op_id", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const opId = crypto.randomUUID();
    const r = await postular(e, p, aviso, opId);
    expect(r.status, await r.clone().text()).toBe(201);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    const { id } = (await r.json()) as { id: string };
    const otra = await postular(e, p, aviso, opId);
    expect(otra.status).toBe(201);
    expect(((await otra.json()) as { id: string }).id).toBe(id);
    const [n] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion where aviso_publicado_id = $1",
      [aviso],
    );
    expect(n?.n).toBe(1);
  });

  it("RF-TAL-08: con el perfil incompleto, menor de edad, ya postulado o integrante del negocio, no postula y se dice por qué", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);

    const incompleta = await entrar(e);
    await guardarPerfil(incompleta, { nombre: "Solo el nombre" });
    const r1 = await postular(e, incompleta, aviso);
    expect(r1.status).toBe(422);
    expect((await problema(r1)).clave).toBe("talento.errores.perfil_incompleto");

    const anio = new Date().getUTCFullYear() - 17;
    const menor = await personaConPerfil(e, { fechaNacimiento: `${anio}-01-01` });
    const r2 = await postular(e, menor, aviso);
    expect(r2.status).toBe(422);
    expect((await problema(r2)).clave).toBe("talento.errores.menor_de_edad");

    const p = await personaConPerfil(e);
    expect((await postular(e, p, aviso)).status).toBe(201);
    const r3 = await postular(e, p, aviso);
    expect(r3.status).toBe(409);
    expect((await problema(r3)).clave).toBe("talento.errores.ya_postulo");

    const cajera = await integrante(e, g, "vendedor");
    await guardarPerfil(cajera, PERFIL_COMPLETO);
    const r4 = await postular(e, cajera, aviso);
    expect(r4.status).toBe(422);
    expect((await problema(r4)).clave).toBe("talento.errores.integrante_no_postula");
  });

  it("RF-TAL-08: con una versión del aviso o del consentimiento que ya no rige, no postula", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const { opcionId, numeroDeVersion } = await fichaDe(e, aviso);
    const consentimiento = await consentimientoVigente(e);
    for (const cuerpo of [
      { numeroDeVersion: numeroDeVersion + 1, consentimiento },
      { numeroDeVersion, consentimiento: consentimiento + 1 },
    ]) {
      const r = await p.n.pedir("/api/talento/postulaciones", {
        method: "POST",
        body: JSON.stringify({ opId: crypto.randomUUID(), opcionId, ...cuerpo }),
      });
      expect(r.status).toBe(409);
      expect((await problema(r)).clave).toBe("talento.errores.postular_cambio");
    }
    const otro = await p.n.pedir("/api/talento/postulaciones", {
      method: "POST",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        opcionId: crypto.randomUUID(),
        numeroDeVersion,
        consentimiento,
      }),
    });
    expect(otro.status).toBe(404);
  });

  it("RF-TAL-08: los catálogos públicos traen los motivos y el consentimiento vigente", async () => {
    const r = await (await entrar(e)).n.pedir("/api/talento/publico/catalogos");
    const c = (await r.json()) as {
      motivosDeRespuesta: { codigo: string; clave: string; requiereDelAviso: string | null }[];
      consentimiento: { numero: number; clave: string } | null;
    };
    expect(c.motivosDeRespuesta).toEqual([
      {
        codigo: "experiencia",
        clave: "talento.motivos.experiencia",
        requiereDelAviso: "pide_experiencia",
      },
      { codigo: "otra_persona", clave: "talento.motivos.otra_persona", requiereDelAviso: null },
    ]);
    expect(c.consentimiento).toEqual({ numero: 1, clave: "talento.consentimiento.v1" });
  });
});

describe("RF-TAL-09: mis postulaciones y retirar", () => {
  it("RF-TAL-09: la persona ve en qué va cada postulación, con su copia y su línea de tiempo", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);

    const lista = await misPostulaciones(p);
    expect(lista.postulaciones).toHaveLength(1);
    expect(lista.postulaciones[0]).toMatchObject({
      id,
      situacion: "enviada",
      ocupaCupo: true,
      puesto: "Ayudante de cocina",
    });
    expect(lista.siguiente).toBeNull();

    const r = await p.n.pedir(`/api/talento/mis-postulaciones/${id}`);
    expect(r.status).toBe(200);
    const detalle = (await r.json()) as {
      copia: Record<string, unknown>;
      eventos: { hacia: string; quien: string }[];
    };
    expect(detalle.copia).toEqual({
      nombre: PERFIL_COMPLETO.nombre,
      distrito: PERFIL_COMPLETO.distrito,
      oficios: PERFIL_COMPLETO.oficios,
      experiencia: PERFIL_COMPLETO.experiencia,
      presentacion: PERFIL_COMPLETO.presentacion,
    });
    expect(detalle.eventos).toMatchObject([{ hacia: "enviada", quien: "persona" }]);
  });

  it("RF-TAL-09: la lista pide el país y llega por cursor", async () => {
    const p = await entrar(e);
    expect((await p.n.pedir("/api/talento/mis-postulaciones")).status).toBe(400);
    expect((await p.n.pedir("/api/talento/mis-postulaciones?pais=PE&limite=51")).status).toBe(400);
    const g = await negocio(e);
    const a1 = await avisoVisible(e, g);
    const a2 = await avisoVisible(e, g);
    const q = await personaConPerfil(e);
    await postulada(e, q, a1);
    await postulada(e, q, a2);
    const r = await q.n.pedir("/api/talento/mis-postulaciones?pais=PE&limite=1");
    const primera = (await r.json()) as Lista;
    expect(primera.postulaciones).toHaveLength(1);
    expect(primera.siguiente).not.toBeNull();
    const segunda = (await (
      await q.n.pedir(`/api/talento/mis-postulaciones?pais=PE&limite=1&cursor=${primera.siguiente}`)
    ).json()) as Lista;
    expect(segunda.postulaciones).toHaveLength(1);
    expect(segunda.postulaciones[0]?.id).not.toBe(primera.postulaciones[0]?.id);
  });

  it("RF-TAL-09: retirar vacía la copia, queda en la línea de tiempo y el negocio deja de verla", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    const opId = crypto.randomUUID();
    const retirar = () =>
      p.n.pedir(`/api/talento/mis-postulaciones/${id}/retirar`, {
        method: "POST",
        body: JSON.stringify({ opId, desde: "enviada" }),
      });
    const r = await retirar();
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toEqual({ id, situacion: "retirada" });
    expect((await retirar()).status).toBe(200);

    const detalle = (await (await p.n.pedir(`/api/talento/mis-postulaciones/${id}`)).json()) as {
      situacion: string;
      copia: unknown;
      eventos: { hacia: string }[];
    };
    expect(detalle.situacion).toBe("retirada");
    expect(detalle.copia).toBeNull();
    expect(detalle.eventos.map((x) => x.hacia)).toEqual(["enviada", "retirada"]);

    const delNegocio = (await (
      await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`)
    ).json()) as { postulaciones: unknown[] };
    expect(delNegocio.postulaciones).toEqual([]);
    expect((await leer(g, id)).status).toBe(404);
    // Quien retiró no vuelve a postular al mismo aviso.
    const otra = await postular(e, p, aviso);
    expect(otra.status).toBe(409);
  });
});

describe("RF-TAL-10: el negocio ve la lista y lee", () => {
  it("RF-TAL-10: la lista del aviso no trae datos personales de quien nadie abrió ni gasta lecturas", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    const r = await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    const texto = await r.text();
    for (const dato of [
      PERFIL_COMPLETO.nombre,
      PERFIL_COMPLETO.celular,
      PERFIL_COMPLETO.fechaNacimiento,
      p.cuenta,
    ])
      expect(texto).not.toContain(dato);
    const lista = JSON.parse(texto) as { postulaciones: { id: string; situacion: string }[] };
    expect(lista.postulaciones).toMatchObject([{ id, situacion: "enviada" }]);
    const [vistas] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista",
    );
    expect(vistas?.n).toBe(0);
  });

  it("RF-TAL-10: leer entrega la copia y si cumple la edad, nunca el celular ni la fecha de nacimiento; releer el mismo día no gasta otra", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    const r = await leer(g, id);
    expect(r.status, await r.clone().text()).toBe(200);
    const texto = await r.text();
    expect(texto).not.toContain(PERFIL_COMPLETO.celular);
    expect(texto).not.toContain(PERFIL_COMPLETO.fechaNacimiento);
    expect(texto).not.toContain(p.cuenta);
    const leida = JSON.parse(texto) as Leida;
    expect(leida).toMatchObject({ id, situacion: "enviada", cumpleLaEdad: true });
    expect(leida.copia).toMatchObject({ nombre: PERFIL_COMPLETO.nombre });

    expect((await leer(g, id)).status).toBe(200);
    const [gastadas] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where usa_cupo",
    );
    expect(gastadas?.n).toBe(1);
  });

  it("RF-TAL-10: gastadas las lecturas del día, no entrega nada y lo dice", async () => {
    await e.dueno(
      "update configuracion.derecho set valor = 1 where plan_codigo = 'gratis' and clave = 'talento.lecturas_al_dia'",
    );
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const a = await postulada(e, await personaConPerfil(e), aviso);
    const b = await postulada(e, await personaConPerfil(e), aviso);
    expect((await leer(g, a)).status).toBe(200);
    const r = await leer(g, b);
    expect(r.status).toBe(422);
    expect(await problema(r)).toEqual(
      expect.objectContaining({ clave: "talento.errores.sin_lecturas", detalle: ["1"] }),
    );
    // Releer la que ya abrió hoy sigue valiendo.
    expect((await leer(g, a)).status).toBe(200);
  });

  it("RF-TAL-10: un integrante sin el permiso de revisar no ve la lista ni lee", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const id = await postulada(e, await personaConPerfil(e), aviso);
    const vendedor = await integrante(e, g, "vendedor");
    const lista = await vendedor.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
    expect(lista.status).toBe(403);
    expect((await problema(lista)).clave).toBe("talento.errores.sin_permiso_revisar");
    const r = await leer(vendedor, id);
    expect(r.status).toBe(403);
    expect((await problema(r)).clave).toBe("talento.errores.sin_permiso_revisar");
  });
});

describe("RF-TAL-12: los tres toques", () => {
  it("RF-TAL-12: «Me interesa» llega a la línea de tiempo de la persona; el mismo op_id no responde dos veces", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    const { version } = (await (await leer(g, id)).json()) as Leida;
    const opId = crypto.randomUUID();
    const r = await responder(g, id, "me_interesa", version, null, opId);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toEqual({ id, situacion: "me_interesa" });
    expect((await responder(g, id, "me_interesa", version, null, opId)).status).toBe(200);

    const detalle = (await (await p.n.pedir(`/api/talento/mis-postulaciones/${id}`)).json()) as {
      situacion: string;
      eventos: { hacia: string; quien: string }[];
    };
    expect(detalle.situacion).toBe("me_interesa");
    expect(detalle.eventos.map((x) => `${x.quien}:${x.hacia}`)).toEqual([
      "persona:enviada",
      "negocio:me_interesa",
    ]);
  });

  it("RF-TAL-12: no responde lo que no leyó, ni sobre una versión vieja", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const id = await postulada(e, await personaConPerfil(e), aviso);
    const sinLeer = await responder(g, id, "para_la_proxima", 1);
    expect(sinLeer.status).toBe(409);
    expect((await problema(sinLeer)).clave).toBe("talento.errores.sin_leer");

    const { version } = (await (await leer(g, id)).json()) as Leida;
    expect((await responder(g, id, "para_la_proxima", version)).status).toBe(200);
    const viejo = await responder(g, id, "me_interesa", version);
    expect(viejo.status).toBe(409);
    expect((await problema(viejo)).clave).toBe("talento.errores.postulacion_cambio");
  });

  it("RF-TAL-12: «Esta vez no» pide un motivo de la lista que el aviso respalde", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const id = await postulada(e, await personaConPerfil(e), aviso);
    const { version } = (await (await leer(g, id)).json()) as Leida;
    for (const motivo of [null, "experiencia", "no_existe"]) {
      const r = await responder(g, id, "esta_vez_no", version, motivo);
      expect(r.status, String(motivo)).toBe(422);
      expect((await problema(r)).clave).toBe("talento.errores.motivo_invalido");
    }
    const otro = await responder(g, id, "me_interesa", version, "otra_persona");
    expect(otro.status).toBe(422);
    const r = await responder(g, id, "esta_vez_no", version, "otra_persona");
    expect(r.status).toBe(200);
    const ahora = (await (await leer(g, id)).json()) as Leida;
    const paso = await responder(g, id, "me_interesa", ahora.version);
    expect(paso.status).toBe(409);
    expect((await problema(paso)).clave).toBe("talento.errores.paso_no_permitido");
  });

  it("RF-TAL-12: con un aviso que pide experiencia, «Esta vez no» por experiencia vale", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g, { pideExperiencia: true });
    const id = await postulada(e, await personaConPerfil(e), aviso);
    const { version } = (await (await leer(g, id)).json()) as Leida;
    const r = await responder(g, id, "esta_vez_no", version, "experiencia");
    expect(r.status, await r.clone().text()).toBe(200);
  });
});

describe("RF-TAL-15: el cupo de la persona y los días sin respuesta", () => {
  it("RF-TAL-15: con el cupo lleno no postula, y se le dice cuándo se libera", async () => {
    await e.dueno(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (nucleo.uuid_nuevo(), 'PE', 'talento.cupo_de_postulaciones', '2000-01-01', 1, 'prueba')",
    );
    const g = await negocio(e);
    const a1 = await avisoVisible(e, g);
    const a2 = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, a1);
    const [fila] = await e.dueno<{ vence: string }>(
      `select to_char(vence_en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as vence from empleo.postulacion where id = $1`,
      [id],
    );
    const r = await postular(e, p, a2);
    expect(r.status).toBe(409);
    expect(await problema(r)).toEqual(
      expect.objectContaining({ clave: "talento.errores.cupo_lleno", detalle: [fila?.vence] }),
    );
    const lista = await misPostulaciones(p);
    expect(lista.cupo.cupo).toBe(1);
    expect(lista.cupo.ocupadas).toBe(1);
    expect(new Date(lista.cupo.seLiberaEn ?? "").toISOString().slice(0, 19)).toBe(
      fila?.vence.slice(0, 19),
    );
  });

  it("RF-TAL-15: una respondida o una vencida ya no ocupa cupo", async () => {
    await e.dueno(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (nucleo.uuid_nuevo(), 'PE', 'talento.cupo_de_postulaciones', '2000-01-01', 1, 'prueba')",
    );
    const g = await negocio(e);
    const [a1, a2, a3] = [
      await avisoVisible(e, g),
      await avisoVisible(e, g),
      await avisoVisible(e, g),
    ];
    const p = await personaConPerfil(e);
    const primera = await postulada(e, p, a1);
    const { version } = (await (await leer(g, primera)).json()) as Leida;
    expect((await responder(g, primera, "me_interesa", version)).status).toBe(200);
    const segunda = await postulada(e, p, a2);
    expect((await misPostulaciones(p)).cupo.ocupadas).toBe(1);

    // Pasaron los días sin respuesta: deja de ocupar cupo.
    await e.dueno(
      "update empleo.postulacion set enviada_en = now() - interval '11 days', vence_en = now() - interval '1 day' where id = $1",
      [segunda],
    );
    const lista = await misPostulaciones(p);
    expect(lista.cupo.ocupadas).toBe(0);
    expect(lista.postulaciones.find((x) => x.id === segunda)?.ocupaCupo).toBe(false);
    expect((await postular(e, p, a3)).status).toBe(201);
  });
});

describe("RF-TAL-17 y RF-TAL-13: retirar y bloquear cortan el acceso, y se dice por qué (R28)", () => {
  /** Un 409 con su clave, sin caché y con la forma del contrato. */
  async function es409(r: Response, clave: string) {
    expect(r.status, await r.clone().text()).toBe(409);
    expect(r.headers.get("content-type")).toContain("application/problem+json");
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    const cuerpo = ProblemaDeEmpleo.strict().parse(await r.json());
    expect(cuerpo).toEqual({ type: "about:blank", title: clave, status: 409, clave });
  }

  it("RF-TAL-17: con el aviso retirado, cada ruta del negocio sobre la postulación responde 409 con el texto del retiro", async () => {
    const { g, aviso, id } = await postulacionCon(e);
    expect((await retirarAviso(e, aviso)).status).toBe(200);
    const clave = "talento.errores.aviso_retirado_por_el_equipo";
    await es409(await leer(g, id), clave);
    await es409(await responder(g, id, "para_la_proxima", 1), clave);
    await es409(await seguimiento(g, id), clave);
    await es409(await mensajes(g, "negocio", id), clave);
    await es409(await escribir(g, "negocio", id, "Hola"), clave);
    await es409(await proponer(g, id), clave);
    await es409(await contacto(g, id), clave);
    const lista = await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
    expect(((await lista.json()) as { postulaciones: unknown[] }).postulaciones).toEqual([]);
  });

  it("RF-TAL-17: la persona que escribe en la conversación de un aviso retirado recibe 409 con su propio texto, y sigue leyéndola", async () => {
    const { p, aviso, id } = await postulacionCon(e);
    expect((await escribir(p, "persona", id, "Gracias")).status).toBe(201);
    expect((await retirarAviso(e, aviso)).status).toBe(200);
    await es409(
      await escribir(p, "persona", id, "¿Sigue en pie?"),
      "talento.errores.conversacion_cerrada_por_retiro",
    );
    expect((await mensajes(p, "persona", id)).status).toBe(200);
  });

  it("RF-TAL-13: postular a otro aviso del negocio bloqueado recibe 409 con su texto y el cupo no cambia", async () => {
    const { g, p, id } = await postulacionCon(e);
    const otro = await avisoVisible(e, g);
    expect((await bloquear(p, id)).status).toBe(200);
    const antes = (await misPostulaciones(p)).cupo;
    await es409(await postular(e, p, otro), "talento.errores.usted_bloqueo_al_negocio");
    expect((await misPostulaciones(p)).cupo).toEqual(antes);
  });

  it("RF-TAL-17 y RF-TAL-13: cada ruta que los puede dar describe su 409", () => {
    const nada = () => {
      throw new Error("describir las rutas no llama a la base");
    };
    const doc = rutasDeEmpleo({
      base: { enTransaccion: nada },
      portero: {},
      sesion: nada,
    } as unknown as Parameters<typeof rutasDeEmpleo>[0]).getOpenAPI31Document({
      openapi: "3.1.0",
      info: { title: "prueba", version: "1" },
    });
    const de409 = (metodo: "get" | "post", ruta: string) => {
      const r = doc.paths?.[ruta]?.[metodo]?.responses?.["409"];
      return r && "description" in r ? r.description : undefined;
    };
    const negocio = "/api/talento/negocio/postulaciones/{id}";
    for (const [metodo, ruta] of [
      ["post", `${negocio}/leer`],
      ["post", `${negocio}/toques`],
      ["get", `${negocio}/seguimiento`],
      ["get", `${negocio}/mensajes`],
      ["post", `${negocio}/mensajes`],
      ["post", `${negocio}/entrevistas`],
      ["post", `${negocio}/contacto`],
      ["post", "/api/talento/negocio/entrevistas/{id}/cancelar"],
      ["post", "/api/talento/mis-postulaciones/{id}/mensajes"],
    ] as const)
      expect(de409(metodo, ruta), `${metodo} ${ruta}`).toMatch(/el equipo retiró el aviso/i);
    expect(de409("post", "/api/talento/postulaciones")).toMatch(/bloqueó al negocio/);
  });
});
