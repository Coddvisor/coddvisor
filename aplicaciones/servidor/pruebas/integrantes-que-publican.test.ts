// Talento R6: integrantes que publican y revisan (RF-TAL-18, RF-NEG-05). La
// dueña invita con un rol, la persona acepta con su Google, el encargado ve y
// revisa solo su local, el vendedor no publica ni ve los avisos, y una
// suspensión vale desde el pedido siguiente. Todo por las rutas del servidor.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Navegador, perfil, servidorEnPGlite } from "./apoyo.ts";
import {
  aceptada,
  cancelarDelNegocio,
  contacto,
  escribir,
  mensajes,
  miEntrevista,
  postulacionCon,
  proponer,
  seguimiento,
} from "./entrevistas-apoyo.ts";
import {
  cambiarSituacion,
  codigoDelEnlace,
  conPlan,
  darSegundoPaso,
  invitada,
  invitar,
  sumarLocal,
} from "./integrantes-apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  leer,
  negocio,
  personaConPerfil,
  postulada,
  problema,
  responder,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
let consultas: number;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  // La consulta del RUC cuenta cuántas veces se usó: cada una cuesta.
  const falsa = consultaFalsaDelRuc();
  consultas = 0;
  const s = await servidorEnPGlite({
    consultas: {
      PE: {
        consultar: (ruc: string) => {
          consultas += 1;
          return falsa.consultar(ruc);
        },
      },
    },
  });
  e = {
    app: s.app,
    google,
    dueno: async <T>(sql: string, params: unknown[] = []) => {
      await s.pg.exec("reset role");
      try {
        return (await s.pg.query<T>(sql, params)).rows;
      } finally {
        await s.pg.exec("set role coddvisor_autenticacion");
      }
    },
  };
});

describe("RF-TAL-18: invitar y aceptar con Google", () => {
  it("RF-TAL-18: la dueña invita con su segundo paso; la persona entra con ese correo y acepta", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    await darSegundoPaso(e, duena.n);
    const p = perfil();
    const r = await invitar(duena, p.email.toUpperCase(), "vendedor", duena.localId);
    expect(r.status, await r.clone().text()).toBe(201);
    const { enlace, venceEn } = (await r.json()) as { enlace: string; venceEn: string };
    expect(new Date(venceEn).getTime()).toBeGreaterThan(Date.now());

    // Entra con Google sin otra alta: la da la invitación.
    const n = new Navegador(e.app);
    await n.entrar(google, p);
    expect((await n.pedir("/api/cuenta")).status).toBe(200);
    const codigo = codigoDelEnlace(enlace);
    const vista = await n.pedir("/api/invitaciones/ver", {
      method: "POST",
      body: JSON.stringify({ codigo }),
    });
    expect(vista.status, await vista.clone().text()).toBe(200);
    expect(await vista.json()).toMatchObject({
      negocio: "Pollería de Prueba",
      rol: { codigo: "vendedor", clave: "identidad.roles.vendedor" },
      situacion: "pendiente",
    });
    const aceptada = await n.pedir("/api/invitaciones/aceptar", {
      method: "POST",
      body: JSON.stringify({ codigo }),
    });
    expect(aceptada.status).toBe(200);
    expect(await aceptada.json()).toEqual({ negocioId: duena.negocioId });
    // Queda con el negocio activo y sus permisos (ninguno de Talento).
    expect((await n.pedir("/api/negocio")).status).toBe(200);
    const permisos = (await (await n.pedir("/api/negocio/permisos")).json()) as {
      permisos: unknown[];
      principal: boolean;
    };
    expect(permisos).toMatchObject({ principal: false, permisos: [] });
    // El mismo enlace no se usa dos veces por otra cuenta.
    const otra = new Navegador(e.app);
    const q = perfil();
    await e.dueno(
      "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
      [q.email],
    );
    await otra.entrar(google, q);
    const repetida = await otra.pedir("/api/invitaciones/aceptar", {
      method: "POST",
      body: JSON.stringify({ codigo }),
    });
    expect(repetida.status).toBe(410);
    expect((await problema(repetida)).clave).toBe("identidad.errores.invitacion_no_vale");
  });

  it("RF-TAL-18: con otro correo de Google, la invitación no se acepta", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    await darSegundoPaso(e, duena.n);
    const r = await invitar(duena, "otra-persona@example.com", "vendedor", duena.localId);
    const { enlace } = (await r.json()) as { enlace: string };
    const n = new Navegador(e.app);
    const p = perfil();
    await e.dueno(
      "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
      [p.email],
    );
    await n.entrar(google, p);
    const a = await n.pedir("/api/invitaciones/aceptar", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
    });
    expect(a.status).toBe(403);
    expect((await problema(a)).clave).toBe("identidad.errores.invitacion_de_otro_correo");
  });

  it("RF-TAL-18: invitar sin el segundo paso de esta sesión se rechaza con 403", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    const r = await invitar(duena, "alguien@example.com", "vendedor", duena.localId);
    expect(r.status).toBe(403);
    expect((await problema(r)).clave).toBe("identidad.errores.falta_segundo_paso");
    const filas = await e.dueno<{ n: number }>(
      "select count(*)::int as n from identidad.invitacion where tenant_id = $1",
      [duena.negocioId],
    );
    expect(filas[0]?.n).toBe(0);
  });

  it("RF-TAL-18: en el plan gratis la dueña no suma a nadie: el tope de integrantes", async () => {
    const duena = await negocio(e);
    await darSegundoPaso(e, duena.n);
    const r = await invitar(duena, "alguien@example.com", "vendedor", duena.localId);
    expect(r.status).toBe(422);
    expect((await problema(r)).clave).toBe("identidad.errores.tope_de_integrantes");
  });
});

