// Lo que halló la revisión adversaria de R44, solicitud 2 (RF-TAL-52): estados a los que se
// llegaba y no debían existir, y mensajes que decían algo falso. Cada caso fallaba antes.
import { crearCorreo, VIGENCIA_DE_LA_LLAVE_MS } from "@coddvisor/correo";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { mandarLosCorreosDelEquipo, trabajosDeIdentidad } from "@coddvisor/identidad/servidor";
import { texto } from "@coddvisor/textos/correo";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cartaDeLaInvitacion,
  correoDelEquipo,
  correosDelEquipo,
} from "../src/correo-de-la-invitacion.ts";
import { entornoDePrueba, type Navegador, ORIGEN } from "./apoyo.ts";
import {
  baseDeTrabajos,
  correoNuevo,
  type DelEquipo,
  delEquipo,
  type EscenarioDelEquipo,
  encender,
  enviarInvitacion,
  escenarioDelEquipo,
  invitada,
  sumada,
} from "./equipo-apoyo.ts";
import { escenarioEnPGlite, problema } from "./postulaciones-apoyo.ts";

const PERSONAS = "/api/equipo/personas";
const INVITACIONES = `${PERSONAS}/invitaciones`;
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

const op = () => crypto.randomUUID();
const mandar = (n: Navegador, ruta: string, cuerpo: unknown) =>
  n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
const rechazo = async (r: Response) => {
  const p = await problema(r);
  return [r.status, p.clave.replace("identidad.errores.", "")];
};
interface Persona {
  lugarId: string;
  nombreId: string | null;
  nombre: string;
  correo: string;
  tieneAcceso: boolean;
  esDelPiso: boolean;
}
const enLaLista = async (correo: string): Promise<Persona> => {
  const r = await marta.n.pedir(`${PERSONAS}?limite=100`);
  const { filas } = (await r.json()) as { filas: Persona[] };
  return filas.find((p) => p.correo === correo) as Persona;
};
const hay = async () =>
  (await e.dueno<{ si: boolean }>("select identidad.hay_correos_por_mandar('talento') as si"))[0]
    ?.si;

describe("RF-TAL-52: el nombre", () => {
  it("RF-TAL-52: guardar el nombre sin cambiarlo, a quien nunca se le corrigió, no es un fallo del servidor", async () => {
    const ana = await delEquipo(e, "revisor", "Ana Torres");
    const suya = await enLaLista(ana.correo);
    expect(suya).toMatchObject({ nombre: "Ana Torres", nombreId: null });
    const r = await mandar(marta.n, `${PERSONAS}/${suya.lugarId}/nombre`, {
      opId: op(),
      nombreId: null,
      nombre: "Ana Torres",
    });
    expect(r.status, await r.clone().text()).toBeLessThan(500);
  });
});

describe("RF-TAL-52, EX-04: cada rechazo dice lo que es cierto", () => {
  it("RF-TAL-52: a quien tiene la cuenta suspendida, devolverle el acceso dice que su cuenta no está activa, no que otra persona lo cambió", async () => {
    const rosa = await sumada(e, marta, "revisor");
    await e.dueno("update control.cuenta set situacion = 'suspendida' where id = $1", [
      rosa.cuenta,
    ]);
    const suya = await enLaLista(rosa.correo);
    expect(suya.tieneAcceso).toBe(false);
    expect(
      await rechazo(
        await mandar(marta.n, `${PERSONAS}/${suya.lugarId}/devolver`, {
          opId: op(),
          codigo: marta.codigo(),
        }),
      ),
    ).toEqual([409, "cuenta_ya_no_activa"]);
  });

  it("RF-TAL-52: a quien salió del piso no se le dice que «es fija en el equipo»", async () => {
    const luis = await delEquipo(e, "revisor", "Luis Paredes");
    await e.dueno(
      "update control.equipo_coddvisor set vigente_hasta = now() where cuenta_id = $1",
      [luis.cuenta],
    );
    const suya = await enLaLista(luis.correo);
    expect(suya).toMatchObject({ tieneAcceso: false, esDelPiso: false });
    const devolver = await mandar(marta.n, `${PERSONAS}/${suya.lugarId}/devolver`, {
      opId: op(),
      codigo: marta.codigo(),
    });
    const invitar = await mandar(marta.n, INVITACIONES, {
      opId: op(),
      correo: luis.correo,
      nombre: "Luis",
      rol: "revisor",
      codigo: marta.codigo(),
    });
    for (const r of [devolver, invitar])
      expect(texto((await problema(r)).clave)).not.toContain("es fija en el equipo");
  });

  it("RF-TAL-52: a quien aceptó y después salió no se le dice que entre al panel", async () => {
    const i = await enviarInvitacion(e, marta);
    const lucia = await invitada(e, i);
    const aceptar = () => mandar(lucia.n, "/api/equipo/invitacion/aceptar", { codigo: i.codigo });
    expect((await aceptar()).status).toBe(204);
    const suya = await enLaLista(i.correo);
    expect(
      (await mandar(marta.n, `${PERSONAS}/${suya.lugarId}/quitar`, { opId: op() })).status,
    ).toBe(204);
    expect(texto((await problema(await aceptar())).clave)).not.toContain("entre al panel");
  });
});

