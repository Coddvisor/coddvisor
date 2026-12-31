// RF-TAL-54 (R46, T13 a T15): la ficha del negocio por sus rutas, con el servidor
// entero. Contrato:
// - Quien administra la guarda; el encargado y el vendedor la leen, sin el RUC de
//   una persona por ninguna ruta.
// - Cada dato que no sirve dice su campo.
// - Lo público trae lo aprobado y nunca lo que espera, y nadie fuera de «Mi negocio»
//   y del equipo lee un nombre en espera.
import type {
  CambioDeFicha,
  Caso,
  Catalogos,
  Cola,
  FichaDelNegocio,
  FichaPublica,
  LoAnotado,
} from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { entornoDePrueba } from "./apoyo.ts";
import { cambiarSituacion, conPlan, invitada, invitar } from "./integrantes-apoyo.ts";
import {
  avisoEnviado,
  avisoVisible,
  type Escenario,
  entrar,
  equipo,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  olvidarLocales,
  type Persona,
  problema,
  reportado,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google, { entorno: { ...entornoDePrueba(), TALENTO_PAIS: "PE" } });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

const RUTA = "/api/talento/negocio/ficha";
const FRASE = "Ferretería de barrio con diez años en la zona.";
const NUEVO = "Ferretería El Tornillo";
const leer = async (p: Persona) => {
  const r = await p.n.pedir(RUTA);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as FichaDelNegocio;
};
type Escrito = Partial<
  Pick<FichaDelNegocio, "nombre" | "giro" | "desdeAnio" | "tamano" | "frase" | "version">
>;
const mandar = async (p: Persona, cambios: Escrito, opId: string = crypto.randomUUID()) => {
  const f = await leer(p);
  const { version, nombre, giro, desdeAnio, tamano, frase } = f;
  return p.n.pedir(RUTA, {
    method: "PUT",
    body: JSON.stringify({
      opId,
      version,
      nombre: f.enEspera?.nombre ?? nombre,
      giro,
      desdeAnio,
      tamano,
      frase: f.enEspera?.frase ?? frase,
      ...cambios,
    }),
  });
};
const guardar = async (p: Persona, cambios: Escrito) => {
  const r = await mandar(p, cambios);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as FichaDelNegocio;
};
const cancelar = async (p: Persona, id: string | undefined, version?: number) =>
  p.n.pedir(`${RUTA}/cambios/${id}/cancelar`, {
    method: "POST",
    body: JSON.stringify({
      opId: crypto.randomUUID(),
      version: version ?? Math.max((await leer(p)).version, 1),
    }),
  });
const publica = async (aviso: string) => {
  const r = await (await entrar(e)).n.pedir(`/api/talento/publico/avisos/${aviso}`);
  expect(r.status).toBe(200);
  return (await r.json()) as FichaPublica;
};
const DEL_EQUIPO = "/api/equipo/talento/cambios-de-ficha";
const cambio = async (id: string | undefined) =>
  (await (await (await equipo(e)).pedir(`${DEL_EQUIPO}/${id}`)).json()) as CambioDeFicha;
const resolver = async (id: string | undefined, cuerpo: object) =>
  (await equipo(e)).pedir(`${DEL_EQUIPO}/${id}/resolver`, {
    method: "POST",
    body: JSON.stringify(cuerpo),
  });
const cola = async () =>
  (await (await (await equipo(e)).pedir("/api/equipo/talento/revisiones")).json()) as Cola;
/** Un negocio con su primer aviso aprobado y a la vista. */
const aprobado = async (familia?: Parameters<typeof negocio>[1]): Promise<[Negocio, string]> => {
  const g = await negocio(e, familia);
  return [g, await avisoVisible(e, g)];
};

