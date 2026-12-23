// RF-TAL-02 (R29 de Talento, T6): corregir el RUC por la ruta. La regla de la
// base (quién, cuándo y qué deja de valer) se prueba en PostgreSQL, en
// carreras/corregir-el-ruc.test.ts; aquí, lo que ve quien pide.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { negocioEnPeru } from "./apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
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
  await google?.cerrar();
});

/** Corrige como la pantalla: dice también el RUC que la persona vio. */
const corregir = (
  g: Negocio,
  identificadorTributario: string,
  { visto = g.ruc ?? "", opId = crypto.randomUUID() as string } = {},
) =>
  g.n.pedir("/api/negocio/identificador", {
    method: "POST",
    body: JSON.stringify({ opId, visto, identificadorTributario }),
  });

const sePuede = async (g: Negocio) =>
  (
    (await (await g.n.pedir("/api/negocio/identificador")).json()) as {
      sePuedeCorregir: boolean;
    }
  ).sePuedeCorregir;

const avisoDeCaja = (g: Negocio, id: string) => ({
  id,
  opId: crypto.randomUUID(),
  establecimientoId: g.localId,
  oficio: "caja",
  puesto: "Cajera o cajero",
  tareas: "Cobrar y cuadrar la caja.",
  pideExperiencia: false,
  opciones: [
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ],
});

const rucDe = async ({ negocioId }: Pick<Negocio, "negocioId">) =>
  (
    await e.dueno<{ ruc: string }>(
      "select identificador_tributario as ruc from nucleo.empresa where tenant_id = $1",
      [negocioId],
    )
  )[0]?.ruc;

