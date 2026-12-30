// R44, T29 a T31 (RF-TAL-52, RF-TAL-25, EX-04): las rutas con que quien administra ve y
// cambia el equipo de Coddvisor. Lo que su rol no ve responde 404, como a quien no es
// del equipo. Quien decide es la base; aquí se prueba que la ruta le pasa lo correcto,
// que un código malo cuenta y no hace nada, y que cada rechazo llega con sus palabras.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Navegador } from "./apoyo.ts";
import {
  correoNuevo,
  type DelEquipo,
  delEquipo,
  type EscenarioDelEquipo,
  escenarioDelEquipo,
  sumada,
} from "./equipo-apoyo.ts";
import { entrar, problema } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: EscenarioDelEquipo;
let marta: DelEquipo;
const PERSONAS = "/api/equipo/personas";
const LISTAS = [PERSONAS, `${PERSONAS}/invitaciones`, `${PERSONAS}/historial`];

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioDelEquipo(google);
  marta = await delEquipo(e);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

const mandar = (n: Navegador, ruta: string, cuerpo: unknown) =>
  n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
const leer = async <T>(n: Navegador, ruta: string): Promise<T> => {
  const r = await n.pedir(ruta);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as T;
};

interface Persona {
  lugarId: string;
  nombreId: string | null;
  nombre: string;
  correo: string;
  rol: string;
  tieneAcceso: boolean;
  desde: string;
  hasta: string | null;
  enElEquipoDesde: string;
  invito: string | null;
  cuentaActiva: boolean;
  esDelPiso: boolean;
  eraDelPiso: boolean;
  esUnoMismo: boolean;
  ultimaVez: string | null;
}
interface Pagina<T> {
  filas: T[];
  cursor: string | null;
}