describe("RF-TAL-52, EX-04: lo que se responde cuando ya no se puede", () => {
  it("RF-TAL-52: repetir un reenvío de una invitación que ya se canceló dice cómo quedó, igual que repetir el de invitar", async () => {
    const i = await enviarInvitacion(e, marta);
    const p = { opId: op(), envio: 1, codigo: marta.codigo() };
    const reenviar = () => mandar(marta.n, `${INVITACIONES}/${i.id}/reenviar`, p);
    expect((await reenviar()).status).toBe(200);
    expect(
      (await mandar(marta.n, `${INVITACIONES}/${i.id}/cancelar`, { opId: op(), envio: 2 })).status,
    ).toBe(204);
    expect((await reenviar()).status).toBe(410);
  });

  it("RF-TAL-52: donde no hay un rol que elegir (enviar otra vez) no se pide «elija otro»", async () => {
    const i = await enviarInvitacion(e, marta, { rol: "solo_cifras" });
    const ofrecer = (si: boolean) =>
      e.dueno(
        "update control.rol_del_equipo set es_ofrecible_al_invitar = $1 where codigo = 'solo_cifras'",
        [si],
      );
    await ofrecer(false);
    try {
      const r = await mandar(marta.n, `${INVITACIONES}/${i.id}/reenviar`, {
        opId: op(),
        envio: 1,
        codigo: marta.codigo(),
      });
      expect(r.status).toBe(422);
      expect(texto((await problema(r)).clave)).not.toContain("elija otro");
    } finally {
      await ofrecer(true);
    }
  });
});

describe("RF-TAL-52: a quién se invita", () => {
  it("RF-TAL-52: un correo que ninguna cuenta de Google puede tener no deja una invitación que nadie puede aceptar", async () => {
    const real = correoNuevo();
    const estados: Record<string, number> = {};
    for (const correo of [
      `<${real}>`,
      `lucia<${real}>`,
      `ana@example.com,${real.split("@")[0]}`,
      "lucia@gmail.com.",
    ])
      estados[correo.replace(real, "real")] = (
        await mandar(marta.n, INVITACIONES, {
          opId: op(),
          correo,
          nombre: "Lucía",
          rol: "revisor",
          codigo: marta.codigo(),
        })
      ).status;
    expect(Object.values(estados), JSON.stringify(estados)).toEqual([400, 400, 400, 400]);
  });
});

/** Un Resend que recuerda cada llave solo 24 horas, (paquetes/correo/limites.ts), y cuya respuesta se puede perder. */
function resendConReloj() {
  const llegados: string[] = [];
  const llaves = new Map<string, number>();
  const estado = { ahora: 0, pierdeLaRespuesta: false };
  const correo = crearCorreo({
    llave: "re_de_prueba",
    remitente: "Coddvisor <equipo@example.com>",
    fetch: (async (_u: unknown, o: { headers: Record<string, string>; body: string }) => {
      const llave = o.headers["idempotency-key"] as string;
      const vista = llaves.get(llave);
      if (vista === undefined || estado.ahora - vista > VIGENCIA_DE_LA_LLAVE_MS) {
        llaves.set(llave, estado.ahora);
        llegados.push(JSON.parse(o.body).to[0]);
      }
      if (estado.pierdeLaRespuesta) throw new Error("se cortó");
      return Response.json({ id: "uno" });
    }) as unknown as typeof fetch,
  });
  return { correo, llegados, estado };
}

