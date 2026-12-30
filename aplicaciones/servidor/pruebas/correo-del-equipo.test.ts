// R44, T24 y T26 (RF-TAL-52, RNF-USA-01): el correo de la invitación al equipo, y
// mandarlo. Dice quién invita, el rol, hasta cuándo vale y trae un botón. Si el
// servicio de correo no responde, la invitación queda igual y el correo sale una sola
// vez cuando vuelve. Lo cancelado no sale. Nada de la persona queda en un registro.
import { crearCorreo } from "@coddvisor/correo";
import { correoFalso } from "@coddvisor/correo/pruebas";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import {
  enlaceAlEquipo,
  type InvitacionEnCarta,
  mandarLosCorreosDelEquipo,
  trabajosDeIdentidad,
} from "@coddvisor/identidad/servidor";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cartaDeLaInvitacion,
  correoDelEquipo,
  correosDelEquipo,
  nombreEnLaCarta,
} from "../src/correo-de-la-invitacion.ts";
import { LOGO_DEL_CORREO } from "../src/correo-del-codigo.ts";
import { ORIGEN } from "./apoyo.ts";
import {
  baseDeTrabajos,
  correoNuevo,
  type DelEquipo,
  delEquipo,
  type EscenarioDelEquipo,
  escenarioDelEquipo,
} from "./equipo-apoyo.ts";

const ENLACE = enlaceAlEquipo(ORIGEN, "0193aaaa-0000-7000-8000-000000000001", "ab".repeat(32));
const carta = cartaDeLaInvitacion({
  origen: ORIGEN,
  pais: "PE",
  enlace: ENLACE,
  nombre: "Lucía",
  invita: "Marta Quispe",
  claveDelRol: "identidad.roles_del_equipo.revisor",
  venceEn: new Date("2027-02-12T03:30:00Z"),
  zona: "America/Lima",
});

