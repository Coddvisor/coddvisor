// RF-TAL-25, RF-TAL-24, RF-TAL-04 y la cola (RF-TAL-06, 14 y 17), por las
// rutas del panel del equipo de Coddvisor (R13, solicitud 3, T18; plan,
// decisiones 3, 5 y 6). Cada persona del equipo ve lo de su rol: solo cifras,
// revisa (además los negocios y la cola) o administra (además quién ve el
// panel y lo anotado). Lo que su rol no ve responde 404, igual que a quien no
// es del equipo: el panel no dice qué existe. Por la lista de quién lo ve no se
// suma a nadie: eso va por /api/equipo/personas (RF-TAL-52, equipo-personas.test.ts).
//
// Las que piden las rutas nuevas nacieron con `it.fails` en T18; T20 trajo las
// rutas y las volvió normales.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Navegador } from "./apoyo.ts";
import { ENVEJECER_SESIONES, entornoDePrueba } from "./apoyo.ts";
import { aceptada, cancelarDelNegocio, postulacionCon, seguimiento } from "./entrevistas-apoyo.ts";
import {
  avisoEnviado,
  avisoVisible,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  leer,
  negocio,
  olvidarLocales,
  personaConPerfil,
  postulada,
  responder,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
const PANEL = "/api/equipo/talento";

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google, { entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" } });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

/** Una persona del equipo de Talento con ese rol, que entró con Google y dio su segundo paso. */
async function delEquipo(rol: "solo_cifras" | "revisor" | "administrador"): Promise<Navegador> {
  const { n, cuenta } = await entrar(e);
  await e.dueno(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, $2, now() - interval '1 minute', 'talento', 'piso')",
    [cuenta, rol],
  );
  const anotada = await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" });
  expect(anotada.status).toBe(201);
  const { direccion } = (await anotada.json()) as { direccion: string };
  const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
  const r = await n.pedir("/api/equipo/segundo-paso", {
    method: "POST",
    body: JSON.stringify({ codigo: codigoDelPaso(secreto, pasoDe(Date.now())) }),
  });
  expect(r.status).toBe(204);
  return n;
}

/** Lo que cada parte del panel pide al servidor. */
const PARTES = {
  cifras: `${PANEL}/cifras?periodo=semana`,
  negocios: `${PANEL}/negocios`,
  cola: `${PANEL}/revisiones`,
  quienes: `${PANEL}/quienes`,
  anotado: `${PANEL}/anotado`,
} as const;
type Parte = keyof typeof PARTES;

async function estados(n: Navegador): Promise<Record<Parte, number>> {
  const r = {} as Record<Parte, number>;
  for (const [parte, ruta] of Object.entries(PARTES) as [Parte, string][])
    r[parte] = (await n.pedir(ruta)).status;
  return r;
}

describe("RF-TAL-25: cada ruta según el rol, y 404 a lo que no ve", () => {
  it("RF-TAL-25, RF-TAL-24: quien solo ve las cifras recibe las cifras y nada más", async () => {
    expect(await estados(await delEquipo("solo_cifras"))).toEqual({
      cifras: 200,
      negocios: 404,
      cola: 404,
      quienes: 404,
      anotado: 404,
    });
  });

  it("RF-TAL-25: quien revisa recibe las cifras, los negocios y la cola, pero no quién ve el panel ni lo anotado", async () => {
    expect(await estados(await delEquipo("revisor"))).toEqual({
      cifras: 200,
      negocios: 200,
      cola: 200,
      quienes: 404,
      anotado: 404,
    });
  });

  it("RF-TAL-25: quien administra recibe todo", async () => {
    expect(await estados(await delEquipo("administrador"))).toEqual({
      cifras: 200,
      negocios: 200,
      cola: 200,
      quienes: 200,
      anotado: 200,
    });
  });

  it("RF-TAL-47, RF-TAL-25: un mensaje a Coddvisor lo abre y lo marca quien revisa o administra, y a nadie más le dice que existe", async () => {
    const { n: quien, cuenta } = await entrar(e);
    const enviado = await quien.pedir("/api/talento/mensajes", {
      method: "POST",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        pais: "PE",
        asunto: "una_consulta",
        texto: "¿Cómo cambio mi correo?",
      }),
    });
    expect(enviado.status).toBe(201);
    const [f] = await e.dueno<{ id: string }>(
      "select id from control.mensaje_a_coddvisor where cuenta_id = $1",
      [cuenta],
    );
    const ruta = `${PANEL}/mensajes/${f?.id}`;
    const marcar = { method: "POST" };
    for (const n of [quien, await delEquipo("solo_cifras")]) {
      expect((await n.pedir(ruta)).status).toBe(404);
      expect((await n.pedir(`${ruta}/respondido`, marcar)).status).toBe(404);
    }
    // Recién entrada con Google y sin el código: ve que llegó, y no lo abre ni lo marca (R50).
    const sinCodigo = await entrar(e);
    await e.dueno(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'administrador', now() - interval '1 minute', 'talento', 'piso')",
      [sinCodigo.cuenta],
    );
    const avisada = (await (await sinCodigo.n.pedir(PARTES.cola)).json()) as {
      mensajes: { id: string }[];
    };
    expect(avisada.mensajes.map((m) => m.id)).toContain(f?.id);
    expect((await sinCodigo.n.pedir(ruta)).status).toBe(404);
    expect((await sinCodigo.n.pedir(`${ruta}/respondido`, marcar)).status).toBe(404);
    const administra = await delEquipo("administrador");
    expect((await administra.pedir(ruta)).status).toBe(200);
    const revisa = await delEquipo("revisor");
    const cola = (await (await revisa.pedir(PARTES.cola)).json()) as { mensajes: { id: string }[] };
    expect(cola.mensajes.map((m) => m.id)).toContain(f?.id);
    expect((await revisa.pedir(ruta)).status).toBe(200);
    expect((await revisa.pedir(`${ruta}/respondido`, marcar)).status).toBe(200);
    expect((await administra.pedir(`${ruta}/respondido`, marcar)).status).toBe(409);
  });

  it("RF-TAL-47, RNF-SEG-01: con otra cuenta abierta en otra pestaña, el mensaje no sale a nombre de esa persona", async () => {
    const ana = await entrar(e);
    // La sesión del navegador ya es de Beto; la pestaña sigue siendo de Ana.
    const beto = await entrar(e);
    const enviarDesde = (cuenta: string) =>
      beto.n.pedir("/api/talento/mensajes", {
        method: "POST",
        headers: { "x-coddvisor-cuenta": cuenta },
        body: JSON.stringify({
          opId: crypto.randomUUID(),
          pais: "PE",
          asunto: "una_consulta",
          texto: "Una consulta",
        }),
      });
    const guardados = () =>
      e.dueno("select 1 from control.mensaje_a_coddvisor where cuenta_id = $1", [beto.cuenta]);
    expect((await enviarDesde(ana.cuenta)).status).toBe(409);
    expect(await guardados()).toHaveLength(0);
    expect((await enviarDesde(beto.cuenta)).status).toBe(201);
    expect(await guardados()).toHaveLength(1);
  });

  it("RF-TAL-24, RF-TAL-25: una cuenta que no es del equipo no recibe nada, y no sabe qué existe", async () => {
    const { n } = await entrar(e);
    const r = await estados(n);
    expect(r).toEqual({ cifras: 404, negocios: 404, cola: 404, quienes: 404, anotado: 404 });
  });

  it("RF-TAL-06, RF-TAL-24, RF-TAL-25: sin el código, quien administra revisa y ve las cifras hasta 12 horas después de entrar; lo demás, nunca", async () => {
    const { n, cuenta } = await entrar(e);
    await e.dueno(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'administrador', now() - interval '1 minute', 'talento', 'piso')",
      [cuenta],
    );
    const sinCodigo = { quienes: 404, anotado: 404 };
    expect(await estados(n)).toEqual({ cifras: 200, negocios: 200, cola: 200, ...sinCodigo });
    // El menú ofrece lo de su rol; el servidor dice que lo demás no existe.
    await e.dueno(ENVEJECER_SESIONES);
    expect(await estados(n)).toEqual({ cifras: 404, negocios: 404, cola: 404, ...sinCodigo });
  });

  it("RF-TAL-24: las cifras se piden por día, semana o mes, y otro período es un dato inválido", async () => {
    const n = await delEquipo("solo_cifras");
    for (const periodo of ["dia", "semana", "mes"]) {
      const r = await n.pedir(`${PANEL}/cifras?periodo=${periodo}`);
      expect(r.status, periodo).toBe(200);
      const c = (await r.json()) as { serie: unknown[] };
      expect(c.serie.length, periodo).toBeGreaterThan(0);
    }
    expect((await n.pedir(`${PANEL}/cifras?periodo=anio`)).status).toBe(400);
  });
});

