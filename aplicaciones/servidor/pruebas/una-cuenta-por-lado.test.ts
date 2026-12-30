// Una cuenta para cada lado, por las rutas del servidor (RF-TAL-60, R53): qué se
// lee antes de cruzar, con qué error se frena y que nada de esto le dice a un
// negocio que alguien de su equipo busca trabajo. Las reglas se prueban en
// paquetes/base/pruebas/una-cuenta-por-lado.test.ts.
import { ENCABEZADO_DE_LA_CUENTA } from "@coddvisor/identidad/contratos/pestana";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador, negocioDePrueba, negocioEnPeru } from "./apoyo.ts";
import {
  codigoDelEnlace,
  conPlan,
  darSegundoPaso,
  invitada,
  invitar,
} from "./integrantes-apoyo.ts";
import {
  avisoVisible,
  entrar,
  escenarioEnPGlite,
  guardarPerfil,
  type Negocio,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  postular,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;
let g: Negocio;
let otro: Negocio;
let aviso: string;

const regla = (encendida: boolean) =>
  e.dueno("update empleo.politica set valor = $1 where clave = 'talento.una_cuenta_por_lado'", [
    encendida ? 1 : 0,
  ]);

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
  g = await negocio(e);
  otro = await negocio(e);
  aviso = await avisoVisible(e, otro);
  await conPlan(e, g);
  await darSegundoPaso(e, g.n);
  await regla(true);
});
afterAll(async () => {
  await e.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

const leer = async <T>(p: Persona, ruta: string): Promise<T> => {
  const r = await p.n.pedir(ruta);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as T;
};
const miLado = (p: Persona) => leer<Record<string, unknown>>(p, "/api/talento/mi-lado");
const mandar = (p: Persona, ruta: string, cuerpo?: unknown) =>
  p.n.pedir(ruta, { method: "POST", ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}) });
const AVISO = "/api/talento/perfil/aviso-de-borrado";
/** Leer que su perfil se borra, diciendo de qué cuenta es la pestaña. */
const leerElAviso = (p: Persona, cuenta = p.cuenta) =>
  p.n.pedir(AVISO, { method: "POST", headers: { [ENCABEZADO_DE_LA_CUENTA]: cuenta } });

async function invitarA(p: Persona): Promise<string> {
  const { correo } = await leer<{ correo: string }>(p, "/api/cuenta");
  const r = await invitar(g, correo, "encargado", g.localId);
  expect(r.status, await r.clone().text()).toBe(201);
  return codigoDelEnlace(((await r.json()) as { enlace: string }).enlace);
}

