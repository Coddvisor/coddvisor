// Revisión adversaria de R2 (ola 5): carreras y repeticiones de publicar,
// cerrar, la revisión del equipo y el segundo paso, sobre la imagen de
// Supabase (PostgreSQL 17). Cada prueba fuerza el orden con un candado que
// toma la prueba y suelta cuando las dos esperan: no depende de la suerte.
import { MIRAR_RAZONES_SOCIALES } from "@coddvisor/base/pruebas";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import { consultaFalsaDelRuc, rucDePrueba, sembrarPeru } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import {
  entornoDePrueba,
  IDENTIFICADORES_DE_PRUEBA,
  Navegador,
  negocioEnPeru,
  perfil,
  permitirAlta,
} from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

type Consulta = {
  consultar(ruc: string): Promise<{
    situacion: "activo_y_habido" | "no_habido" | "de_baja" | "no_existe";
    personaNatural: boolean;
  } | null>;
};

let b: BaseDeSupabase;
let conexion: Conexion;
let google: GoogleFalso;
let app: ReturnType<typeof crearApp>;
let consulta: Consulta & { caida?(v: boolean): void } = consultaFalsaDelRuc();

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  const entorno = entornoDePrueba();
  b = await baseDeSupabase(entorno);
  await sembrarPeru((q, v) => b.dueno.unsafe(q, v as never[]));
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
  conexion = await conexionPostgres(url, urlAutenticacion);
  app = crearApp({
    identificadores: IDENTIFICADORES_DE_PRUEBA,
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
    consultas: { PE: { consultar: (ruc) => consulta.consultar(ruc) } },
  });
});

beforeEach(() => {
  consulta = consultaFalsaDelRuc();
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await conexion?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
});