describe("RF-TAL-52: la bandeja", () => {
  it("RF-TAL-52: un correo que pudo salir no se repite cuando su llave ya venció", async () => {
    const { correo: suyo } = await enviarInvitacion(e, marta);
    const r = resendConReloj();
    const vuelta = () =>
      mandarLosCorreosDelEquipo({
        base: baseDeTrabajos(e),
        sistema: "talento",
        correo: r.correo,
        pais: "PE",
        origen: ORIGEN,
        carta: (i) => cartaDeLaInvitacion({ origen: ORIGEN, pais: "PE", ...i }),
      });
    r.estado.pierdeLaRespuesta = true;
    await vuelta();
    expect(r.llegados).toEqual([suyo]);
    // La función estuvo cerrada un día y una hora (se restauró una copia, faltó la base): la invitación vale 7.
    r.estado.ahora += VIGENCIA_DE_LA_LLAVE_MS + 3_600_000;
    r.estado.pierdeLaRespuesta = false;
    await e.dueno(
      `update control.envio_de_correo set proximo_intento_en = now() - interval '24 hours', pudo_salir_en = pudo_salir_en - interval '25 hours'
          where situacion = 'pendiente'`,
    );
    await vuelta();
    expect(r.llegados).toEqual([suyo]);
  });

  it("RF-TAL-52: si lo que está mal es la dirección de donde sale, el correo espera y sale al corregirla: no queda fallido para siempre", async () => {
    const { id } = await enviarInvitacion(e, marta);
    // Bien escrita, pero de un subdominio que Resend no reconoce (422, invalid_from_address).
    const CORREO_DEL_EQUIPO_DIRECCION = "equipo@otro.example.com";
    expect(
      correoDelEquipo({ CORREO_DEL_EQUIPO_LLAVE: "re_de_prueba", CORREO_DEL_EQUIPO_DIRECCION })
        .encendido,
    ).toBe(true);
    await mandarLosCorreosDelEquipo({
      base: baseDeTrabajos(e),
      sistema: "talento",
      correo: crearCorreo({
        llave: "re_de_prueba",
        remitente: `Coddvisor Talento <${CORREO_DEL_EQUIPO_DIRECCION}>`,
        fetch: (async () =>
          Response.json(
            { statusCode: 422, name: "invalid_from_address", message: "Invalid `from` field." },
            { status: 422 },
          )) as unknown as typeof fetch,
      }),
      pais: "PE",
      origen: ORIGEN,
      carta: (i) => cartaDeLaInvitacion({ origen: ORIGEN, pais: "PE", ...i }),
    });
    const [f] = await e.dueno<{ situacion: string }>(
      "select situacion from control.envio_de_correo where invitacion_id = $1",
      [id],
    );
    expect(f?.situacion).toBe("pendiente");
  });

  it("RF-TAL-52: si al entorno le falta el país, el reloj no despierta la función a cada minuto sin poder mandar nada", async () => {
    await enviarInvitacion(e, marta);
    const { TALENTO_PAIS: _, ...sinPais } = { ...entornoDePrueba(), TALENTO_PAIS: undefined };
    const correos = correosDelEquipo({
      ...sinPais,
      CORREO_DEL_EQUIPO_LLAVE: "re_de_prueba",
      CORREO_DEL_EQUIPO_DIRECCION: "equipo@avisos.example.com",
    });
    const enviar = trabajosDeIdentidad({
      base: baseDeTrabajos(e),
      sistema: "talento",
      correos,
      cola: { encolar: async () => {} },
    }).find((t) => t.nombre === "enviar_correos");
    expect(await enviar?.manejar({}, op())).toBe("0 enviados, 1 esperan, 0 fallidos");
    expect(await hay()).toBe(false);
  });

  it("RF-TAL-52: si al entorno le falta el país no sale ningún correo, y la respuesta lo dice", async () => {
    const otro = await escenarioEnPGlite(google, {
      entorno: {
        ...entornoDePrueba(),
        TALENTO_PAIS: undefined,
        CORREO_DEL_EQUIPO_LLAVE: "re_de_prueba",
        CORREO_DEL_EQUIPO_DIRECCION: "equipo@avisos.example.com",
      },
      ahora: () => reloj.ahora,
    });
    const reloj = { ahora: Date.now() };
    await encender(otro);
    const quien = await delEquipo({ ...otro, reloj } as EscenarioDelEquipo);
    const r = await mandar(quien.n, INVITACIONES, {
      opId: op(),
      correo: correoNuevo(),
      nombre: "Lucía",
      rol: "revisor",
      codigo: quien.codigo(),
    });
    expect(r.status, await r.clone().text()).toBe(201);
    expect(((await r.json()) as { correoEncendido: boolean }).correoEncendido).toBe(false);
  });
});
