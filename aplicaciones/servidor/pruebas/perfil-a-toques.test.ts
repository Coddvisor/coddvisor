// RF-TAL-53 y RF-TAL-30 (R45, T8): el perfil a toques por las rutas del
// servidor, con las listas del Perú ya sembradas: pedir las listas, guardar,
// volver a leer, y lo que recibe el negocio.
import { MiPerfil, PostulacionLeida } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { LISTAS_DEL_PERFIL, REQUISITOS } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import {
  avisoVisible,
  type DatosDelPerfil,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  guardarPerfil,
  leer,
  negocio,
  PERFIL_COMPLETO,
  type Persona,
  postulada,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

const anonimo = () => new Navegador(e.app);
const ruta = (pais: string, que: string) => `/api/talento/publico/paises/${pais}/${que}`;
const LO_ELEGIDO: DatosDelPerfil = {
  pais: "PE",
  distritoCodigo: "150132",
  oficios: ["panaderia", "almacen"],
  estudios: "secundaria_completa",
  aniosDeExperiencia: "n_1_3_anos",
  trabajosAnteriores: [{ oficio: "panaderia", negocio: "panaderia", tiempo: "n_1_3_anos" }],
  horarios: ["mananas", "madrugadas"],
  jornadas: ["por_turnos"],
  distritosDondePuede: ["150132", "150103"],
  sabeHacer: ["masas_y_horno", "atender_clientes"],
  puedeEmpezarYa: true,
};

async function leerPerfil(p: Persona) {
  const r = await p.n.pedir("/api/talento/perfil");
  expect(r.status).toBe(200);
  // Lo que sale cumple el contrato, también lo nuevo.
  const { perfil } = MiPerfil.parse(await r.json());
  if (!perfil) throw new Error("no tiene perfil");
  return perfil;
}

describe("RF-TAL-53 y RF-TAL-30: las listas de un país, sin sesión y con caché", () => {
  it("RF-TAL-53: el Perú da sus opciones en su orden y los topes", async () => {
    const r = await anonimo().pedir(ruta("PE", "perfil"));
    expect(r.status, await r.clone().text()).toBe(200);
    expect(r.headers.get("cache-control")).toMatch(/^public, max-age=\d+, s-maxage=\d+$/);
    expect(r.headers.getSetCookie()).toEqual([]);
    const l = (await r.json()) as {
      topes: unknown;
      opciones: { lista: string; codigo: string; nombre: string }[];
    };
    expect(l.topes).toEqual({
      oficios: 5,
      trabajosAnteriores: 3,
      distritos: 5,
      diasDeEmpezarYa: 14,
    });
    for (const [lista, opciones] of Object.entries(LISTAS_DEL_PERFIL))
      expect(
        l.opciones.filter((o) => o.lista === lista).map((o) => [o.codigo, o.nombre]),
        lista,
      ).toEqual(opciones);
  });

  it("RF-TAL-30: los requisitos dicen sus oficios, sus grupos y si van en un perfil", async () => {
    const r = await anonimo().pedir(ruta("PE", "requisitos"));
    expect(r.status, await r.clone().text()).toBe(200);
    expect(r.headers.get("cache-control")).toMatch(/^public,/);
    const { requisitos } = (await r.json()) as {
      requisitos: { codigo: string; oficios: string[]; grupos: string[]; vaEnElPerfil: boolean }[];
    };
    expect(requisitos.map((x) => x.codigo)).toEqual(REQUISITOS.map((x) => x.codigo));
    const de = (c: string) => requisitos.find((x) => x.codigo === c);
    expect(de("atender_clientes")?.oficios).toEqual([]);
    expect(de("carne_de_sanidad")).toMatchObject({
      oficios: ["cocina", "mesas", "panaderia"],
      grupos: ["indispensable", "suma"],
      vaEnElPerfil: true,
    });
    // Lo que solo se enseña en el local, y lo que en un perfil se lee mal.
    for (const c of [
      "recetas_de_la_casa",
      "conocer_la_carta",
      "conocer_los_productos",
      "fines_de_semana",
    ])
      expect(de(c)?.vaEnElPerfil, c).toBe(false);
  });

  it("RF-TAL-53: un país sin listas responde vacío, y uno mal escrito, 400", async () => {
    const listas = await anonimo().pedir(ruta("XA", "perfil"));
    expect(((await listas.json()) as { opciones: unknown[] }).opciones).toEqual([]);
    const requisitos = await anonimo().pedir(ruta("XA", "requisitos"));
    expect(await requisitos.json()).toEqual({ pais: "XA", requisitos: [] });
    for (const que of ["perfil", "requisitos"])
      expect((await anonimo().pedir(ruta("pe", que))).status).toBe(400);
  });
});

describe("RF-TAL-53: guardar y volver", () => {
  it("RF-TAL-53: lo elegido sigue al volver, y una web de antes guarda y no borra lo nuevo", async () => {
    const p = await entrar(e);
    const r = await guardarPerfil(p, { ...PERFIL_COMPLETO, ...LO_ELEGIDO });
    expect(r.status, await r.clone().text()).toBe(200);
    const guardado = await leerPerfil(p);
    const { distritosDondePuede, ...resto } = LO_ELEGIDO;
    expect(guardado).toMatchObject(resto);
    expect(guardado.distritosDondePuede?.map((d) => d.codigo)).toEqual(distritosDondePuede);
    expect(guardado.distrito).toBe("San Juan de Lurigancho, Lima");
    expect(guardado.retiradas).toEqual([]);

    // La web de antes manda sus siete campos y nada más.
    const deAntes = {
      ...PERFIL_COMPLETO,
      distrito: guardado.distrito as string,
      oficios: guardado.oficios,
      celular: "911222333",
    };
    expect((await guardarPerfil(p, deAntes, guardado.version)).status).toBe(200);
    expect(await leerPerfil(p)).toEqual({
      ...guardado,
      celular: "911222333",
      version: guardado.version + 1,
    });
  });

  it("RF-TAL-53: pasarse de un tope dice cuál y su máximo; lo que no está en su lista o trae de más, datos inválidos", async () => {
    const p = await entrar(e);
    const [trabajo] = LO_ELEGIDO.trabajosAnteriores ?? [];
    if (!trabajo) throw new Error("falta el trabajo de la prueba");
    // Una web de antes, abierta en el celular, deja marcar los diez: el servidor dice el máximo.
    const seis = ["tienda", "cocina", "mesas", "caja", "reparto", "almacen"];
    const deAntes = await guardarPerfil(await entrar(e), { ...PERFIL_COMPLETO, oficios: seis });
    expect(deAntes.status).toBe(422);
    expect(await problema(deAntes)).toMatchObject({
      clave: "talento.errores.tope_del_perfil",
      detalle: ["oficios", "5"],
    });
    const r = await guardarPerfil(p, {
      ...PERFIL_COMPLETO,
      pais: "PE",
      trabajosAnteriores: [trabajo, trabajo, trabajo, trabajo],
    });
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.tope_del_perfil",
      detalle: ["trabajosAnteriores", "3"],
    });
    for (const malo of [
      { pais: "PE", estudios: "doctorado" },
      { estudios: "primaria" },
      { pais: "PE", horarios: ["mananas", "mananas"] },
      { pais: "PE", trabajosAnteriores: [{ ...trabajo, nombre: "Panadería de Rosa" }] },
      { pais: "PE", sabeHacer: ["conocer_los_productos"] },
    ] as DatosDelPerfil[]) {
      const m = await guardarPerfil(p, { ...PERFIL_COMPLETO, ...malo });
      expect(m.status, JSON.stringify(malo)).toBe(400);
      expect((await problema(m)).clave).toBe("talento.errores.datos_invalidos");
    }
  });
});