describe("RF-TAL-60: una cuenta para cada lado, por sus rutas", () => {
  it("RF-TAL-60, EX-04: la dueña no postula ni guarda un perfil, y su cuenta dice de qué lado está", async () => {
    expect(await problema(await guardarPerfil(g))).toMatchObject({
      status: 409,
      clave: "talento.errores.cuenta_de_un_negocio",
    });
    expect(await problema(await postular(e, g, aviso))).toMatchObject({
      status: 409,
      clave: "talento.errores.cuenta_de_un_negocio",
    });
    expect(await leer(g, "/api/cuenta")).toMatchObject({
      trabajaEnUnNegocio: true,
      unaCuentaPorLado: true,
    });
  });

  it("RF-TAL-60, RF-TAL-02, EX-04: quien tiene su perfil no registra un negocio", async () => {
    const p = await personaConPerfil(e);
    expect(await miLado(p)).toEqual({
      rige: true,
      trabaja: false,
      tienePerfil: true,
      enCurso: 0,
      puedeRegistrar: false,
      porAvisar: false,
      seBorraEl: null,
    });
    expect(await problema(await mandar(p, "/api/negocios", negocioDePrueba()))).toMatchObject({
      status: 409,
      clave: "talento.errores.cuenta_que_busca_trabajo",
    });
  });

  it("RF-TAL-60, RF-TAL-18: lee qué se retira, acepta con esa marca, y sin ella se le pide leerlo", async () => {
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    const codigo = await invitarA(p);
    const r = await mandar(p, "/api/invitaciones/aceptar", { codigo });
    expect(await problema(r)).toMatchObject({
      status: 409,
      clave: "talento.errores.lea_lo_que_se_retira",
    });
    const leido = await leer<{ retira: number; guardaElPerfil: boolean; enterado: string }>(
      p,
      `/api/talento/al-aceptar/${g.negocioId}`,
    );
    expect(leido).toMatchObject({ retira: 1, guardaElPerfil: true });
    const bien = await mandar(p, "/api/invitaciones/aceptar", {
      codigo,
      enterado: leido.enterado,
    });
    expect(bien.status, await bien.clone().text()).toBe(200);
    const [f] = await e.dueno<{ situacion: string }>(
      "select situacion from empleo.postulacion where id = $1",
      [id],
    );
    expect(f?.situacion).toBe("retirada");
    expect(await miLado(p)).toMatchObject({ trabaja: true, tienePerfil: true, enCurso: 0 });

    // Lo que su negocio lee de su equipo es igual que de quien nunca buscó trabajo.
    const sinPerfil = await invitada(e, g, "encargado", g.localId);
    const { integrantes } = await leer<{ integrantes: Record<string, unknown>[] }>(
      g,
      "/api/negocio/integrantes",
    );
    const de = (cuenta: string) => integrantes.find((i) => i.cuentaId === cuenta) ?? {};
    const suyo = de(p.cuenta);
    expect(Object.keys(suyo).sort()).toEqual(Object.keys(de(sinPerfil.cuenta)).sort());
    expect(suyo.version).toBe(de(sinPerfil.cuenta).version);
  });

  it("RF-TAL-60: sin una invitación vigente, lo que se retira responde 404, exista o no el negocio", async () => {
    const p = await personaConPerfil(e);
    await postulada(e, p, aviso);
    for (const id of [otro.negocioId, crypto.randomUUID()])
      expect(await problema(await p.n.pedir(`/api/talento/al-aceptar/${id}`))).toMatchObject({
        status: 404,
        clave: "talento.errores.no_encontrado",
      });
    expect((await p.n.pedir("/api/talento/al-aceptar/no-es-un-id")).status).toBe(400);
  });

  it("RF-TAL-60, RF-TAL-20: la dueña lee que su perfil se borra y la fecha queda; a los demás, 409", async () => {
    await regla(false);
    const duena = await negocio(e);
    expect((await guardarPerfil(duena)).status).toBe(200);
    await regla(true);
    // Sin decir de qué cuenta es la pestaña, o con otra, no se fija nada.
    expect((await mandar(duena, AVISO)).status).toBe(400);
    expect((await leerElAviso(duena, g.cuenta)).status).toBe(409);
    expect(await miLado(duena)).toMatchObject({ porAvisar: true, seBorraEl: null });
    const primera = (await (await leerElAviso(duena)).json()) as { seBorraEl: string };
    expect(await (await leerElAviso(duena)).json()).toEqual(primera);
    expect(await miLado(duena)).toMatchObject({ porAvisar: false, seBorraEl: primera.seBorraEl });

    const empleada = await invitada(e, g, "encargado", g.localId);
    expect(await problema(await leerElAviso(empleada))).toMatchObject({
      status: 409,
      clave: "talento.errores.sin_perfil_por_borrar",
    });
  });

  it("RF-TAL-60: sin sesión, nada; y con la pestaña de otra cuenta, su lado no se dice", async () => {
    const nadie = new Navegador(e.app);
    expect((await nadie.pedir("/api/talento/mi-lado")).status).toBe(403);
    expect((await nadie.pedir(AVISO, { method: "POST" })).status).toBe(403);
    expect((await nadie.pedir(`/api/talento/al-aceptar/${g.negocioId}`)).status).toBe(403);
    const p = await personaConPerfil(e);
    const deOtra = await p.n.pedir("/api/talento/mi-lado", {
      headers: { [ENCABEZADO_DE_LA_CUENTA]: g.cuenta },
    });
    expect(deOtra.status).toBe(409);
  });

  it("RF-TAL-02: con un distrito fuera de la lista, 400, y no dice si ese RUC ya tiene negocio", async () => {
    await e.dueno(
      "insert into nucleo.division_territorial (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente) values ('PE', '150101', 'Lima', 'Lima', 'prueba', '2026-01-01') on conflict do nothing",
    );
    const p = await entrar(e);
    for (const ruc of [g.ruc ?? "", rucDePrueba("activo")]) {
      const b = negocioEnPeru(ruc);
      const r = await mandar(p, "/api/negocios", {
        ...b,
        local: { ...b.local, divisionTerritorial: "999999" },
      });
      expect(r.status, ruc).toBe(400);
    }
  });

  it("RF-TAL-60: con la regla apagada, todo sigue como antes", async () => {
    await regla(false);
    try {
      const p = await personaConPerfil(e);
      await postulada(e, p, aviso);
      expect(await miLado(p)).toMatchObject({ rige: false, puedeRegistrar: true });
      const r = await mandar(p, "/api/negocios", negocioDePrueba());
      expect(r.status, await r.clone().text()).toBe(201);
      expect(await leer(await entrar(e), "/api/cuenta")).toMatchObject({
        trabajaEnUnNegocio: false,
        unaCuentaPorLado: false,
      });
    } finally {
      await regla(true);
    }
  });
});
