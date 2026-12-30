// R44, T32 (RF-TAL-52, EX-04): lo que ve y hace quien abre el enlace de una invitación al
// equipo de Coddvisor. Sin haber entrado, o con otra cuenta, solo lee cómo está: ni quién
// invita, ni el rol, ni qué correo se invitó. Acepta la persona de ese correo, con Google
// y con su propia app. La invitación le deja crear su cuenta, también con Talento cerrado.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador, ORIGEN, perfil } from "./apoyo.ts";
import {
  conSuApp,
  type DelEquipo,
  delEquipo,
  type EscenarioDelEquipo,
  enviarInvitacion,
  escenarioDelEquipo,
  invitada,
} from "./equipo-apoyo.ts";
import { entrar, problema } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: EscenarioDelEquipo;
let marta: DelEquipo;
const VER = "/api/equipo/invitacion/ver";
const ACEPTAR = "/api/equipo/invitacion/aceptar";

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

const mandar = (n: Navegador, ruta: string, codigo: string) =>
  n.pedir(ruta, { method: "POST", body: JSON.stringify({ codigo }) });
const ver = async (n: Navegador, codigo: string) => {
  const r = await mandar(n, VER, codigo);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as Record<string, unknown>;
};
const rechazo = async (r: Response) => [
  r.status,
  (await problema(r)).clave.replace("identidad.errores.", ""),
];
/** Lo que lee cualquiera que no sea la persona invitada. */
const soloComoEsta = (situacion: string) => ({
  situacion,
  esSuya: false,
  rol: null,
  nombre: null,
  invita: null,
  venceEn: null,
});
const cancelar = (id: string) =>
  marta.n.pedir(`/api/equipo/personas/invitaciones/${id}/cancelar`, {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID(), envio: 1 }),
  });
const vencer = (id: string) =>
  e.dueno(
    "update control.invitacion_al_equipo set vence_en = now() - interval '1 minute' where id = $1",
    [id],
  );