describe("RF-TAL-25: por la lista de quién ve el panel no se suma a nadie", () => {
  it("RF-TAL-25: pedir sumar a alguien por /api/equipo/talento/quienes no existe", async () => {
    const n = await delEquipo("administrador");
    const equipoDeTalento = async () =>
      (
        await e.dueno<{ n: number }>(
          "select count(*)::int as n from control.equipo_coddvisor where sistema = 'talento'",
        )
      )[0]?.n ?? 0;
    const antes = await equipoDeTalento();
    for (const metodo of ["POST", "PUT", "PATCH", "DELETE"]) {
      const r = await n.pedir(`${PANEL}/quienes`, {
        method: metodo,
        body: JSON.stringify({ correo: "otra@ejemplo.test", rol: "administrador" }),
      });
      expect([404, 405], metodo).toContain(r.status);
    }
    expect(await equipoDeTalento()).toBe(antes);
  });
});

describe("RF-TAL-04: la lista de negocios dice lo que se sabe de su RUC", () => {
  it("RF-TAL-04: un negocio con su aviso a la vista figura con su RUC activo y habido y desde cuándo", async () => {
    const g = await negocio(e);
    await avisoVisible(e, g);
    const n = await delEquipo("revisor");
    const r = await n.pedir(`${PANEL}/negocios`);
    expect(r.status, await r.clone().text()).toBe(200);
    const { negocios } = (await r.json()) as {
      negocios: { id: string; situacionDelRuc: string | null; desde: string | null }[];
      cursor: string | null;
    };
    const este = negocios.find((x) => x.id === g.negocioId);
    expect(este?.situacionDelRuc).toBe("activo_y_habido");
    expect(este?.desde).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("RF-TAL-06, RF-TAL-14 y RF-TAL-17: un caso de cada tipo se decide desde el panel, con su motivo cuando corresponde", () => {
  /** El caso pendiente de un aviso en la cola: la cola no muestra el id del aviso. */
  const casoPendienteDe = async (aviso: string, motivoDeEntrada: string) =>
    (
      await e.dueno<{ id: string }>(
        "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = $2 and situacion = 'pendiente'",
        [aviso, motivoDeEntrada],
      )
    )[0];

  /** El motivo del equipo, de su lista cerrada. */
  const motivo = async () =>
    (
      await e.dueno<{ codigo: string }>(
        "select codigo from empleo.motivo_del_equipo where estado = 'activo' order by orden limit 1",
      )
    )[0]?.codigo as string;

  it("RF-TAL-06: el primer aviso de un negocio se rechaza con su motivo; sin motivo, no", async () => {
    const g = await negocio(e);
    const id = crypto.randomUUID();
    await g.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify({
        id,
        opId: crypto.randomUUID(),
        establecimientoId: g.localId,
        oficio: "cocina",
        puesto: "Ayudante de cocina",
        tareas: "Picar, lavar y ordenar la cocina.",
        pideExperiencia: false,
        opciones: [
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ],
      }),
    });
    await g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    const n = await delEquipo("revisor");
    const caso = await casoPendienteDe(id, "primer_aviso");
    expect(caso).toBeDefined();
    const sinMotivo = await n.pedir(`${PANEL}/revisiones/${caso?.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "rechazar" }),
    });
    expect(sinMotivo.status).toBe(400);
    const r = await n.pedir(`${PANEL}/revisiones/${caso?.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "rechazar", motivo: await motivo() }),
    });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(((await r.json()) as { situacion: string }).situacion).toBe("rechazada");
  });

  it("RF-TAL-14: el negocio que canceló tres entrevistas aceptadas entra a la cola, y el panel lo aprueba sin motivo", async () => {
    const c = await postulacionCon(e);
    const otra = async () => {
      const p = await personaConPerfil(e);
      const id = await postulada(e, p, c.aviso);
      const { version } = (await (await leer(c.g, id)).json()) as { version: number };
      expect((await responder(c.g, id, "me_interesa", version, null)).status).toBe(200);
      return { ...c, p, id };
    };
    for (const x of [c, await otra(), await otra()]) {
      const entrevista = await aceptada(x.g, x.p, x.id);
      const s = (await (await seguimiento(x.g, x.id)).json()) as {
        entrevista: { version: number } | null;
      };
      const r = await cancelarDelNegocio(x.g, entrevista, s.entrevista?.version ?? 0);
      expect(r.status, await r.clone().text()).toBe(200);
    }
    const n = await delEquipo("revisor");
    const caso = (
      await e.dueno<{ id: string }>(
        "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'cancelaciones' and situacion = 'pendiente'",
        [c.g.negocioId],
      )
    )[0];
    expect(caso).toBeDefined();
    const r = await n.pedir(`${PANEL}/revisiones/${caso?.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "aprobar" }),
    });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toEqual({ id: caso?.id, situacion: "revisada" });
  });

  it("RF-TAL-17: un aviso reportado se retira con su motivo desde el panel", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const reporte = await (await entrar(e)).n.pedir(
      `/api/talento/publico/avisos/${aviso}/reportes`,
      {
        method: "POST",
        headers: { "cf-connecting-ip": "203.0.113.9" },
        body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "no_es_un_trabajo" }),
      },
    );
    expect(reporte.status, await reporte.clone().text()).toBe(202);
    const n = await delEquipo("revisor");
    const caso = await casoPendienteDe(aviso, "reporte");
    expect(caso).toBeDefined();
    const r = await n.pedir(`${PANEL}/revisiones/${caso?.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "rechazar", motivo: await motivo() }),
    });
    expect(r.status, await r.clone().text()).toBe(200);
  });
});

describe("RF-TAL-16: el caso de un local cuya dirección se borró (R21, T41)", () => {
  it("RF-TAL-16: el caso y la cola se leen sin el nombre, la dirección ni el distrito", async () => {
    const g = await negocio(e);
    const { id: aviso } = await avisoEnviado(g);
    const [caso] = await e.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1",
      [aviso],
    );
    const post = (ruta: string) =>
      g.n.pedir(ruta, {
        method: "POST",
        body: JSON.stringify({ opId: crypto.randomUUID() }),
      });
    expect((await post("/api/talento/olvidarme")).status).toBe(200);
    expect((await olvidarLocales(g)).status).toBe(200);
    const revisor = await delEquipo("revisor");
    const r = await revisor.pedir(`${PANEL}/revisiones/${caso?.id}`);
    expect(r.status, await r.clone().text()).toBe(200);
    const leido = (await r.json()) as Record<string, unknown>;
    expect(leido).toMatchObject({ situacion: "cerrada_por_el_negocio", distrito: null });
    expect(leido.direccionDelLocal).toMatchObject({
      nombre: null,
      direccion: null,
    });
  });
});