describe("RF-TAL-52, RNF-USA-01: el correo de la invitación", () => {
  it("RF-TAL-52: dice quién invita, el rol, hasta cuándo vale en la hora del país y un solo botón, en las dos versiones", () => {
    expect(carta.asunto).toBe("Marta Quispe le invita al equipo de Coddvisor");
    for (const version of [carta.html, carta.texto]) {
      expect(version).toContain("Hola, Lucía:");
      expect(version).toContain("Marta Quispe le invita a ayudar en Coddvisor Talento");
      expect(version).toContain("«Revisor»");
      // Las 3:30 del 12 en la hora universal todavía son las 22:30 del 11 en Lima.
      expect(version).toContain("11/02/2027");
      expect(version).toContain("22:30");
      expect(version).toContain("cuenta de Google de este correo");
      expect(version).toContain("¿No la esperaba?");
    }
    expect(carta.html.match(/<a\s[^>]*href="([^"]+)"/g)).toHaveLength(1);
    expect(carta.html).toContain(`href="${ENLACE}"`);
    expect(carta.texto).toContain(ENLACE);
  });

  it("RF-TAL-52: el enlace lleva a su pantalla, y su parte secreta va después de «#»: no queda en ningún registro", () => {
    const u = new URL(ENLACE);
    expect(`${u.origin}${u.pathname}`).toBe(`${ORIGEN}/equipo/invitacion`);
    expect(u.search).toBe("");
    expect(u.hash).toMatch(/^#0193aaaa-0000-7000-8000-000000000001\.[A-Za-z0-9_-]{43}$/);
  });

  it("RNF-USA-01: un nombre con marcas HTML sale como texto, y la única imagen es el logo", () => {
    const rara = cartaDeLaInvitacion({
      origen: ORIGEN,
      pais: "PE",
      enlace: ENLACE,
      nombre: '<img src="https://ejemplo.invalid/x.png">',
      invita: "<b>Marta</b>\r\nBcc: otra@example.com",
      claveDelRol: "identidad.roles_del_equipo.administrador",
      venceEn: new Date("2027-02-12T03:30:00Z"),
      zona: "America/Lima",
    });
    expect(rara.html.match(/<img[^>]*>/g)).toHaveLength(1);
    expect(rara.html).toContain(`${ORIGEN}${LOGO_DEL_CORREO}`);
    expect(rara.html).not.toContain("<b>Marta</b>");
    expect(rara.asunto).not.toMatch(/[\r\n]/);
  });
});

describe("RF-TAL-52: un nombre en la carta no trae una dirección ni otra línea", () => {
  it.each([
    ["Marta Quispe Rojas", "Marta Quispe Rojas"],
    ["José M. Ruiz", "José M. Ruiz"],
    ["Ma.Elena", "Ma. Elena"],
    ["Verifique en https://malo.example/entrar", "Verifique en https malo. example entrar"],
    ["www.malo.example", "www. malo. example"],
    ["Marta\n\nAcepte aquí: malo.example", "Marta Acepte aquí malo. example"],
    ["Ana\u202Eedoc\u200B", "Ana edoc"],
    ["ana@malo.example", "ana malo. example"],
  ])("RF-TAL-52: «%s» sale como «%s»", (escrito, sale) => {
    expect(nombreEnLaCarta(escrito)).toBe(sale);
  });
});

let google: GoogleFalso;
let e: EscenarioDelEquipo;
let marta: DelEquipo;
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
beforeEach(async () => {
  await e.dueno(
    "update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null where situacion = 'pendiente'",
  );
});

/** Marta invita por la puerta de la base: las rutas tienen su propia prueba. */
async function invitar(correo = correoNuevo()): Promise<{ id: string; correo: string }> {
  const [f] = await e.dueno<{ id: string }>(
    `with abierto as (select portero.abrir_equipo($1, $2, (select s.id from control.sesion s where s.cuenta_id = $2 limit 1)) as si),
          paso as (select ultimo_paso + 1 as n from control.segundo_paso where cuenta_id = $2 and estado = 'activo')
     select i.id from abierto, paso, lateral identidad.invitar_al_equipo(gen_random_uuid(), case when abierto.si then paso.n end, $3, 'Lucía Ramos', 'revisor') i`,
    [e.s.entorno.PORTERO_LLAVE, marta.cuenta, correo],
  );
  return { id: f?.id as string, correo };
}
const comoVa = async (id: string) =>
  (
    await e.dueno<{ situacion: string; intentos: number; falta: number }>(
      `select situacion, intentos, extract(epoch from proximo_intento_en - now())::int as falta
         from control.envio_de_correo where invitacion_id = $1`,
      [id],
    )
  )[0];
const pasaElTiempo = () =>
  e.dueno(
    "update control.envio_de_correo set proximo_intento_en = now() - interval '1 second' where situacion = 'pendiente'",
  );
const mandar = (correo: Parameters<typeof mandarLosCorreosDelEquipo>[0]["correo"]) =>
  mandarLosCorreosDelEquipo({
    base: baseDeTrabajos(e),
    sistema: "talento",
    correo,
    pais: "PE",
    origen: ORIGEN,
    carta: (i) => cartaDeLaInvitacion({ origen: ORIGEN, pais: "PE", ...i }),
  });

describe("RF-TAL-52: mandar los correos de la bandeja", () => {
  it("RF-TAL-52: a cada persona invitada le sale el suyo, una sola vez, con el enlace que abre su invitación", async () => {
    const correo = correoFalso();
    const lucia = await invitar();
    const rosa = await invitar();
    expect(await mandar(correo)).toEqual({ enviados: 2, esperan: 0, fallidos: 0 });
    expect(correo.enviados.map((c) => c.para).sort()).toEqual([lucia.correo, rosa.correo].sort());
    expect((await comoVa(lucia.id))?.situacion).toBe("enviado");

    const suyo = correo.enviados.find((c) => c.para === lucia.correo);
    const codigo = /equipo\/invitacion#([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})/.exec(
      suyo?.texto ?? "",
    );
    expect(codigo?.[1]).toBe(lucia.id);
    const [abre] = await e.dueno<{ si: boolean }>(
      `select exists (select 1 from control.invitacion_al_equipo where id = $1
         and huella_del_enlace = encode(sha256(convert_to(encode(decode(translate($2, '-_', '+/') || '=', 'base64'), 'hex'), 'UTF8')), 'hex')) as si`,
      [codigo?.[1], codigo?.[2]],
    );
    expect(abre?.si).toBe(true);

    await pasaElTiempo();
    expect(await mandar(correo)).toEqual({ enviados: 0, esperan: 0, fallidos: 0 });
    expect(correo.enviados).toHaveLength(2);
  });

  it("RF-TAL-52: si el servicio de correo no responde, la invitación queda y el correo sale una vez cuando vuelve", async () => {
    const correo = correoFalso();
    const { id } = await invitar();
    // Lo recibió, pero su respuesta no llegó: al repetirlo, la misma llave no manda otro.
    correo.fallaCon("sin_respuesta", 1);
    expect(await mandar(correo)).toEqual({ enviados: 0, esperan: 1, fallidos: 0 });
    expect(await comoVa(id)).toMatchObject({ situacion: "pendiente", intentos: 1 });
    // Quien administra lee en su lista que no salió, y no que va en camino.
    const lista = await marta.n.pedir("/api/equipo/personas/invitaciones");
    expect(
      ((await lista.json()) as { filas: { id: string }[] }).filas.find((f) => f.id === id),
    ).toMatchObject({ correoSituacion: "pendiente", correoIntentos: 1 });
    // No se insiste enseguida.
    expect(await mandar(correo)).toEqual({ enviados: 0, esperan: 0, fallidos: 0 });
    await pasaElTiempo();
    expect(await mandar(correo)).toEqual({ enviados: 1, esperan: 0, fallidos: 0 });
    expect(await comoVa(id)).toMatchObject({ situacion: "enviado", intentos: 2 });
    expect(correo.enviados.filter((c) => c.llave === correo.enviados[0]?.llave)).toHaveLength(1);
    expect(correo.enviados).toHaveLength(1);
  });

  it("RF-TAL-52: cada intento espera más que el anterior, y nunca más de una hora", async () => {
    const correo = correoFalso();
    const { id } = await invitar();
    correo.fallaCon("sin_cupo", 9);
    const esperas: number[] = [];
    for (let n = 0; n < 9; n++) {
      await pasaElTiempo();
      await mandar(correo);
      esperas.push((await comoVa(id))?.falta ?? 0);
    }
    for (const [n, s] of [60, 120, 240, 480, 960, 1920, 3600, 3600, 3600].entries())
      expect(Math.abs((esperas[n] ?? 0) - s), `intento ${n + 1}: ${esperas[n]}`).toBeLessThan(5);
  });

  it("RF-TAL-52: una dirección que no sirve queda fallida y no se insiste; una llave que ya se usó es que ya salió", async () => {
    const correo = correoFalso();
    const mala = await invitar();
    correo.fallaCon("rechazado", 1);
    expect(await mandar(correo)).toEqual({ enviados: 0, esperan: 0, fallidos: 1 });
    expect((await comoVa(mala.id))?.situacion).toBe("fallido");
    // El nombre de quien invita cambió entre dos intentos: el primero sí había salido.
    const repetida = await invitar();
    correo.fallaCon("llave_usada", 1);
    expect(await mandar(correo)).toEqual({ enviados: 1, esperan: 0, fallidos: 0 });
    expect((await comoVa(repetida.id))?.situacion).toBe("enviado");
  });

  it("RF-TAL-52: con el correo apagado no se cae: queda anotado que se intentó, y sale al encenderlo", async () => {
    const { id } = await invitar();
    const apagado = crearCorreo({ llave: undefined, remitente: undefined });
    expect(await mandar(apagado)).toEqual({ enviados: 0, esperan: 1, fallidos: 0 });
    expect(await comoVa(id)).toMatchObject({ situacion: "pendiente", intentos: 1 });
    await pasaElTiempo();
    const correo = correoFalso();
    expect(await mandar(correo)).toEqual({ enviados: 1, esperan: 0, fallidos: 0 });
  });

  it("RF-TAL-52: lo que se canceló no sale; una carta que no se puede armar no frena a las demás", async () => {
    const correo = correoFalso();
    const cancelada = await invitar();
    await e.dueno(
      "update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null where id = $1",
      [cancelada.id],
    );
    const rota = await invitar();
    const buena = await invitar();
    const r = await mandarLosCorreosDelEquipo({
      base: baseDeTrabajos(e),
      sistema: "talento",
      correo,
      pais: "PE",
      origen: ORIGEN,
      carta: (i) => {
        if (i.enlace.includes(rota.id)) throw new Error("una clave de texto que falta");
        return cartaDeLaInvitacion({ origen: ORIGEN, pais: "PE", ...i });
      },
    });
    expect(r).toEqual({ enviados: 1, esperan: 1, fallidos: 0 });
    expect(correo.enviados.map((c) => c.para)).toEqual([buena.correo]);
    expect((await comoVa(rota.id))?.situacion).toBe("pendiente");
  });

  it("RNF-PRI-06: lo que sale mal se anota sin el correo, el nombre ni el enlace de nadie", async () => {
    const dicho: string[] = [];
    const oir = (...x: unknown[]) => void dicho.push(x.map(String).join(" "));
    const avisa = vi.spyOn(console, "warn").mockImplementation(oir);
    try {
      const correo = correoFalso();
      const { correo: suyo } = await invitar();
      correo.fallaCon("sin_permiso", 1);
      await mandar(correo);
      expect(dicho.join("\n")).toContain("sin_permiso");
      for (const dato of [suyo, "Lucía", "Marta", "#"])
        expect(dicho.join("\n")).not.toContain(dato);
    } finally {
      avisa.mockRestore();
    }
  });
});