describe("RF-TAL-54: guardar la ficha", () => {
  it("RF-TAL-54: la dueña la lee vacía la primera vez, con sus topes y su RUC", async () => {
    const g = await negocio(e);
    expect(await leer(g)).toEqual({
      version: 0,
      nombre: "Pollería de Prueba",
      giro: null,
      desdeAnio: null,
      tamano: null,
      frase: null,
      puedeCambiar: true,
      loNuevoEspera: false,
      enEspera: null,
      noAprobado: null,
      ruc: { numero: g.ruc, razonSocial: null, situacion: null, esDePersona: false },
      letrasDelNombre: 120,
      letrasDeLaFrase: 160,
      // Desde R58 (RF-TAL-65): todavía sin cifra, y con qué se mide.
      comoResponde: null,
      medicion: { minimoDePersonas: 5, diasParaResponder: 10 },
    });
  });

  it("RF-TAL-54: cada error dice su campo, y nada se guarda", async () => {
    const g = await negocio(e);
    const casos: [Escrito, string, string[]][] = [
      [{ nombre: "  " }, "nombre_vacio", ["nombre"]],
      [{ nombre: "a".repeat(121) }, "nombre_largo", ["nombre", "120"]],
      [{ giro: "banco" }, "giro_no_existe", ["giro"]],
      [{ tamano: "miles" }, "tamano_no_existe", ["tamano"]],
      [{ desdeAnio: new Date().getUTCFullYear() + 1 }, "anio_no_llega", ["desdeAnio"]],
      [{ desdeAnio: 14 }, "anio_no_existe", ["desdeAnio"]],
      [{ frase: "a".repeat(161) }, "frase_larga", ["frase", "160"]],
      [{ frase: "Llámenos al 987 654 321" }, "frase_con_contacto", ["frase"]],
      [{ frase: "Escriba a hola@tornillo.pe" }, "frase_con_contacto", ["frase"]],
    ];
    for (const [cambios, clave, detalle] of casos) {
      const r = await mandar(g, cambios);
      expect(r.status, JSON.stringify(cambios)).toBe(422);
      expect(await problema(r)).toMatchObject({ clave: `talento.errores.ficha.${clave}`, detalle });
    }
    const mal = await g.n.pedir(RUTA, { method: "PUT", body: JSON.stringify({ nombre: "Uno" }) });
    expect(mal.status).toBe(400);
    expect((await leer(g)).version).toBe(0);
  });

  it("RF-TAL-54: un negocio que ya tenía un nombre más largo guarda lo demás sin tocarlo", async () => {
    const g = await negocio(e);
    const largo = `Pollería ${"muy ".repeat(35)}larga`;
    await e.dueno("update nucleo.tenant set nombre = $1 where id = $2", [largo, g.negocioId]);
    expect(await guardar(g, { giro: "restaurante" })).toMatchObject({
      nombre: largo,
      giro: "restaurante",
    });
  });

  it("RF-TAL-54: la segunda persona lee que cambió; el mismo pedido repetido responde lo mismo", async () => {
    const g = await negocio(e);
    const opId = crypto.randomUUID();
    const uno = await mandar(g, { giro: "taller", version: 0 }, opId);
    expect(uno.status).toBe(200);
    const otraVez = await mandar(g, { giro: "taller", version: 0 }, opId);
    expect(otraVez.status).toBe(200);
    expect(await otraVez.json()).toEqual(await uno.json());
    const tarde = await mandar(g, { giro: "botica", version: 0 });
    expect(tarde.status).toBe(409);
    expect((await problema(tarde)).clave).toBe("talento.errores.ficha.cambio");
    expect((await leer(g)).giro).toBe("taller");
  });
});