/** Espera a que n conexiones distintas esperen un candado (de cualquier tipo). */
async function esperarEsperas(n: number) {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(distinct pid)::int as n from pg_locks where not granted`;
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`No llegaron ${n} esperas`);
}

async function personaQueEntro(): Promise<Navegador> {
  const p = perfil();
  await permitirAlta((q, v) => b.dueno.unsafe(q, v as never[]), p.email);
  const n = new Navegador(app);
  await n.entrar(google, p);
  return n;
}

interface Negocio {
  n: Navegador;
  negocioId: string;
  localId: string;
}

async function negocioQuePublica(): Promise<Negocio> {
  const n = await personaQueEntro();
  const r = await n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(rucDePrueba())),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  const { negocioId } = (await r.json()) as { negocioId: string };
  const { locales } = (await (await n.pedir("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  return { n, negocioId, localId: locales[0]?.id ?? "" };
}

const datos = (g: Negocio, puesto: string, sueldo = "1300.00") => ({
  opId: crypto.randomUUID(),
  establecimientoId: g.localId,
  oficio: "cocina",
  puesto,
  tareas: "Picar, lavar y ordenar la cocina.",
  pideExperiencia: false,
  opciones: [{ sueldo, unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 }],
});

async function guardar(g: Negocio, puesto = "Ayudante de cocina") {
  const id = crypto.randomUUID();
  const r = await g.n.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({ id, ...datos(g, puesto) }),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return id;
}

const publicar = (g: Negocio, id: string, opId: string = crypto.randomUUID()) =>
  g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
    method: "POST",
    body: JSON.stringify({ opId }),
  });

const cerrar = (g: Negocio, id: string, opId: string = crypto.randomUUID()) =>
  g.n.pedir(`/api/talento/avisos/${id}/cerrar`, {
    method: "POST",
    body: JSON.stringify({ opId, motivo: "termino", desde: "en_revision" }),
  });

/** Una persona del equipo con su app anotada; devuelve el navegador y el secreto. */
async function delEquipoConApp(): Promise<{ n: Navegador; secreto: Uint8Array; cuenta: string }> {
  const n = await personaQueEntro();
  const { id: cuenta } = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  await b.dueno.unsafe(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 minute', 'talento', 'piso')",
    [cuenta],
  );
  const anotada = await n.pedir("/api/equipo/segundo-paso/app", { method: "POST" });
  expect(anotada.status).toBe(201);
  const { direccion } = (await anotada.json()) as { direccion: string };
  return { n, secreto: deBase32(new URL(direccion).searchParams.get("secret") ?? ""), cuenta };
}

async function delEquipo(): Promise<Navegador> {
  const { n, secreto } = await delEquipoConApp();
  const r = await n.pedir("/api/equipo/segundo-paso", {
    method: "POST",
    body: JSON.stringify({ codigo: codigoDelPaso(secreto, pasoDe(Date.now())) }),
  });
  expect(r.status).toBe(204);
  return n;
}

/** El caso pendiente del aviso, con la razón social de su empresa ya mirada: se puede aprobar. */
async function casoDe(aviso: string): Promise<string> {
  await b.dueno.unsafe(MIRAR_RAZONES_SOCIALES);
  const [f] = await b.dueno<{ id: string }[]>`
    select id from control.revision_del_equipo where aviso_id = ${aviso} and situacion = 'pendiente'`;
  if (!f) throw new Error("sin caso pendiente");
  return f.id;
}

const resolver = (equipo: Navegador, caso: string, decision: "aprobar" | "rechazar") =>
  equipo.pedir(`/api/equipo/talento/revisiones/${caso}/resolver`, {
    method: "POST",
    body: JSON.stringify(
      decision === "aprobar" ? { decision } : { decision, motivo: "discrimina" },
    ),
  });

async function situacionDe(negocio: string, aviso: string) {
  const [f] = await b.dueno<{ situacion: string }[]>`
    select situacion from empleo.aviso where tenant_id = ${negocio} and id = ${aviso}`;
  return f?.situacion;
}

const fichaPublica = (id: string) => new Navegador(app).pedir(`/api/talento/publico/avisos/${id}`);

describe("RF-TAL-06: aprobar mientras el negocio cierra", () => {
  it("RF-TAL-06: un aviso que el negocio cerró no sale al público porque el equipo lo aprobó a la vez", async () => {
    const g = await negocioQuePublica();
    const aviso = await guardar(g);
    expect((await (await publicar(g, aviso)).json()) as unknown).toMatchObject({
      situacion: "en_revision",
    });
    const caso = await casoDe(aviso);
    const equipo = await delEquipo();

    // Cerrar actualiza el aviso y después toca empleo.aviso_publicado: la
    // prueba traba esa tabla para que cerrar quede a medio camino, con la
    // fila del aviso trabada y sin confirmar.
    const traba = await b.dueno.reserve();
    await traba`begin`;
    await traba`lock table empleo.aviso_publicado in exclusive mode`;
    const cerrado = cerrar(g, aviso);
    await esperarEsperas(1);
    // Aprobar espera el candado del negocio, que cerrar tomó primero.
    const aprobado = resolver(equipo, caso, "aprobar");
    await esperarEsperas(2);
    await traba`commit`;
    traba.release();

    const [rc, ra] = await Promise.all([cerrado, aprobado]);
    expect(rc.status).toBe(200);
    // Al soltar el candado, el caso ya está retirado: la aprobación no aprueba nada.
    expect(ra.status).toBe(409);
    // El negocio cerró y se le respondió «cerrado»: debe seguir cerrado y fuera de lo público.
    expect(await situacionDe(g.negocioId, aviso)).toBe("cerrado");
    expect((await fichaPublica(aviso)).status).toBe(404);
  });
});

describe("RF-TAL-06: cerrar un aviso en revisión y volver a publicarlo", () => {
  it("RF-TAL-06: un aviso cerrado mientras esperaba al equipo se puede volver a publicar", async () => {
    const g = await negocioQuePublica();
    const aviso = await guardar(g);
    expect((await publicar(g, aviso)).status).toBe(200);
    expect((await cerrar(g, aviso)).status).toBe(200);
    const otra = await publicar(g, aviso);
    // Hoy: 500 (23505 en revision_del_equipo_una_pendiente), y el mismo error en cada reintento.
    expect(otra.status, await otra.clone().text()).toBe(200);
  });
});

describe("RF-TAL-04: una consulta del RUC vieja no pisa una nueva", () => {
  it("RF-TAL-04: si la consulta más reciente dijo no habido, una más vieja que llega después no publica", async () => {
    const g = await negocioQuePublica();
    // El primer aviso, aprobado: lo que sigue sale sin cola.
    const primero = await guardar(g, "Mesero");
    expect((await publicar(g, primero)).status).toBe(200);
    const equipo = await delEquipo();
    expect((await resolver(equipo, await casoDe(primero), "aprobar")).status).toBe(200);
    expect((await fichaPublica(primero)).status).toBe(200);

    const x = await guardar(g, "Cajera o cajero");
    const y = await guardar(g, "Repartidor");

    // La consulta de A empieza primero (dice activo y habido) y tarda.
    let soltarA!: () => void;
    const aEmpezo = Promise.withResolvers<void>();
    let llamadas = 0;
    consulta = {
      async consultar() {
        llamadas++;
        if (llamadas === 1) {
          aEmpezo.resolve();
          await new Promise<void>((r) => {
            soltarA = r;
          });
          return { situacion: "activo_y_habido", personaNatural: false };
        }
        return { situacion: "no_habido", personaNatural: false };
      },
    };
    const a = publicar(g, x);
    await aEmpezo.promise;
    // B consulta después, la SUNAT ya dice no habido: se anota, pausa y se rechaza.
    const rb = await publicar(g, y);
    expect(rb.status).toBe(422);
    expect((await fichaPublica(primero)).status).toBe(404);
    // Llega la respuesta vieja de A.
    soltarA();
    const ra = await a;

    // Lo último que dijo la SUNAT es no habido: A no debe publicar.
    expect(ra.status, await ra.clone().text()).toBe(422);
    expect((await fichaPublica(x)).status).toBe(404);
    const [ultima] = await b.dueno<{ situacion: string }[]>`
      select situacion from control.verificacion_negocio where negocio_id = ${g.negocioId}
      order by consultado_en desc, id desc limit 1`;
    expect(ultima?.situacion).toBe("no_habido");
  });
});

describe("RF-TAL-05: la misma publicación repetida con su op_id", () => {
  it("RF-TAL-05: repetir publicar con el mismo op_id responde lo mismo aunque la consulta del RUC no responda", async () => {
    const g = await negocioQuePublica();
    const aviso = await guardar(g);
    const opId = crypto.randomUUID();
    const primera = await publicar(g, aviso, opId);
    expect(primera.status).toBe(200);
    const cuerpo = await primera.json();
    consulta.caida?.(true);
    const segunda = await publicar(g, aviso, opId);
    // Hoy: 503. La operación ya se hizo; el reintento debe dar lo mismo.
    expect(segunda.status).toBe(200);
    expect(await segunda.json()).toEqual(cuerpo);
  });
});

describe("RF-TAL-03: dos ediciones del mismo aviso", () => {
  it("RF-TAL-03: quien guarda sobre un aviso que otro cambió después de abrirlo recibe un aviso, no pisa el cambio", async () => {
    const g = await negocioQuePublica();
    const aviso = await guardar(g, "Ayudante de cocina");
    // Dos pestañas (o dos integrantes) abren el mismo borrador.
    const vistoPorA = (await (await g.n.pedir(`/api/talento/avisos/${aviso}`)).json()) as {
      version: number;
    };
    const vistoPorB = (await (await g.n.pedir(`/api/talento/avisos/${aviso}`)).json()) as {
      version: number;
    };
    expect(vistoPorA).toEqual(vistoPorB);
    const ra = await g.n.pedir(`/api/talento/avisos/${aviso}`, {
      method: "PUT",
      body: JSON.stringify({
        ...datos(g, "Ayudante de cocina", "1800.00"),
        version: vistoPorA.version,
      }),
    });
    expect(ra.status).toBe(200);
    // B no vio el sueldo nuevo de A y guarda el puesto con el sueldo viejo.
    const rb = await g.n.pedir(`/api/talento/avisos/${aviso}`, {
      method: "PUT",
      body: JSON.stringify({
        ...datos(g, "Ayudante de cocina y caja", "1300.00"),
        version: vistoPorB.version,
      }),
    });
    expect(rb.status).toBe(409);
    const [f] = await b.dueno<{ sueldo: string }[]>`
      select sueldo::text from empleo.aviso_opcion where tenant_id = ${g.negocioId}
        and aviso_id = ${aviso} and estado = 'activo'`;
    expect(f?.sueldo).toBe("1800.00");
  });
});

describe("RF-TAL-06: anotar otra app de códigos mientras se confirma la primera", () => {
  it("RF-TAL-06: una app de códigos ya confirmada no se reemplaza desde la aplicación", async () => {
    const { n, secreto, cuenta } = await delEquipoConApp();
    const [sesion] = await b.dueno<{ id: string }[]>`
      select id from control.sesion where cuenta_id = ${cuenta} and estado = 'activo'
      order by creado_en desc limit 1`;
    // dar_segundo_paso confirma la app y después anota el paso dado, que mira
    // la sesión: la prueba traba la sesión para que quede a medio camino.
    const traba = await b.dueno.reserve();
    await traba`begin`;
    await traba`select 1 from control.sesion where id = ${sesion?.id ?? ""} for update`;
    const dado = n.pedir("/api/equipo/segundo-paso", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelPaso(secreto, pasoDe(Date.now())) }),
    });
    await esperarEsperas(1);
    const otra = n.pedir("/api/equipo/segundo-paso/app", { method: "POST" });
    await esperarEsperas(2);
    await traba`commit`;
    traba.release();
    const [rd, ro] = await Promise.all([dado, otra]);
    expect(rd.status).toBe(204);
    // La app quedó confirmada: anotar otra debe rechazarse (409), como en serie.
    expect(ro.status).toBe(409);
    const filas = await b.dueno<{ situacion: string; estado: string }[]>`
      select situacion, estado from control.segundo_paso where cuenta_id = ${cuenta} order by creado_en`;
    expect(filas.filter((f) => f.estado === "activo")).toEqual([
      { situacion: "activo", estado: "activo" },
    ]);
  });
});