describe("RF-TAL-52: ver la invitación", () => {
  it("RF-TAL-52: sin haber entrado dice solo cómo está; a la persona invitada, quién la invita, el rol y hasta cuándo", async () => {
    const { codigo, correo, venceEn } = await enviarInvitacion(e, marta);
    expect(await ver(new Navegador(e.app), codigo)).toEqual(soloComoEsta("pendiente"));
    // Entra con el Google de ese correo: la cuenta nace con la invitación.
    const lucia = new Navegador(e.app);
    await lucia.entrar(e.google, perfil({ email: correo }));
    expect(await ver(lucia, codigo)).toEqual({
      situacion: "pendiente",
      esSuya: true,
      rol: "revisor",
      nombre: "Lucía Ramos",
      invita: "Marta Quispe",
      venceEn,
    });
  });

  it("RF-TAL-52: con otra cuenta lee que es para otro correo, y no cuál", async () => {
    const { codigo, correo } = await enviarInvitacion(e, marta);
    const otra = await entrar(e);
    const r = await mandar(otra.n, VER, codigo);
    const texto = await r.clone().text();
    expect(await r.json()).toEqual(soloComoEsta("de_otro_correo"));
    for (const dato of [correo, "Marta", "Lucía", "revisor"]) expect(texto).not.toContain(dato);
    expect(await rechazo(await mandar(otra.n, ACEPTAR, codigo))).toEqual([
      403,
      "invitacion_de_otro_correo",
    ]);
  });

  it("RF-TAL-52: vencida y cancelada lo dicen, también sin haber entrado; un enlace anterior o inventado no abre nada", async () => {
    const vencida = await enviarInvitacion(e, marta);
    await vencer(vencida.id);
    const cancelada = await enviarInvitacion(e, marta);
    expect((await cancelar(cancelada.id)).status).toBe(204);
    const suelto = new Navegador(e.app);
    expect(await ver(suelto, vencida.codigo)).toEqual(soloComoEsta("vencida"));
    expect(await ver(suelto, cancelada.codigo)).toEqual(soloComoEsta("cancelada"));

    const vieja = await enviarInvitacion(e, marta);
    const otra = await marta.n.pedir(`/api/equipo/personas/invitaciones/${vieja.id}/reenviar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), envio: 1, codigo: marta.codigo() }),
    });
    expect(otra.status).toBe(200);
    for (const codigo of [vieja.codigo, `${crypto.randomUUID()}.${"A".repeat(43)}`])
      for (const ruta of [VER]) {
        expect(await rechazo(await mandar(suelto, ruta, codigo))).toEqual([
          404,
          "enlace_al_equipo_no_sirve",
        ]);
      }
    expect(await rechazo(await mandar(suelto, VER, "no-es-un-codigo"))).toEqual([
      400,
      "datos_invalidos",
    ]);
  });

  it("RF-TAL-52, RF-TAL-01: con la invitación vencida o cancelada, la cuenta de ese correo no nace", async () => {
    for (const cerrar of [vencer, cancelar]) {
      const { id, correo } = await enviarInvitacion(e, marta);
      await cerrar(id);
      const n = new Navegador(e.app);
      await n.entrar(e.google, perfil({ email: correo }));
      expect((await n.pedir("/api/cuenta")).status).toBe(401);
    }
  });
});

describe("RF-TAL-52: aceptarla", () => {
  it("RF-TAL-52: con su app nueva y su código entra al equipo con su rol; repetirlo da lo mismo, y ya se usó para los demás", async () => {
    const i = await enviarInvitacion(e, marta);
    const lucia = await invitada(e, i);
    expect((await lucia.n.pedir("/api/equipo/talento/revisiones")).status).toBe(404);
    expect((await mandar(lucia.n, ACEPTAR, i.codigo)).status).toBe(204);
    expect((await mandar(lucia.n, ACEPTAR, i.codigo)).status).toBe(204);
    expect((await lucia.n.pedir("/api/equipo/talento/revisiones")).status).toBe(200);
    expect((await lucia.n.pedir("/api/equipo/personas")).status).toBe(404);
    const lugares = await e.dueno(
      "select rol_del_equipo, origen from control.equipo_coddvisor where cuenta_id = $1",
      [lucia.cuenta],
    );
    expect(lugares).toEqual([{ rol_del_equipo: "revisor", origen: "panel" }]);
    expect(await ver(lucia.n, i.codigo)).toMatchObject({ situacion: "aceptada", esSuya: true });
    expect(await ver(new Navegador(e.app), i.codigo)).toEqual(soloComoEsta("aceptada"));
    const otra = await entrar(e);
    expect(await rechazo(await mandar(otra.n, ACEPTAR, i.codigo))).toEqual([
      410,
      "invitacion_al_equipo_aceptada",
    ]);
  });

  it("RF-TAL-52: sin haber entrado, 401; sin su app, o sin su código en esta sesión, dice qué falta y no entra", async () => {
    const i = await enviarInvitacion(e, marta);
    expect(await rechazo(await mandar(new Navegador(e.app), ACEPTAR, i.codigo))).toEqual([
      401,
      "sin_sesion",
    ]);
    const suya = perfil({ email: i.correo });
    const n = new Navegador(e.app);
    await n.entrar(e.google, suya);
    expect(await rechazo(await mandar(n, ACEPTAR, i.codigo))).toEqual([403, "falta_su_app"]);
    await n.pedir("/api/cuenta/segundo-paso/app", { method: "POST" });
    expect(await rechazo(await mandar(n, ACEPTAR, i.codigo))).toEqual([403, "falta_su_app"]);
    await conSuApp(e, n);
    // En otra computadora entró con Google, pero no dio su código ahí.
    const otra = new Navegador(e.app);
    await otra.entrar(e.google, suya);
    expect(await rechazo(await mandar(otra, ACEPTAR, i.codigo))).toEqual([
      403,
      "falta_segundo_paso",
    ]);
    expect((await mandar(n, ACEPTAR, i.codigo)).status).toBe(204);
  });

  it("RF-TAL-52, RF-TAL-55: con una sesión que no nació con Google no se acepta", async () => {
    const i = await enviarInvitacion(e, marta);
    const lucia = await invitada(e, i);
    // La base no deja cambiar cómo nació una sesión: aquí se apaga su freno un momento.
    await e.dueno("alter table control.sesion disable trigger sesion_del_sistema");
    await e.dueno("update control.sesion set entro_con = 'codigo' where cuenta_id = $1", [
      lucia.cuenta,
    ]);
    await e.dueno("alter table control.sesion enable always trigger sesion_del_sistema");
    expect(await rechazo(await mandar(lucia.n, ACEPTAR, i.codigo))).toEqual([
      403,
      "equipo_solo_con_google",
    ]);
  });

  it("RF-TAL-52, EX-04: vencida, cancelada o sin efecto no se acepta, y cada una dice lo suyo", async () => {
    const casos = [
      [vencer, "invitacion_al_equipo_vencida"],
      [cancelar, "invitacion_al_equipo_cancelada"],
    ] as const;
    for (const [cerrar, clave] of casos) {
      const i = await enviarInvitacion(e, marta);
      const lucia = await invitada(e, i);
      await cerrar(i.id);
      expect(await rechazo(await mandar(lucia.n, ACEPTAR, i.codigo))).toEqual([410, clave]);
    }
    // El rol dejó de ofrecerse después de invitarla.
    const i = await enviarInvitacion(e, marta, { rol: "solo_cifras" });
    const lucia = await invitada(e, i);
    await e.dueno(
      "update control.rol_del_equipo set es_ofrecible_al_invitar = false where codigo = 'solo_cifras'",
    );
    try {
      expect(await ver(lucia.n, i.codigo)).toMatchObject({ situacion: "sin_efecto", esSuya: true });
      expect(await rechazo(await mandar(lucia.n, ACEPTAR, i.codigo))).toEqual([
        410,
        "invitacion_al_equipo_sin_efecto",
      ]);
    } finally {
      await e.dueno(
        "update control.rol_del_equipo set es_ofrecible_al_invitar = true where codigo = 'solo_cifras'",
      );
    }
  });
});

describe("RF-TAL-52: el freno por dirección", () => {
  it("RF-TAL-52: desde una misma conexión se abren unas cuantas por hora, contando las que no existen; desde otra, sigue", async () => {
    const con = await escenarioDelEquipo(google, { invitacionesPorHora: 3 });
    const pedir = (ruta: string, ip: string) =>
      con.app.request(`${ORIGEN}${ruta}`, {
        method: "POST",
        headers: { origin: ORIGEN, "content-type": "application/json", "cf-connecting-ip": ip },
        body: JSON.stringify({ codigo: `${crypto.randomUUID()}.${"A".repeat(43)}` }),
      });
    const estados: number[] = [];
    for (let n = 0; n < 4; n++) estados.push((await pedir(VER, "203.0.113.7")).status);
    expect(estados).toEqual([404, 404, 404, 429]);
    expect(await rechazo(await pedir(ACEPTAR, "203.0.113.7"))).toEqual([
      429,
      "muchas_invitaciones_abiertas",
    ]);
    expect((await pedir(VER, "203.0.113.8")).status).toBe(404);
  });
});

describe("RF-TAL-52: lo que queda en la dirección", () => {
  it("RF-TAL-52: el código viaja en el cuerpo: por la dirección no se ve ninguna", async () => {
    for (const ruta of [VER, ACEPTAR])
      expect((await marta.n.pedir(`${ruta}?codigo=x`)).status).toBe(404);
  });
});