describe("RF-TAL-52: los trabajos que mandan los correos y cuidan la lista", () => {
  const deLaPrueba = (correo: Parameters<typeof mandar>[0]) => ({
    correo,
    pais: "PE",
    origen: ORIGEN,
    carta: (i: InvitacionEnCarta) => cartaDeLaInvitacion({ origen: ORIGEN, pais: "PE", ...i }),
  });
  const trabajos = (
    correos: Parameters<typeof trabajosDeIdentidad>[0]["correos"],
    encolados: string[] = [],
    lote?: number,
  ) =>
    trabajosDeIdentidad({
      base: baseDeTrabajos(e),
      sistema: "talento",
      correos,
      cola: { encolar: async (nombre) => void encolados.push(nombre) },
      ...(lote ? { lote } : {}),
    });
  const correr = async (lista: ReturnType<typeof trabajos>, nombre: string) =>
    lista.find((t) => t.nombre === nombre)?.manejar({}, crypto.randomUUID());

  it("RF-TAL-52, RF-TAL-55: son tres, cada uno con su hora y uno a la vez", () => {
    expect(
      trabajos(deLaPrueba(correoFalso())).map(
        ({ nombre, cada, claveFija, unoPorClave, soloSi }) => ({
          nombre,
          cada,
          claveFija,
          unoPorClave,
          soloSi,
        }),
      ),
    ).toEqual([
      {
        nombre: "enviar_correos",
        cada: "* * * * *",
        claveFija: "enviar_correos",
        unoPorClave: true,
        // Pregunta por los suyos: con los de otro sistema no despierta a nadie.
        soloSi: "identidad.hay_correos_por_mandar('talento')",
      },
      {
        nombre: "cuidar_el_equipo",
        cada: "45 * * * *",
        claveFija: "cuidar_el_equipo",
        unoPorClave: true,
        soloSi: undefined,
      },
      {
        nombre: "limpiar_codigos",
        cada: "15 8 * * *",
        claveFija: "limpiar_codigos",
        unoPorClave: true,
        soloSi: undefined,
      },
    ]);
  });

  it("RF-TAL-52: enviar_correos manda los que esperan, y lo que dice al terminar no nombra a nadie", async () => {
    const correo = correoFalso();
    const { correo: suyo } = await invitar();
    const dijo = await correr(trabajos(deLaPrueba(correo)), "enviar_correos");
    expect(correo.enviados.map((c) => c.para)).toEqual([suyo]);
    expect(dijo).toBe("1 enviados, 0 esperan, 0 fallidos");
  });

  it("RF-TAL-52: sin la llave, sin saber dónde se acepta o sin el país, el trabajo no se cae: queda anotado, y el reloj no insiste a cada minuto", async () => {
    const todo = {
      CORREO_DEL_EQUIPO_LLAVE: "re_de_prueba",
      CORREO_DEL_EQUIPO_DIRECCION: "equipo@avisos.example.com",
      TALENTO_ORIGEN: ORIGEN,
      TALENTO_PAIS: "PE",
    };
    const { id } = await invitar();
    let intentos = 0;
    for (const falta of Object.keys(todo)) {
      await pasaElTiempo();
      const correos = correosDelEquipo({ ...todo, [falta]: undefined });
      // Lo mismo que se le dice a quien invita.
      expect(correos.correo.encendido, falta).toBe(false);
      expect(await correr(trabajos(correos), "enviar_correos"), falta).toBe(
        "0 enviados, 1 esperan, 0 fallidos",
      );
      intentos += 1;
      expect(await comoVa(id), falta).toMatchObject({ situacion: "pendiente", intentos });
      const [hay] = await e.dueno<{ si: boolean }>(
        "select identidad.hay_correos_por_mandar('talento') as si",
      );
      expect(hay?.si, falta).toBe(false);
    }
    expect(correosDelEquipo(todo).correo.encendido).toBe(true);
  });

  it("RF-TAL-52, RNF-PRI-06: cuidar_el_equipo vacía la que venció, y vuelve a pasar mientras quede algo", async () => {
    const uno = await invitar();
    const dos = await invitar();
    await e.dueno(
      "update control.invitacion_al_equipo set vence_en = now() - interval '1 minute' where id = any($1)",
      [[uno.id, dos.id]],
    );
    const encolados: string[] = [];
    const lista = trabajos(correosDelEquipo({}), encolados, 1);
    await correr(lista, "cuidar_el_equipo");
    expect(encolados).toEqual(["cuidar_el_equipo"]);
    await correr(lista, "cuidar_el_equipo");
    const quedan = () =>
      e.dueno<{ n: number }>(
        "select count(*)::int as n from control.invitacion_al_equipo where id = any($1) and (correo is not null or situacion <> 'vencida')",
        [[uno.id, dos.id]],
      );
    expect((await quedan())[0]?.n).toBe(0);
    encolados.length = 0;
    await correr(lista, "cuidar_el_equipo");
    expect(encolados).toEqual([]);
  });
});

describe("RF-TAL-52: de quién llega el correo", () => {
  it("RF-TAL-52: con la llave y su dirección está encendido; si falta una, o la dirección está mal escrita, apagado", () => {
    const llave = "re_de_prueba";
    expect(
      correoDelEquipo({
        CORREO_DEL_EQUIPO_LLAVE: llave,
        CORREO_DEL_EQUIPO_DIRECCION: "equipo@avisos.example.com",
      }).encendido,
    ).toBe(true);
    for (const mal of [
      {},
      { CORREO_DEL_EQUIPO_LLAVE: llave },
      { CORREO_DEL_EQUIPO_DIRECCION: "equipo@avisos.example.com" },
      { CORREO_DEL_EQUIPO_LLAVE: llave, CORREO_DEL_EQUIPO_DIRECCION: "Equipo <equipo@x.com>" },
      { CORREO_DEL_EQUIPO_LLAVE: llave, CORREO_DEL_EQUIPO_DIRECCION: "sin-arroba" },
      { CORREO_DEL_EQUIPO_LLAVE: llave, CORREO_DEL_EQUIPO_DIRECCION: "equipo@avisos..example.com" },
    ])
      expect(correoDelEquipo(mal).encendido, JSON.stringify(mal)).toBe(false);
  });
});