describe("RF-TAL-52, RF-TAL-25: quién ve el equipo", () => {
  it("RF-TAL-25: quien revisa, quien solo ve cifras y quien no es del equipo reciben 404 en las tres listas; sin sesión, 401", async () => {
    const otros = [
      (await delEquipo(e, "revisor")).n,
      (await delEquipo(e, "solo_cifras")).n,
      (await entrar(e)).n,
    ];
    for (const ruta of LISTAS) {
      for (const n of otros) {
        const r = await n.pedir(ruta);
        expect(r.status, ruta).toBe(404);
        expect((await problema(r)).clave).toBe("identidad.errores.no_encontrado");
      }
      const suelto = await e.app.request(`https://talento.coddvisor.test${ruta}`, {});
      expect(suelto.status, ruta).toBe(401);
      expect((await marta.n.pedir(ruta)).status, ruta).toBe(200);
    }
  });

  it("RF-TAL-25: abiertas desde otro sitio no cuentan con la sesión", async () => {
    for (const ruta of LISTAS)
      for (const sitio of ["cross-site", "same-site"])
        expect(
          (await marta.n.pedir(ruta, { headers: { "sec-fetch-site": sitio } })).status,
          `${ruta} ${sitio}`,
        ).toBe(401);
  });

  it("RF-TAL-52: de cada persona dice lo que muestra la pantalla, y nada de su cuenta", async () => {
    const todas: Persona[] = [];
    let cursor: string | null = null;
    let roles: unknown;
    let numeros: unknown;
    do {
      const p: Pagina<Persona> & { rolesQueSeDan: unknown; numeros: unknown } = await leer(
        marta.n,
        `${PERSONAS}?limite=2${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
      );
      expect(p.filas.length).toBeLessThanOrEqual(2);
      todas.push(...p.filas);
      cursor = p.cursor;
      roles = p.rolesQueSeDan;
      numeros = p.numeros;
    } while (cursor);
    expect(new Set(todas.map((p) => p.lugarId)).size).toBe(todas.length);
    const ella = todas.find((p) => p.correo === marta.correo);
    expect(ella).toMatchObject({
      nombre: "Marta Quispe",
      rol: "administrador",
      tieneAcceso: true,
      esDelPiso: true,
      eraDelPiso: false,
      cuentaActiva: true,
      esUnoMismo: true,
      hasta: null,
      invito: null,
    });
    expect(ella?.enElEquipoDesde).toBe(ella?.desde);
    expect(ella?.desde).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
    expect(ella?.ultimaVez).toMatch(/Z$/);
    expect(Object.keys(ella ?? {})).not.toContain("cuentaId");
    // Lo que la pantalla dice en voz alta también es un dato. El tope del día, aquí, es el de la prueba.
    expect(numeros).toEqual({ diasDeLaInvitacion: 7, invitacionesPorDia: 1000, anosConNombre: 2 });
    // Los que se pueden dar al invitar son un dato, con su nombre del catálogo.
    expect(roles).toEqual([
      { codigo: "solo_cifras", clave: "identidad.roles_del_equipo.solo_cifras" },
      { codigo: "revisor", clave: "identidad.roles_del_equipo.revisor" },
      { codigo: "administrador", clave: "identidad.roles_del_equipo.administrador" },
    ]);
  });

  it("RF-TAL-52: un cursor de otra lista o un límite fuera de lugar es un dato inválido", async () => {
    for (const ruta of LISTAS)
      for (const consulta of ["cursor=no-es-de-aqui", "limite=0", "limite=101", "limite=muchas"]) {
        const r = await marta.n.pedir(`${ruta}?${consulta}`);
        expect(r.status, `${ruta}?${consulta}`).toBe(400);
        expect((await problema(r)).clave).toBe("identidad.errores.datos_invalidos");
      }
  });
});

interface Hecha {
  id: string;
  envio: number;
  venceEn: string;
  enlace: string | null;
  correoEncendido: boolean;
}
const INVITACIONES = `${PERSONAS}/invitaciones`;
const pedido = (quien: DelEquipo, otros: Record<string, unknown> = {}) => ({
  opId: crypto.randomUUID(),
  correo: correoNuevo(),
  nombre: "Lucía Ramos",
  rol: "revisor",
  codigo: quien.codigo(),
  ...otros,
});
const hecha = async (r: Response, estado = 201): Promise<Hecha> => {
  expect(r.status, await r.clone().text()).toBe(estado);
  return (await r.json()) as Hecha;
};
/** Un rechazo: su estado, su clave y su detalle, si lo trae. */
const rechazo = async (r: Response) => {
  const p = (await problema(r)) as { clave: string; detalle?: string[] };
  return [r.status, p.clave.replace("identidad.errores.", ""), ...(p.detalle ?? [])];
};
const cuantas = async (sql: string, ...datos: unknown[]) =>
  (await e.dueno<{ n: number }>(`select count(*)::int as n ${sql}`, datos))[0]?.n;

describe("RF-TAL-52: invitar, enviar otra vez y cancelar", () => {
  it("RF-TAL-52: invitar devuelve el enlace una vez; la lista la muestra sin él, y el historial la nombra", async () => {
    const p = pedido(marta);
    const i = await hecha(await mandar(marta.n, INVITACIONES, p));
    expect(i.envio).toBe(1);
    expect(i.enlace).toMatch(
      /^https:\/\/talento\.coddvisor\.test\/equipo\/invitacion#[0-9a-f-]{36}\.[\w-]{43}$/,
    );
    // Sin la llave de Resend no sale ningún correo: la pantalla lo dice.
    expect(i.correoEncendido).toBe(false);
    const dias = (Date.parse(i.venceEn) - Date.now()) / 86_400_000;
    expect(dias).toBeGreaterThan(6.9);
    expect(dias).toBeLessThan(7.1);

    const lista = await leer<Pagina<Record<string, unknown>> & { correoEncendido: boolean }>(
      marta.n,
      INVITACIONES,
    );
    expect(lista.correoEncendido).toBe(false);
    const fila = lista.filas.find((f) => f.id === i.id);
    expect(fila).toMatchObject({
      nombre: "Lucía Ramos",
      correo: p.correo,
      rol: "revisor",
      invita: "Marta Quispe",
      envio: 1,
      correoSituacion: "pendiente",
      correoIntentos: 0,
      venceEn: i.venceEn,
    });
    expect(JSON.stringify(lista)).not.toContain("#");
    const historial = await leer<Pagina<Record<string, unknown>>>(
      marta.n,
      `${PERSONAS}/historial?limite=1`,
    );
    expect(historial.filas[0]).toMatchObject({
      tipo: "invitacion_enviada",
      origen: "panel",
      quien: "Marta Quispe",
      aQuien: "Lucía Ramos",
      invitacion: { id: i.id, rol: "revisor", situacion: "pendiente" },
    });
  });

  it("RF-TAL-52, EX-04: repetir el mismo pedido da lo mismo, también cuando su código ya pasó; con otros datos, se rechaza", async () => {
    const p = pedido(marta);
    const i = await hecha(await mandar(marta.n, INVITACIONES, p));
    expect(await hecha(await mandar(marta.n, INVITACIONES, p))).toEqual(i);
    e.reloj.ahora += 600_000;
    expect(await hecha(await mandar(marta.n, INVITACIONES, p))).toEqual(i);
    expect(await cuantas("from control.invitacion_al_equipo where correo = $1", p.correo)).toBe(1);
    expect(
      await rechazo(await mandar(marta.n, INVITACIONES, { ...p, nombre: "Otra persona" })),
    ).toEqual([409, "operacion_repetida"]);
    // Repetirlo no contó como un código equivocado.
    expect(
      await cuantas(
        "from control.segundo_paso where cuenta_id = $1 and intentos_fallidos > 0",
        marta.cuenta,
      ),
    ).toBe(0);
  });

  it("RF-TAL-52: un código malo no invita y se cuenta; uno que ya se usó tampoco invita", async () => {
    const p = pedido(marta);
    const malo = p.codigo === "000000" ? "000001" : "000000";
    expect(await rechazo(await mandar(marta.n, INVITACIONES, { ...p, codigo: malo }))).toEqual([
      400,
      "codigo_no_vale",
    ]);
    expect(await cuantas("from control.invitacion_al_equipo where correo = $1", p.correo)).toBe(0);
    expect(
      await cuantas(
        "from control.segundo_paso where cuenta_id = $1 and intentos_fallidos = 1",
        marta.cuenta,
      ),
    ).toBe(1);
    await hecha(await mandar(marta.n, INVITACIONES, p));
    const otra = { ...p, opId: crypto.randomUUID(), correo: correoNuevo() };
    expect(await rechazo(await mandar(marta.n, INVITACIONES, otra))).toEqual([
      400,
      "codigo_no_vale",
    ]);
    expect(await cuantas("from control.invitacion_al_equipo where correo = $1", otra.correo)).toBe(
      0,
    );
  });

  it("RF-TAL-52, RF-NEG-15: varios códigos malos bloquean la app y cierran la sesión, sin invitar", async () => {
    const ana = await delEquipo(e, "administrador", "Ana Torres");
    const respuestas: unknown[][] = [];
    for (let n = 0; n < 12 && respuestas.at(-1)?.[0] !== 429; n++)
      respuestas.push(
        await rechazo(
          await mandar(ana.n, INVITACIONES, {
            ...pedido(ana),
            codigo: "000000",
            opId: crypto.randomUUID(),
          }),
        ),
      );
    expect(respuestas.at(-1)).toEqual([429, "sesion_cerrada_por_codigos"]);
    expect(respuestas.slice(0, -1).every((r) => r[1] === "codigo_no_vale")).toBe(true);
    expect((await ana.n.pedir(PERSONAS)).status).toBe(401);
  });

  it("RF-TAL-52, EX-04: cada rechazo dice qué hacer: ya es del equipo, ya espera, estuvo, y un rol que no se da", async () => {
    const luis = await delEquipo(e, "revisor", "Luis Paredes");
    const invitar = (otros: Record<string, unknown>) =>
      mandar(marta.n, INVITACIONES, pedido(marta, otros));
    const [suyo] = await e.dueno<{ id: string }>(
      "select id from control.equipo_coddvisor where cuenta_id = $1",
      [luis.cuenta],
    );
    expect(await rechazo(await invitar({ correo: luis.correo }))).toEqual([
      409,
      "ya_es_del_equipo",
      suyo?.id,
    ]);
    const correo = correoNuevo();
    const i = await hecha(await invitar({ correo }));
    expect(await rechazo(await invitar({ correo }))).toEqual([
      409,
      "equipo_con_invitacion_pendiente",
      i.id,
    ]);
    expect(await rechazo(await invitar({ rol: "rol_que_no_existe" }))).toEqual([
      422,
      "rol_que_no_se_da",
    ]);
    for (const mal of [
      { correo: "sin-arroba" },
      { nombre: " " },
      // Un nombre sale en el correo: no lleva los signos de una dirección, ni pasa de su largo.
      { nombre: "Entre en https://malo.example" },
      { nombre: "a".repeat(121) },
      { codigo: "12" },
      { rol: "A" },
    ])
      expect(await rechazo(await invitar(mal)), JSON.stringify(mal)).toEqual([
        400,
        "datos_invalidos",
      ]);
  });

  it("RF-TAL-52: cumplido el tope del día, dice desde cuándo se puede", async () => {
    await e.dueno(
      `update identidad.regla set valor = (select count(*) from control.cambio_del_equipo where tipo in ('invitacion_enviada', 'invitacion_reenviada'))
         where clave = 'identidad.invitaciones_al_equipo_por_dia'`,
    );
    try {
      const r = await rechazo(await mandar(marta.n, INVITACIONES, pedido(marta)));
      expect(r.slice(0, 2)).toEqual([429, "tope_de_invitaciones_al_equipo"]);
      const falta = Date.parse(String(r[2])) - Date.now();
      expect(falta).toBeGreaterThan(23 * 3_600_000);
      expect(falta).toBeLessThan(24 * 3_600_000 + 5_000);
    } finally {
      await e.dueno(
        "update identidad.regla set valor = 1000 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
      );
    }
  });

  it("RF-TAL-52: enviarla otra vez da otro enlace, sobre el envío que se vio; repetirlo da lo mismo", async () => {
    const i = await hecha(await mandar(marta.n, INVITACIONES, pedido(marta)));
    const ruta = `${INVITACIONES}/${i.id}/reenviar`;
    const otra = { opId: crypto.randomUUID(), envio: 1, codigo: marta.codigo() };
    const dos = await hecha(await mandar(marta.n, ruta, otra), 200);
    expect(dos).toMatchObject({ id: i.id, envio: 2 });
    expect(dos.enlace).not.toBe(i.enlace);
    expect(await hecha(await mandar(marta.n, ruta, otra), 200)).toEqual(dos);
    expect(
      await rechazo(
        await mandar(marta.n, ruta, {
          opId: crypto.randomUUID(),
          envio: 1,
          codigo: marta.codigo(),
        }),
      ),
    ).toEqual([409, "equipo_cambio"]);
    expect(
      await rechazo(
        await mandar(marta.n, `${INVITACIONES}/${crypto.randomUUID()}/reenviar`, {
          opId: crypto.randomUUID(),
          envio: 1,
          codigo: marta.codigo(),
        }),
      ),
    ).toEqual([404, "no_encontrado"]);
  });

  it("RF-TAL-52: cancelar no pide código; después ya no se envía otra vez, y dice cómo quedó", async () => {
    const i = await hecha(await mandar(marta.n, INVITACIONES, pedido(marta)));
    const ruta = `${INVITACIONES}/${i.id}/cancelar`;
    const cancelar = { opId: crypto.randomUUID(), envio: 1 };
    expect((await mandar(marta.n, ruta, cancelar)).status).toBe(204);
    expect((await mandar(marta.n, ruta, cancelar)).status).toBe(204);
    expect(
      await rechazo(await mandar(marta.n, ruta, { opId: crypto.randomUUID(), envio: 1 })),
    ).toEqual([410, "invitacion_al_equipo_cerrada", "cancelada"]);
    expect(
      await rechazo(
        await mandar(marta.n, `${INVITACIONES}/${i.id}/reenviar`, {
          opId: crypto.randomUUID(),
          envio: 1,
          codigo: marta.codigo(),
        }),
      ),
    ).toEqual([410, "invitacion_al_equipo_cerrada", "cancelada"]);
  });

  it("RF-TAL-52: quien revisa no invita ni cancela, y desde otro origen no se hace nada", async () => {
    const luis = await delEquipo(e, "revisor", "Otro Luis");
    const i = await hecha(await mandar(marta.n, INVITACIONES, pedido(marta)));
    expect(await rechazo(await mandar(luis.n, INVITACIONES, pedido(luis)))).toEqual([
      404,
      "no_encontrado",
    ]);
    expect(
      await rechazo(
        await mandar(luis.n, `${INVITACIONES}/${i.id}/cancelar`, {
          opId: crypto.randomUUID(),
          envio: 1,
        }),
      ),
    ).toEqual([404, "no_encontrado"]);
    const ajeno = await marta.n.pedir(INVITACIONES, {
      method: "POST",
      headers: { origin: "https://otro.example.com" },
      body: JSON.stringify(pedido(marta)),
    });
    expect(ajeno.status).toBe(403);
  });
});

describe("RF-TAL-52: nace apagada", () => {
  it("RF-TAL-52: mientras ningún rol suma gente, invitar responde 404 aunque se pida sin la pantalla; ver y cancelar, sí", async () => {
    const apagado = await escenarioDelEquipo(google, { encendido: false });
    const quien = await delEquipo(apagado);
    expect(await rechazo(await mandar(quien.n, INVITACIONES, pedido(quien)))).toEqual([
      404,
      "no_encontrado",
    ]);
    expect((await quien.n.pedir(PERSONAS)).status).toBe(200);
  });
});

interface Cambio {
  id: string;
  tipo: string;
  quien: string | null;
  aQuien: string | null;
  rolAntes: string | null;
  rolDespues: string | null;
  nombreAntes: string | null;
  nombreDespues: string | null;
}

/** La persona como la ve Marta en su lista. */
async function enLaLista(correo: string): Promise<Persona | undefined> {
  const { filas } = await leer<Pagina<Persona>>(marta.n, `${PERSONAS}?limite=100`);
  return filas.find((p) => p.correo === correo);
}
const op = () => crypto.randomUUID();
const lugar = async (r: Response): Promise<string> => {
  expect(r.status, await r.clone().text()).toBe(200);
  return ((await r.json()) as { lugarId: string }).lugarId;
};

describe("RF-TAL-52: el nombre, el rol, quitar y devolver", () => {
  it("RF-TAL-52, RF-TAL-25: corregir un nombre, también el propio, se ve en la lista y el anterior queda en el historial", async () => {
    const yo = await enLaLista(marta.correo);
    const ruta = `${PERSONAS}/${yo?.lugarId}/nombre`;
    const p = { opId: op(), nombreId: yo?.nombreId ?? null, nombre: "Marta Quispe Rojas" };
    const r = await mandar(marta.n, ruta, p);
    expect(r.status, await r.clone().text()).toBe(200);
    const { nombreId } = (await r.json()) as { nombreId: string };
    expect(await enLaLista(marta.correo)).toMatchObject({
      nombre: "Marta Quispe Rojas",
      nombreId,
    });
    expect(((await (await mandar(marta.n, ruta, p)).json()) as { nombreId: string }).nombreId).toBe(
      nombreId,
    );
    // Sobre el que ya cambió, no.
    expect(await rechazo(await mandar(marta.n, ruta, { ...p, opId: op() }))).toEqual([
      409,
      "equipo_cambio",
    ]);
    const deVuelta = await mandar(marta.n, ruta, { opId: op(), nombreId, nombre: "Marta Quispe" });
    expect(deVuelta.status).toBe(200);
    // El historial sigue por su cursor, sin repetir ni saltar ninguno.
    const [uno] = [await leer<Pagina<Cambio>>(marta.n, `${PERSONAS}/historial?limite=1`)];
    const dos = await leer<Pagina<Cambio>>(
      marta.n,
      `${PERSONAS}/historial?limite=1&cursor=${uno?.cursor}`,
    );
    expect(uno?.filas[0]).toMatchObject({
      tipo: "nombre_corregido",
      nombreAntes: "Marta Quispe Rojas",
      nombreDespues: "Marta Quispe",
    });
    expect(dos.filas[0]).toMatchObject({ nombreDespues: "Marta Quispe Rojas" });
    expect(dos.filas[0]?.id).not.toBe(uno?.filas[0]?.id);
  });

  it("RF-TAL-52: cambiar un rol pide un código, y vale desde el pedido siguiente de esa persona", async () => {
    const rosa = await sumada(e, marta, "revisor");
    expect((await rosa.n.pedir("/api/equipo/talento/revisiones")).status).toBe(200);
    const antes = await enLaLista(rosa.correo);
    expect(antes?.invito).toBe("Marta Quispe");
    const ruta = `${PERSONAS}/${antes?.lugarId}/rol`;
    const malo = await mandar(marta.n, ruta, { opId: op(), rol: "solo_cifras", codigo: "000000" });
    expect(await rechazo(malo)).toEqual([400, "codigo_no_vale"]);
    const p = { opId: op(), rol: "solo_cifras", codigo: marta.codigo() };
    const nuevo = await lugar(await mandar(marta.n, ruta, p));
    expect(await lugar(await mandar(marta.n, ruta, p))).toBe(nuevo);
    // Desde cuándo está en el equipo y quién la invitó no cambian con su rol.
    expect(await enLaLista(rosa.correo)).toMatchObject({
      lugarId: nuevo,
      rol: "solo_cifras",
      enElEquipoDesde: antes?.enElEquipoDesde,
      invito: "Marta Quispe",
    });
    expect((await rosa.n.pedir("/api/equipo/talento/revisiones")).status).toBe(404);
    // El lugar que se vio ya no es el suyo: otra persona lo cambió antes.
    expect(
      await rechazo(
        await mandar(marta.n, ruta, { opId: op(), rol: "revisor", codigo: marta.codigo() }),
      ),
    ).toEqual([409, "equipo_cambio"]);
  });

  it("RF-TAL-52: quitar no pide código: con el panel abierto, su pedido siguiente no recibe nada, y su cuenta sigue", async () => {
    const rosa = await sumada(e, marta, "administrador");
    for (const ruta of LISTAS) expect((await rosa.n.pedir(ruta)).status, ruta).toBe(200);
    const suya = await enLaLista(rosa.correo);
    const ruta = `${PERSONAS}/${suya?.lugarId}/quitar`;
    const p = { opId: op() };
    expect((await mandar(marta.n, ruta, p)).status).toBe(204);
    for (const lista of [...LISTAS, "/api/equipo/talento/revisiones"])
      expect((await rosa.n.pedir(lista)).status, lista).toBe(404);
    expect((await rosa.n.pedir("/api/cuenta")).status).toBe(200);
    expect((await mandar(marta.n, ruta, p)).status).toBe(204);
    expect(await enLaLista(rosa.correo)).toMatchObject({
      lugarId: suya?.lugarId,
      tieneAcceso: false,
      hasta: expect.stringMatching(/Z$/),
    });
    // A quien estuvo no se la invita: se le devuelve el acceso.
    expect(
      await rechazo(await mandar(marta.n, INVITACIONES, pedido(marta, { correo: rosa.correo }))),
    ).toEqual([409, "estuvo_en_el_equipo", suya?.lugarId]);
  });

  it("RF-TAL-52: devolver el acceso pide un código y la deja con el rol que tenía", async () => {
    const rosa = await sumada(e, marta, "revisor");
    const suya = await enLaLista(rosa.correo);
    await mandar(marta.n, `${PERSONAS}/${suya?.lugarId}/quitar`, { opId: op() });
    const ruta = `${PERSONAS}/${suya?.lugarId}/devolver`;
    expect(await rechazo(await mandar(marta.n, ruta, { opId: op(), codigo: "000000" }))).toEqual([
      400,
      "codigo_no_vale",
    ]);
    const p = { opId: op(), codigo: marta.codigo() };
    const nuevo = await lugar(await mandar(marta.n, ruta, p));
    expect(await lugar(await mandar(marta.n, ruta, p))).toBe(nuevo);
    expect(await enLaLista(rosa.correo)).toMatchObject({
      lugarId: nuevo,
      rol: "revisor",
      tieneAcceso: true,
      hasta: null,
    });
    const [ultimo] = (await leer<Pagina<Cambio>>(marta.n, `${PERSONAS}/historial?limite=1`)).filas;
    expect(ultimo).toMatchObject({ tipo: "acceso_devuelto", quien: "Marta Quispe" });
  });

  it("RF-TAL-52, EX-04: a una misma y al piso no se les cambia nada, y dice por qué; a quien no existe, 404", async () => {
    const yo = await enLaLista(marta.correo);
    const ana = await delEquipo(e, "revisor", "Ana del piso");
    const suya = await enLaLista(ana.correo);
    const cambiar = (id: string | undefined) =>
      mandar(marta.n, `${PERSONAS}/${id}/rol`, {
        opId: op(),
        rol: "solo_cifras",
        codigo: marta.codigo(),
      });
    const quitar = (id: string | undefined) =>
      mandar(marta.n, `${PERSONAS}/${id}/quitar`, { opId: op() });
    for (const mover of [cambiar, quitar]) {
      expect(await rechazo(await mover(yo?.lugarId))).toEqual([403, "es_su_propio_lugar"]);
      expect(await rechazo(await mover(suya?.lugarId))).toEqual([403, "es_del_piso"]);
      expect(await rechazo(await mover(crypto.randomUUID()))).toEqual([404, "no_encontrado"]);
    }
  });

  it("RF-TAL-52: quien revisa no cambia a nadie", async () => {
    const luis = await delEquipo(e, "revisor", "Luis que revisa");
    const rosa = await sumada(e, marta, "revisor");
    const suya = await enLaLista(rosa.correo);
    for (const [accion, cuerpo] of [
      ["nombre", { nombreId: suya?.nombreId, nombre: "Otra" }],
      ["rol", { rol: "administrador", codigo: luis.codigo() }],
      ["quitar", {}],
      ["devolver", { codigo: luis.codigo() }],
    ] as const)
      expect(
        await rechazo(
          await mandar(luis.n, `${PERSONAS}/${suya?.lugarId}/${accion}`, { opId: op(), ...cuerpo }),
        ),
        accion,
      ).toEqual([404, "no_encontrado"]);
    expect(await enLaLista(rosa.correo)).toEqual(suya);
  });
});