/** La misma cuenta registra otro negocio en otra pestaña: queda activo. */
async function segundoNegocio(g: Negocio): Promise<Negocio> {
  const ruc = rucDePrueba();
  const r = await g.n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(ruc)),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  const { negocioId } = (await r.json()) as { negocioId: string };
  const { locales } = (await (await g.n.pedir("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  return { ...g, negocioId, localId: locales[0]?.id ?? "", ruc };
}

/** Una consulta activa y habida de su RUC de hoy, sin ningún aviso enviado. */
const consultado = (g: Negocio) =>
  e.dueno(
    `insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente)
     values (nucleo.uuid_nuevo(), $1, 'activo_y_habido', false, 'prueba')`,
    [g.negocioId],
  );

describe("RF-TAL-02: corregir mi RUC por el servidor", () => {
  it("RF-TAL-02: corrige y queda limpio, sin espacios ni guiones", async () => {
    const g = await negocio(e);
    const nuevo = rucDePrueba();

    const r = await corregir(g, ` ${nuevo.slice(0, 2)}-${nuevo.slice(2)} `);

    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toEqual({ identificadorTributario: nuevo });
    expect(await rucDe(g)).toBe(nuevo);
  });

  it("RF-TAL-02: un RUC mal escrito se rechaza igual que al abrir", async () => {
    const g = await negocio(e);

    const r = await corregir(g, "20131312956");

    expect(r.status).toBe(422);
    expect(await r.json()).toEqual({
      type: "about:blank",
      title: "identidad.errores.ruc_mal_escrito",
      status: 422,
      clave: "identidad.errores.ruc_mal_escrito",
      detalle: ["ruc"],
    });
    expect(await rucDe(g)).toBe(g.ruc);
  });

  it("RF-TAL-02: se puede corregir sin avisos enviados, y con uno ya no", async () => {
    const g = await negocio(e);
    expect(await sePuede(g)).toBe(true);
    await avisoVisible(e, g);

    expect(await sePuede(g)).toBe(false);
    const r = await corregir(g, rucDePrueba());
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.ruc_ya_no_se_corrige");
    expect(await rucDe(g)).toBe(g.ruc);
  });

  it("RF-TAL-02: al RUC de otro negocio responde como al registrar", async () => {
    const [g, otro] = [await negocio(e), await negocio(e)];

    const r = await corregir(g, otro.ruc ?? "");

    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("identidad.errores.identificador_con_otro_negocio");
  });

  it("RF-TAL-02: a quien no es la dueña principal no se le ofrece ni se le permite", async () => {
    const g = await negocio(e);
    const encargada = await integrante(e, g, "encargado");

    expect(await sePuede(encargada)).toBe(false);
    const r = await corregir(encargada, rucDePrueba(), { visto: g.ruc ?? "" });
    expect(r.status).toBe(403);
    expect(await rucDe(g)).toBe(g.ruc);
  });

  it("RF-TAL-02: lo que se corrige mirando un negocio no cambia el RUC de otro", async () => {
    // Pestaña 1: «Corregir mi RUC» del primer negocio. Pestaña 2: registra el segundo, que queda activo.
    const primero = await negocio(e);
    const segundo = await segundoNegocio(primero);

    const r = await corregir(primero, rucDePrueba());

    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.ruc_cambio");
    expect(await rucDe(segundo)).toBe(segundo.ruc);
    expect(await rucDe(primero)).toBe(primero.ruc);
  });

  it("RF-TAL-02: si el negocio abierto es otro y ya tiene ese RUC, no responde «corregido»", async () => {
    const primero = await negocio(e);
    const segundo = await segundoNegocio(primero);

    const r = await corregir(primero, segundo.ruc ?? "");

    expect(r.status, await r.clone().text()).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.ruc_cambio");
    expect(await rucDe(primero)).toBe(primero.ruc);
  });

  it("RF-TAL-02: si el negocio abierto es otro, lo dice, y no que «ya envió un aviso»", async () => {
    const primero = await negocio(e);
    await avisoVisible(e, await segundoNegocio(primero));

    const r = await corregir(primero, rucDePrueba());

    expect((await problema(r)).clave).toBe("talento.errores.ruc_cambio");
  });

  it("RF-TAL-02: guardar el mismo RUC no cambia nada, y repetirlo responde lo mismo aunque después se corrija", async () => {
    const g = await negocio(e);
    const [nuevo, opId] = [rucDePrueba(), crypto.randomUUID()];
    expect((await corregir(g, g.ruc ?? "", { opId })).status).toBe(200);
    expect((await corregir(g, nuevo)).status).toBe(200);

    expect((await corregir(g, g.ruc ?? "", { opId })).status).toBe(200);
    // El mismo op_id con otro RUC es otra operación.
    expect((await corregir(g, nuevo, { opId })).status).toBe(409);
    expect(await rucDe(g)).toBe(nuevo);
  });

  it("RF-TAL-02: un RUC visto que la base no puede leer es un dato malo, no una falla nuestra", async () => {
    const g = await negocio(e);

    expect((await corregir(g, rucDePrueba(), { visto: "20\u0000" })).status).toBe(400);
    expect(await rucDe(g)).toBe(g.ruc);
  });

  it("RF-TAL-02: sin un negocio abierto, lo dice y no habla de un aviso", async () => {
    const g = await negocio(e);
    const encargada = await integrante(e, g, "encargado");
    await e.dueno(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      [g.negocioId, encargada.cuenta],
    );

    for (const r of [
      await corregir(encargada, rucDePrueba(), { visto: g.ruc ?? "" }),
      await encargada.n.pedir("/api/negocio/identificador"),
    ]) {
      expect(r.status).toBe(404);
      const { clave } = await problema(r);
      expect(clave).toBe("talento.errores.sin_negocio_abierto");
      expect(texto(clave)).not.toContain("aviso");
    }
  });

  it("RF-TAL-02: una corrección que vio el RUC de antes no pisa la que se hizo después", async () => {
    const g = await negocio(e);
    const bueno = rucDePrueba();
    expect((await corregir(g, bueno)).status).toBe(200);

    expect((await corregir(g, rucDePrueba())).status).toBe(409);
    expect(await rucDe(g)).toBe(bueno);
    // Quien vio el de hoy sí lo cambia.
    expect((await corregir(g, rucDePrueba(), { visto: bueno })).status).toBe(200);
  });

  it("RF-TAL-25: corregido el RUC, lo consultado del anterior no dice que es persona jurídica", async () => {
    const g = await negocio(e);
    await consultado(g);
    const juridica = async () =>
      (
        await e.dueno<{ j: boolean }>("select empleo.es_persona_juridica($1) as j", [g.negocioId])
      )[0]?.j;
    expect(await juridica()).toBe(true);

    expect((await corregir(g, rucDePrueba("personaNatural"))).status).toBe(200);

    expect(await juridica()).toBe(false);
  });

  it("RF-TAL-02: repetir una corrección con su op_id responde lo mismo aunque haya otra después", async () => {
    const g = await negocio(e);
    const [uno, dos, opId] = [rucDePrueba(), rucDePrueba(), crypto.randomUUID()];
    expect((await corregir(g, uno, { opId })).status).toBe(200);
    expect((await corregir(g, dos, { visto: uno })).status).toBe(200);

    const repetida = await corregir(g, uno, { opId });

    expect(repetida.status, await repetida.clone().text()).toBe(200);
    expect(await repetida.json()).toEqual({ identificadorTributario: uno });
    expect(await rucDe(g)).toBe(dos);
  });

  it("RF-TAL-02: quien no es la dueña principal no recibe un «corregido» al repetir el op_id", async () => {
    const g = await negocio(e);
    const [nuevo, opId] = [rucDePrueba(), crypto.randomUUID()];
    expect((await corregir(g, nuevo, { opId })).status).toBe(200);
    const encargada = await integrante(e, g, "encargado");

    expect((await corregir(encargada, nuevo, { visto: nuevo, opId })).status).toBe(403);
  });

  it("RF-TAL-04: con un RUC que no está en la lista, publicar dice que lo revise y se puede corregir", async () => {
    const g = await negocio(e);
    // Como un RUC guardado mal antes de que se revisara al registrar.
    await e.dueno(
      "update nucleo.empresa set identificador_tributario = '20000000000' where tenant_id = $1",
      [g.negocioId],
    );
    const id = crypto.randomUUID();
    const guardado = await g.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify(avisoDeCaja(g, id)),
    });
    expect(guardado.status, await guardado.clone().text()).toBe(201);

    const r = await g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });

    expect(r.status).toBe(422);
    expect((await problema(r)).clave).toBe("talento.errores.ruc_no_encontrado");
    expect(await sePuede(g)).toBe(true);
  });
});