describe("RF-TAL-18: el encargado y el vendedor en Talento", () => {
  it("RF-TAL-18: un encargado que pide las postulaciones de un aviso de otro local recibe 404", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    const otro = await sumarLocal(duena);
    const aviso = await avisoVisible(e, duena);
    const id = await postulada(e, await personaConPerfil(e), aviso);
    const encargada = await invitada(e, duena, "encargado", otro);

    const lista = await encargada.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
    expect(lista.status).toBe(404);
    expect((await leer(encargada, id)).status).toBe(404);
    // La dueña sí.
    expect((await duena.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`)).status).toBe(
      200,
    );
  });

  it("RF-TAL-18: un vendedor que intenta publicar recibe 403, sin gastar una consulta del RUC", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    const vendedor = await invitada(e, duena, "vendedor", duena.localId);
    const crear = await vendedor.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify({
        id: crypto.randomUUID(),
        opId: crypto.randomUUID(),
        establecimientoId: duena.localId,
        oficio: "cocina",
        puesto: "Ayudante",
        tareas: "Ayudar.",
        pideExperiencia: false,
        opciones: [
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ],
      }),
    });
    expect(crear.status).toBe(403);
    // Un borrador de la dueña: el vendedor tampoco lo publica.
    const id = crypto.randomUUID();
    const guardado = await duena.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify({
        id,
        opId: crypto.randomUUID(),
        establecimientoId: duena.localId,
        oficio: "cocina",
        puesto: "Ayudante",
        tareas: "Ayudar.",
        pideExperiencia: false,
        opciones: [
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ],
      }),
    });
    expect(guardado.status).toBe(201);
    const antes = consultas;
    const publicar = await vendedor.n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    expect(publicar.status).toBe(403);
    expect((await problema(publicar)).clave).toBe("talento.errores.sin_permiso");
    expect(consultas).toBe(antes);
  });

  it("RF-TAL-18: el vendedor y el encargado de otro local no ven los avisos, ni los borradores", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    const otro = await sumarLocal(duena);
    const aviso = await avisoVisible(e, duena);
    const vendedor = await invitada(e, duena, "vendedor", duena.localId);
    const encargada = await invitada(e, duena, "encargado", otro);

    for (const g of [vendedor, encargada]) {
      const lista = await g.n.pedir("/api/talento/avisos");
      expect(lista.status).toBe(200);
      expect(((await lista.json()) as { avisos: unknown[] }).avisos).toEqual([]);
      expect((await g.n.pedir(`/api/talento/avisos/${aviso}`)).status).toBe(404);
    }
    // La encargada ve los de su local.
    const deSuLocal = crypto.randomUUID();
    const r = await encargada.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify({
        id: deSuLocal,
        opId: crypto.randomUUID(),
        establecimientoId: otro,
        oficio: "cocina",
        puesto: "Cocinero",
        tareas: "Cocinar.",
        pideExperiencia: false,
        opciones: [
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ],
      }),
    });
    expect(r.status, await r.clone().text()).toBe(201);
    const suyos = (await (await encargada.n.pedir("/api/talento/avisos")).json()) as {
      avisos: { id: string }[];
    };
    expect(suyos.avisos.map((a) => a.id)).toEqual([deSuLocal]);
    const todos = (await (await duena.n.pedir("/api/talento/avisos")).json()) as {
      avisos: { id: string }[];
    };
    expect(todos.avisos.map((a) => a.id).sort()).toEqual([aviso, deSuLocal].sort());
  });
});

describe("RF-TAL-18: una suspensión vale desde el pedido siguiente", () => {
  it("RF-TAL-18: un integrante suspendido con la sesión abierta recibe 404 en postulaciones y al leer", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    const aviso = await avisoVisible(e, duena);
    const id = await postulada(e, await personaConPerfil(e), aviso);
    const encargada = await invitada(e, duena, "encargado", duena.localId);
    expect(
      (await encargada.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`)).status,
    ).toBe(200);

    const r = await cambiarSituacion(duena, encargada.membresiaId, "suspender");
    expect(r.status, await r.clone().text()).toBe(200);
    expect(
      (await encargada.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`)).status,
    ).toBe(404);
    expect((await leer(encargada, id)).status).toBe(404);
    const permisos = await encargada.n.pedir("/api/negocio/permisos");
    expect(permisos.status).toBe(404);
    expect((await problema(permisos)).clave).toBe("identidad.errores.no_encontrado");
  });

  it("RF-TAL-18: suspender no pide el segundo paso; reactivar sí", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    const vendedor = await invitada(e, duena, "vendedor", duena.localId);
    // Una sesión nueva de la dueña, sin su código.
    const sinPaso = new Navegador(e.app);
    const [fila] = await e.dueno<{ correo: string; nombre: string }>(
      "select correo, nombre from control.cuenta where id = $1",
      [duena.cuenta],
    );
    const [prov] = await e.dueno<{ sub: string }>(
      "select id_en_proveedor as sub from control.proveedor_cuenta where cuenta_id = $1",
      [duena.cuenta],
    );
    await sinPaso.entrar(google, {
      sub: prov?.sub ?? "",
      email: fila?.correo ?? "",
      email_verified: true,
      name: fila?.nombre ?? "",
    });
    await sinPaso.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId: duena.negocioId }),
    });
    const g = { ...duena, n: sinPaso };
    expect((await cambiarSituacion(g, vendedor.membresiaId, "suspender")).status).toBe(200);
    const reactivar = await cambiarSituacion(g, vendedor.membresiaId, "reactivar");
    expect(reactivar.status).toBe(403);
    expect((await problema(reactivar)).clave).toBe("identidad.errores.falta_segundo_paso");
    expect((await cambiarSituacion(duena, vendedor.membresiaId, "reactivar")).status).toBe(200);
  });
});

describe("RF-TAL-18: quien postuló y después se suma al negocio", () => {
  it("RF-TAL-18: la lista del aviso le marca su postulación, y responderla o ver su seguimiento da 403", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    const aviso = await avisoVisible(e, duena);
    const persona = await personaConPerfil(e);
    const propia = await postulada(e, persona, aviso);
    const ajena = await postulada(e, await personaConPerfil(e), aviso);
    // La dueña lee la propia, para que lo que frene sea CV093 y no «no la leyó».
    const leida = await leer(duena, propia);
    expect(leida.status, await leida.clone().text()).toBe(200);
    const { version } = (await leida.json()) as { version: number };

    // La dueña la invita como encargada y ella acepta con la misma sesión.
    await darSegundoPaso(e, duena.n);
    const [fila] = await e.dueno<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [persona.cuenta],
    );
    const r = await invitar(duena, fila?.correo ?? "", "encargado", duena.localId);
    expect(r.status, await r.clone().text()).toBe(201);
    const { enlace } = (await r.json()) as { enlace: string };
    const aceptada = await persona.n.pedir("/api/invitaciones/aceptar", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
    });
    expect(aceptada.status, await aceptada.clone().text()).toBe(200);

    const lista = await persona.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
    expect(lista.status).toBe(200);
    const { postulaciones: filas } = (await lista.json()) as {
      postulaciones: { id: string; esSuya?: boolean }[];
    };
    expect(Object.fromEntries(filas.map((f) => [f.id, f.esSuya]))).toEqual({
      [propia]: true,
      [ajena]: false,
    });

    const toque = await responder(persona, propia, "me_interesa", version);
    expect(toque.status).toBe(403);
    expect((await problema(toque)).clave).toBe("talento.errores.postulacion_propia");
    const seguimiento = await persona.n.pedir(
      `/api/talento/negocio/postulaciones/${propia}/seguimiento`,
    );
    expect(seguimiento.status).toBe(403);
    expect((await problema(seguimiento)).clave).toBe("talento.errores.postulacion_propia");
  });

  it("RF-TAL-18: por cada ruta del negocio, leer, proponer, cancelar, ver el celular, escribir y leer la conversación de su propia postulación dan 403; la ajena, no", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    // Dos postulaciones en Me interesa con su entrevista aceptada: la propia y una ajena.
    const propia = await postulacionCon(e, "me_interesa", duena);
    const ajena = await postulacionCon(e, "me_interesa", duena);
    const entrevistaPropia = await aceptada(duena, propia.p, propia.id);
    await aceptada(duena, ajena.p, ajena.id);
    const vista = await miEntrevista(propia.p, propia.id);
    expect(vista?.id).toBe(entrevistaPropia);

    // La persona de la propia pasa a ser encargada del local, con su misma sesión.
    await darSegundoPaso(e, duena.n);
    const [fila] = await e.dueno<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [propia.p.cuenta],
    );
    const r = await invitar(duena, fila?.correo ?? "", "encargado", duena.localId);
    expect(r.status, await r.clone().text()).toBe(201);
    const { enlace } = (await r.json()) as { enlace: string };
    const unida = await propia.p.n.pedir("/api/invitaciones/aceptar", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
    });
    expect(unida.status, await unida.clone().text()).toBe(200);
    const yo = propia.p;

    // Control: la misma persona, ya del negocio, sí lee y escribe en la postulación ajena.
    // Sin él, los 403 de abajo valdrían también si la sesión de integrante no sirviera.
    expect((await leer(yo, ajena.id)).status).toBe(200);
    expect((await seguimiento(yo, ajena.id)).status).toBe(200);
    expect((await mensajes(yo, "negocio", ajena.id)).status).toBe(200);
    expect((await escribir(yo, "negocio", ajena.id, "Hola")).status).toBe(201);
    expect((await contacto(yo, ajena.id)).status).toBe(200);

    // Lo propio: cada ruta del negocio sobre su postulación da 403 con su clave.
    const rutas: [string, Response][] = [
      ["leer", await leer(yo, propia.id)],
      ["seguimiento", await seguimiento(yo, propia.id)],
      ["proponer", await proponer(yo, propia.id)],
      ["cancelar", await cancelarDelNegocio(yo, entrevistaPropia, vista?.version ?? 0)],
      ["celular", await contacto(yo, propia.id)],
      ["leer la conversación", await mensajes(yo, "negocio", propia.id)],
      ["escribir en la conversación", await escribir(yo, "negocio", propia.id, "Hola")],
    ];
    for (const [ruta, respuesta] of rutas) {
      expect(respuesta.status, ruta).toBe(403);
      expect((await problema(respuesta)).clave, ruta).toBe("talento.errores.postulacion_propia");
    }
    // Y nada de eso dejó cambios: la entrevista sigue aceptada y la conversación, sin mensajes del negocio.
    expect((await miEntrevista(propia.p, propia.id))?.situacion).toBe(vista?.situacion);
    const suya = await mensajes(propia.p, "persona", propia.id);
    expect(((await suya.json()) as { mensajes: unknown[] }).mensajes).toEqual([]);
  });
});