describe("RF-TAL-18 y RF-TAL-04: quién la cambia y quién ve el RUC", () => {
  it("RF-TAL-18: el encargado y el vendedor leen y no guardan; dado de baja, 404; cambio ajeno, 404", async () => {
    const [g] = await aprobado();
    const espera = (await guardar(g, { nombre: NUEVO })).enEspera?.id;
    for (const rol of ["encargado", "vendedor"]) {
      const i = await integrante(e, g, rol);
      // Un nombre que todavía no vale no se le muestra a quien no lo puede cancelar.
      expect(await leer(i), rol).toMatchObject({ puedeCambiar: false, enEspera: null });
      for (const r of [await mandar(i, { giro: "taller" }), await cancelar(i, espera)]) {
        expect(r.status, rol).toBe(403);
        expect((await problema(r)).clave).toBe("identidad.errores.sin_permiso");
      }
    }
    const otro = await negocio(e);
    expect((await cancelar(otro, espera)).status).toBe(404);
    expect((await leer(g)).enEspera?.id).toBe(espera);

    await conPlan(e, g);
    const sale = await invitada(e, g, "vendedor", g.localId);
    expect((await sale.n.pedir(RUTA)).status).toBe(200);
    expect((await cambiarSituacion(g, sale.membresiaId, "dar-de-baja")).status).toBe(200);
    expect((await sale.n.pedir(RUTA)).status).toBe(404);
    const sinSesion = await (await entrar(e)).n.pedir(RUTA);
    expect(sinSesion.status, "sin un negocio").toBe(404);
  });

  /** Todo lo que un integrante puede leer del servidor con su negocio abierto. */
  const RUTAS_DEL_NEGOCIO = [
    RUTA,
    "/api/negocio",
    "/api/negocio/permisos",
    "/api/negocio/identificador",
    "/api/negocio/integrantes",
    "/api/negocio/invitaciones",
    "/api/negocios",
    "/api/cuenta",
    "/api/talento/avisos",
    "/api/talento/negocio/terminos?pais=PE",
  ];
  it.each(["ya consultado", "sin consultar"])(
    "RF-TAL-04: el encargado y el vendedor no reciben el RUC de una persona por ninguna ruta (%s)",
    async (cuando) => {
      const g =
        cuando === "ya consultado"
          ? (await aprobado("personaNatural"))[0]
          : await negocio(e, "personaNatural");
      expect(g.ruc).toMatch(/^10/);
      expect((await leer(g)).ruc).toMatchObject({ numero: g.ruc, esDePersona: true });
      expect(await (await g.n.pedir("/api/negocio")).text()).toContain(g.ruc);
      for (const rol of ["encargado", "vendedor"]) {
        const i = await integrante(e, g, rol);
        for (const ruta of RUTAS_DEL_NEGOCIO)
          expect(await (await i.n.pedir(ruta)).text(), `${rol} en ${ruta}`).not.toContain(g.ruc);
        expect((await leer(i)).ruc).toMatchObject({ numero: null, esDePersona: true });
      }
    },
  );

  it("RF-TAL-04: el de una empresa lo ven los demás en la ficha, desde que se consultó", async () => {
    const g = await negocio(e);
    const i = await integrante(e, g, "vendedor");
    expect((await leer(i)).ruc.numero, "todavía no se sabe").toBeNull();
    await avisoEnviado(g);
    expect((await leer(i)).ruc).toMatchObject({ numero: g.ruc, situacion: "activo_y_habido" });
    const mio = (await (await i.n.pedir("/api/negocio")).json()) as {
      empresa: { identificadorTributario: string | null };
    };
    expect(mio.empresa.identificadorTributario).toBeNull();
  });

  it("RF-TAL-04: con RUC de persona, una frase se rechaza, también sin consultar, y lo público no la nombra", async () => {
    const nuevo = await negocio(e, "personaNatural");
    const r = await mandar(nuevo, { frase: FRASE, giro: "bodega" });
    expect(r.status).toBe(422);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.ficha.frase_de_persona",
      detalle: ["frase"],
    });
    expect((await leer(nuevo)).giro, "nada se guardó").toBeNull();

    const [g, aviso] = await aprobado("personaNatural");
    expect((await mandar(g, { frase: FRASE })).status).toBe(422);
    const f = await guardar(g, {
      nombre: "Bodega de Rosa Quispe",
      giro: "bodega",
      desdeAnio: 2014,
      tamano: "de_uno_a_tres",
    });
    expect(f).toMatchObject({ nombre: "Bodega de Rosa Quispe", enEspera: null });
    const visto = await publica(aviso);
    expect(visto).toMatchObject({
      nombrePublico: null,
      razonSocial: null,
      negocio: { giro: "bodega", desdeAnio: 2014, tamano: "de_uno_a_tres", frase: null },
    });
    expect(JSON.stringify(visto)).not.toContain("Rosa");
  });
});