describe("RF-TAL-10 y RF-TAL-53: lo que recibe el negocio", () => {
  it("RF-TAL-10: con el consentimiento que lo dice, la copia lleva lo elegido por su nombre, y nunca el correo, el celular ni la fecha de nacimiento", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const antes = await entrar(e);
    await guardarPerfil(antes, { ...PERFIL_COMPLETO, ...LO_ELEGIDO });
    // Quien postuló cuando regía la versión 1.
    const regir = (estado: string) =>
      e.dueno("update empleo.consentimiento_version set estado = $1 where numero = 2", [estado]);
    let conLaUno: string;
    await regir("inactivo");
    try {
      conLaUno = await postulada(e, antes, aviso);
    } finally {
      await regir("activo");
    }
    {
      // La misma persona, ya con la versión 2, en otro aviso: ahora sí viaja lo elegido, y lo que envió antes no cambia.
      const p = antes;
      const id = await postulada(e, p, await avisoVisible(e, g));
      const { copia } = PostulacionLeida.parse(await (await leer(g, id)).json());
      expect(copia).toEqual({
        nombre: PERFIL_COMPLETO.nombre,
        distrito: "San Juan de Lurigancho, Lima",
        oficios: ["panaderia", "almacen"],
        experiencia: PERFIL_COMPLETO.experiencia,
        presentacion: PERFIL_COMPLETO.presentacion,
        estudios: "Secundaria completa",
        aniosDeExperiencia: "De 1 a 3 años",
        trabajosAnteriores: [
          { oficio: "panaderia", negocio: "Panadería", tiempo: "De 1 a 3 años" },
        ],
        horarios: ["Mañanas", "Madrugadas"],
        jornadas: ["Por turnos"],
        distritosDondePuede: ["San Juan de Lurigancho, Lima", "Ate, Lima"],
        sabeHacer: ["Atender a los clientes", "Preparar masas y hornear"],
        puedeEmpezarYa: true,
      });
      // La persona lee lo mismo en «Lo que envió».
      const mia = await p.n.pedir(`/api/talento/mis-postulaciones/${id}`);
      expect(((await mia.json()) as { copia: unknown }).copia).toEqual(copia);
      const vieja = PostulacionLeida.parse(await (await leer(g, conLaUno)).json()).copia;
      expect(Object.keys(vieja ?? {}).sort()).toEqual([
        "distrito",
        "experiencia",
        "nombre",
        "oficios",
        "presentacion",
      ]);
    }
  });
});