describe("RF-TAL-54 y RF-TAL-06: lo público y el equipo", () => {
  it("RF-TAL-54: la ficha pública trae lo aprobado y nunca lo que espera", async () => {
    const [g, aviso] = await aprobado();
    expect((await publica(aviso)).negocio, "sin llenar nada, como antes").toBeNull();
    const f = await guardar(g, { nombre: NUEVO, frase: FRASE, giro: "ferreteria" });
    expect(f).toMatchObject({
      nombre: "Pollería de Prueba",
      giro: "ferreteria",
      frase: null,
      enEspera: { nombre: NUEVO, frase: FRASE },
    });
    expect(await publica(aviso)).toMatchObject({
      nombrePublico: "Pollería de Prueba",
      negocio: { giro: "ferreteria", frase: null },
    });

    const fila = (await cola()).cambiosDeFicha?.find((x) => x.id === f.enEspera?.id);
    expect(fila).toEqual({
      id: f.enEspera?.id,
      cambiaNombre: true,
      cambiaFrase: true,
      entroEn: expect.stringMatching(/Z$/),
    });
    const leido = await cambio(f.enEspera?.id);
    expect(leido).toMatchObject({
      nombre: "Pollería de Prueba",
      nombreNuevo: NUEVO,
      frase: null,
      fraseNueva: FRASE,
      empresa: { identificadorTributario: g.ruc },
    });
    const r = await resolver(leido.id, { decision: "aprobar", version: leido.version });
    expect(await r.json()).toEqual({ id: leido.id, situacion: "aprobado" });
    expect(await publica(aviso)).toMatchObject({
      nombrePublico: NUEVO,
      negocio: { giro: "ferreteria", frase: FRASE },
    });
    expect((await cola()).cambiosDeFicha?.some((x) => x.id === leido.id)).toBe(false);
    expect((await resolver(leido.id, { decision: "aprobar", version: 9 })).status).toBe(200);
    expect((await (await equipo(e)).pedir(`${DEL_EQUIPO}/${leido.id}`)).status).toBe(404);
  });

  it("RF-TAL-54: si el negocio lo cambió, el equipo lo vuelve a leer; y no aprobar dice el motivo", async () => {
    const [g, aviso] = await aprobado();
    const id = (await guardar(g, { nombre: "Uno" })).enEspera?.id;
    const { version } = await cambio(id);
    await guardar(g, { nombre: "Dos" });
    const tarde = await resolver(id, { decision: "aprobar", version });
    expect(tarde.status).toBe(409);
    expect((await problema(tarde)).clave).toBe("talento.errores.lo_leido_cambio");
    const hoy = await cambio(id);
    expect(
      (await resolver(id, { decision: "no_aprobar", version: hoy.version, motivo: "porque_si" }))
        .status,
    ).toBe(400);
    const no = await resolver(id, {
      decision: "no_aprobar",
      version: hoy.version,
      motivo: "nombre_de_otro_negocio",
    });
    expect(no.status).toBe(200);
    expect(await leer(g)).toMatchObject({
      nombre: "Pollería de Prueba",
      enEspera: null,
      noAprobado: { nombre: "Dos", motivo: "nombre_de_otro_negocio" },
    });
    expect((await publica(aviso)).nombrePublico).toBe("Pollería de Prueba");
    const cancelado = await cancelar(g, id);
    expect(cancelado.status).toBe(409);
    expect((await problema(cancelado)).clave).toBe("talento.errores.ficha.ya_resuelto");
  });

  it("RF-TAL-54: el nombre en espera no sale en la invitación, en la lista de negocios ni en otro caso", async () => {
    const [g, aviso] = await aprobado();
    const secreto = `Nombre en espera ${crypto.randomUUID()}`;
    await guardar(g, { nombre: secreto });
    await conPlan(e, g);
    const persona = await invitada(e, g, "vendedor", g.localId);
    const invitacion = await invitar(g, "alguien@example.com", "vendedor", g.localId);
    const caso = await reportado(e, aviso);
    const n = await equipo(e);
    const respuestas = [
      await invitacion.text(),
      await (await g.n.pedir("/api/negocios")).text(),
      await (await g.n.pedir("/api/negocio")).text(),
      await (await g.n.pedir("/api/cuenta")).text(),
      await (await persona.n.pedir("/api/negocio")).text(),
      await (await n.pedir("/api/equipo/talento/negocios")).text(),
      await (await n.pedir("/api/equipo/talento/revisiones")).text(),
      await (await n.pedir(`/api/equipo/talento/revisiones/${caso}`)).text(),
      JSON.stringify(await publica(aviso)),
    ];
    for (const r of respuestas) expect(r).not.toContain(secreto);
    // Aprobado, sí: el nombre es uno solo.
    const { id, version } = await cambio((await leer(g)).enEspera?.id);
    await resolver(id, { decision: "aprobar", version });
    expect(await (await g.n.pedir("/api/negocio")).text()).toContain(secreto);
  });

  it("RF-TAL-06: aprobar el primer aviso de quien guardó su ficha manda la huella que se leyó", async () => {
    const g = await negocio(e);
    await guardar(g, { frase: FRASE });
    const { id: aviso } = await avisoEnviado(g);
    await e.dueno(
      "update nucleo.empresa set razon_social = 'EMPRESA SAC', razon_social_mirada_en = now() where tenant_id = $1",
      [g.negocioId],
    );
    const n = await equipo(e);
    const [fila] = await e.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1",
      [aviso],
    );
    const ruta = `/api/equipo/talento/revisiones/${fila?.id}`;
    const caso = (await (await n.pedir(ruta)).json()) as Caso;
    expect(caso.frase).toBe(FRASE);
    const aprobar = (cuerpo: object) =>
      n.pedir(`${ruta}/resolver`, {
        method: "POST",
        body: JSON.stringify({ decision: "aprobar", ...cuerpo }),
      });
    const sinDecir = await aprobar({});
    expect(sinDecir.status).toBe(409);
    expect((await problema(sinDecir)).clave).toBe("talento.errores.lo_leido_cambio");
    expect((await aprobar({ huellaDeLaFicha: caso.huellaDeLaFicha })).status).toBe(200);
    expect((await publica(aviso)).negocio?.frase).toBe(FRASE);
  });

  it("RF-TAL-17: el caso de un reporte trae la frase", async () => {
    const [g, aviso] = await aprobado();
    const id = (await guardar(g, { frase: FRASE })).enEspera?.id;
    const { version } = await cambio(id);
    await resolver(id, { decision: "aprobar", version });
    const caso = await reportado(e, aviso);
    const r = await (await equipo(e)).pedir(`/api/equipo/talento/revisiones/${caso}`);
    expect(((await r.json()) as Caso).frase).toBe(FRASE);
  });

  it("RF-TAL-07: la lista pública responde lo mismo, sin nada del negocio", async () => {
    const [g, aviso] = await aprobado();
    const deLaLista = async () => {
      const r = await g.n.pedir("/api/talento/publico/avisos?limite=50");
      return ((await r.json()) as { avisos: { id: string }[] }).avisos.find((a) => a.id === aviso);
    };
    const antes = await deLaLista();
    await guardar(g, { giro: "ferreteria", desdeAnio: 2014, tamano: "de_uno_a_tres" });
    expect(await deLaLista()).toEqual(antes);
    expect(Object.keys(antes ?? {}).sort()).toEqual([
      "direccion",
      "distrito",
      "id",
      "oficio",
      "opciones",
      "publicadoEn",
      "puesto",
    ]);
  });

  it("RF-TAL-25: sin el segundo paso, 404, y ningún negocio entra; con él, la lectura queda anotada", async () => {
    const [g] = await aprobado();
    const id = (await guardar(g, { nombre: NUEVO })).enEspera?.id;
    for (const quien of [g, await entrar(e)]) {
      expect((await quien.n.pedir(`${DEL_EQUIPO}/${id}`)).status).toBe(404);
      const r = await quien.n.pedir(`${DEL_EQUIPO}/${id}/resolver`, {
        method: "POST",
        body: JSON.stringify({ decision: "aprobar", version: 1 }),
      });
      expect(r.status).toBe(404);
    }
    await cambio(id);
    const filas = await e.dueno<{ puerta: string }>(
      "select puerta from control.lectura_del_equipo where cambio_de_ficha_id = $1",
      [id],
    );
    expect(filas).toEqual([{ puerta: "ficha" }]);
    const tipo: LoAnotado["filas"][number]["cambioDeFichaId"] = id;
    expect(tipo).toBe(id);
  });

  it("RF-TAL-54: los catálogos traen las dos listas y los motivos, y «Otro» no se publica", async () => {
    const r = await (await entrar(e)).n.pedir("/api/talento/publico/catalogos");
    const cat = (await r.json()) as Catalogos;
    expect(cat.giros?.filter((g) => !g.sePublica).map((g) => g.codigo)).toEqual(["otro"]);
    expect(cat.tamanos).toHaveLength(4);
    expect(cat.motivosDeLaFicha?.length).toBeGreaterThan(0);
  });
});

describe("RF-TAL-54: lo que mande cualquiera a la ficha", () => {
  it("RF-TAL-54: un año de cinco cifras dice su campo, como uno que no llega", async () => {
    const g = await negocio(e);
    expect(await problema(await mandar(g, { desdeAnio: 20145 }))).toMatchObject({
      clave: "talento.errores.ficha.anio_no_llega",
      detalle: ["desdeAnio"],
    });
  });

  it("RF-TAL-54: lo que no tiene forma responde que no sirve, nunca un error nuestro", async () => {
    const g = await negocio(e);
    for (const cambios of [
      { desdeAnio: -5 },
      { desdeAnio: 2014.5 },
      { desdeAnio: 0 },
      { nombre: "Uno\u0000Dos" },
      { frase: "Uno\u0000Dos" },
      { nombre: "\n\t " },
      { giro: "bodega\n" },
      { version: 99 },
      { version: 2_147_483_648 },
    ]) {
      const r = await mandar(g, cambios);
      expect([400, 409, 422], `${JSON.stringify(cambios)}: ${await r.text()}`).toContain(r.status);
    }
  });

  it("RF-TAL-16: quien borró la dirección de sus locales lee que sume uno antes de guardar", async () => {
    const g = await negocio(e);
    const olvidarse = { method: "POST", body: JSON.stringify({ opId: crypto.randomUUID() }) };
    expect((await g.n.pedir("/api/talento/olvidarme", olvidarse)).status).toBe(200);
    expect((await olvidarLocales(g)).status).toBe(200);
    expect(await problema(await mandar(g, { giro: "taller" }))).toMatchObject({
      clave: "talento.errores.ficha.sin_local",
    });
  });
});
