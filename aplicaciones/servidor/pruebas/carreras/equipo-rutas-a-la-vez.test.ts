// El equipo se invita desde el panel (RF-TAL-52), dos pedidos a la vez por sus rutas y con el
// trabajador de verdad, en la imagen de Supabase. Treinta vueltas por pareja, con desfase: las
// de cien, por las puertas de la base, están en equipo-a-la-vez.test.ts.
import { correoFalso } from "@coddvisor/correo/pruebas";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { type BaseDeLaApp, mandarLosCorreosDelEquipo } from "@coddvisor/identidad/servidor";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { cartaDeLaInvitacion } from "../../src/correo-de-la-invitacion.ts";
import { iniciarTrabajador } from "../../src/trabajos.ts";
import { Navegador, ORIGEN, perfil } from "../apoyo.ts";
import {
  conSuApp,
  correoNuevo,
  type DelEquipo,
  delEquipo,
  enviarInvitacion,
  invitada,
} from "../equipo-apoyo.ts";
import {
  administraPorInvitacion,
  type EquipoEnSupabase,
  enviar,
  equipoEnSupabase,
  INVITACIONES,
  invitacionA,
  pedidoDeInvitar,
} from "./equipo-en-supabase.ts";

const VUELTAS = 30;
let google: GoogleFalso;
let t: EquipoEnSupabase;
let marta: DelEquipo;
let ana: DelEquipo;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await equipoEnSupabase(google, 10);
  marta = await delEquipo(t.e);
  ana = await delEquipo(t.e, "administrador", "Ana Torres");
}, 300_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const desfase = (i: number) => (i === 0 ? 60 : i === 1 ? -60 : ((i * 7) % 41) - 20);
const aLaVez = <A, B>(ms: number, a: () => Promise<A>, z: () => Promise<B>): Promise<[A, B]> =>
  Promise.all([ms > 0 ? espera(ms).then(a) : a(), ms < 0 ? espera(-ms).then(z) : z()]);
const como = async (r: Response) =>
  r.status < 300
    ? String(r.status)
    : `${r.status} ${((await r.clone().json()) as { clave: string }).clave.split(".").at(-1)}`;
const fallidos = async (q: DelEquipo) =>
  (
    await t.dueno<{ n: number; b: boolean }>(
      "select intentos_fallidos as n, bloqueado_hasta is not null as b from control.segundo_paso where cuenta_id = $1 and estado = 'activo'",
      [q.cuenta],
    )
  )[0];
const contar = async (sql: string, p: unknown[]) =>
  (await t.dueno<{ n: number }>(`select count(*)::int as n ${sql}`, p))[0]?.n;
const mandar = (
  correo: Parameters<typeof mandarLosCorreosDelEquipo>[0]["correo"],
  base: BaseDeLaApp = t.trabajos,
) =>
  mandarLosCorreosDelEquipo({
    base,
    sistema: "talento",
    correo,
    pais: "PE",
    origen: ORIGEN,
    carta: (i) => cartaDeLaInvitacion({ origen: ORIGEN, pais: "PE", ...i }),
  });
const subDe = async (cuentaId: string) =>
  (
    await t.dueno<{ s: string }>(
      "select id_en_proveedor as s from control.proveedor_cuenta where cuenta_id = $1",
      [cuentaId],
    )
  )[0]?.s as string;
const pasaElTiempo = () =>
  t.dueno(
    "update control.envio_de_correo set proximo_intento_en = now() - interval '1 second' where situacion = 'pendiente'",
  );

describe("RF-TAL-52: invitar, por la ruta", () => {
  it("RF-TAL-52: el mismo pedido dos veces a la vez: una invitación, un correo y la misma respuesta", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      const correo = correoNuevo();
      const p = pedidoDeInvitar(marta.codigo(), correo);
      const [a, z] = await aLaVez(
        desfase(n),
        () => enviar(marta, INVITACIONES, p),
        () => enviar(marta, INVITACIONES, p),
      );
      expect([a.status, z.status], `vuelta ${n}: ${await como(a)} / ${await como(z)}`).toEqual([
        201, 201,
      ]);
      const [x, y] = [await a.json(), await z.json()];
      expect(y).toEqual(x);
      expect(await contar("from control.invitacion_al_equipo where correo = $1", [correo])).toBe(1);
      expect(
        await contar("from control.envio_de_correo where invitacion_id = $1", [
          (x as { id: string }).id,
        ]),
      ).toBe(1);
    }
    expect((await fallidos(marta))?.n).toBe(0);
  }, 300_000);

  it("RF-TAL-52: dos invitaciones distintas con el mismo código: sale una, y la otra no cuenta como equivocada", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      const codigo = marta.codigo();
      const [a, z] = await aLaVez(
        desfase(n),
        () => enviar(marta, INVITACIONES, pedidoDeInvitar(codigo, correoNuevo())),
        () => enviar(marta, INVITACIONES, pedidoDeInvitar(codigo, correoNuevo())),
      );
      const que = [await como(a), await como(z)].sort().join(" / ");
      expect(que, `vuelta ${n}`).toBe("201 / 400 codigo_no_vale");
      expect((await fallidos(marta))?.n).toBe(0);
    }
  }, 300_000);

  it("RF-TAL-52: un código malo y uno bueno a la vez: el bueno invita, el malo no", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      const bueno = marta.codigo();
      const malo = String((Number(bueno) + 7) % 1_000_000).padStart(6, "0");
      const correo = correoNuevo();
      const [a, z] = await aLaVez(
        desfase(n),
        () => enviar(marta, INVITACIONES, pedidoDeInvitar(bueno, correoNuevo())),
        () => enviar(marta, INVITACIONES, pedidoDeInvitar(malo, correo)),
      );
      const f = await fallidos(marta);
      expect([a.status, z.status], `vuelta ${n}`).toEqual([201, 400]);
      expect(f?.n).toBeLessThanOrEqual(2);
      expect(await contar("from control.invitacion_al_equipo where correo = $1", [correo])).toBe(0);
    }
  }, 300_000);

  it("RF-TAL-52: varios códigos malos a la vez: se cuentan todos; con cinco se bloquea y se cierra la sesión", async () => {
    for (let n = 0; n < 15; n++) {
      const p = await delEquipo(t.e);
      const bueno = p.codigo();
      const malo = (k: number) => String((Number(bueno) + k + 1) % 1_000_000).padStart(6, "0");
      const cuatro = await Promise.all(
        [0, 1, 2, 3].map((k) => enviar(p, INVITACIONES, pedidoDeInvitar(malo(k), correoNuevo()))),
      );
      expect(cuatro.map((r) => r.status)).toEqual([400, 400, 400, 400]);
      expect(await fallidos(p)).toEqual({ n: 4, b: false });
      expect((await enviar(p, INVITACIONES, pedidoDeInvitar(malo(9), correoNuevo()))).status).toBe(
        429,
      );
      expect((await fallidos(p))?.b).toBe(true);
      expect(
        (await enviar(p, INVITACIONES, pedidoDeInvitar(bueno, correoNuevo()))).status,
      ).not.toBe(201);
    }
  }, 300_000);

  it("RF-TAL-52: invitar mientras le quitan el acceso a quien invita: la invitación nunca da acceso", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      const xime = await administraPorInvitacion(t, marta);
      const correo = correoNuevo();
      const [a, z] = await aLaVez(
        desfase(n) / 2,
        () => enviar(xime, INVITACIONES, pedidoDeInvitar(xime.codigo(), correo)),
        () =>
          enviar(marta, `/api/equipo/personas/${xime.lugar}/quitar`, { opId: crypto.randomUUID() }),
      );
      expect(z.status, `vuelta ${n}: ${await como(z)}`).toBe(204);
      if (a.status === 201) {
        const f = (await a.json()) as { id: string; enlace: string };
        const ver = await new Navegador(t.e.app).pedir("/api/equipo/invitacion/ver", {
          method: "POST",
          body: JSON.stringify({ codigo: new URL(f.enlace).hash.slice(1) }),
        });
        const v = (await ver.json()) as { situacion: string };
        expect(["sin_efecto", "cancelada"]).toContain(v.situacion);
      } else expect(a.status).toBe(404);
    }
  }, 600_000);
});

describe("RF-TAL-52: el trabajador", () => {
  /** Un servicio de correo que tarda y cuenta cada llamada. */
  const lento = (ms = 5) => {
    const correo = correoFalso();
    const llamadas: string[] = [];
    return {
      correo: {
        encendido: true,
        enviar: async (c: Parameters<typeof correo.enviar>[0]) => {
          llamadas.push(c.llave);
          await espera(ms);
          return correo.enviar(c);
        },
      },
      llamadas,
      enviados: correo.enviados,
    };
  };

  it("RF-TAL-52: cuatro copias mandan la misma bandeja: cada correo se pide una vez y todos salen", async () => {
    await t.vaciarLaBandeja();
    const suyos = [];
    for (let n = 0; n < 60; n++) suyos.push((await enviarInvitacion(t.e, marta)).correo);
    const l = lento();
    await Promise.all([1, 2, 3, 4].map(() => mandar(l.correo)));
    expect(l.llamadas).toHaveLength(new Set(l.llamadas).size);
    expect(l.enviados.map((c) => c.para).sort()).toEqual(suyos.sort());
  }, 300_000);

  it("RF-TAL-52: por la cola, con dos trabajadores y dos encolados a la vez: cada correo una vez", async () => {
    await t.vaciarLaBandeja();
    const suyos = [];
    for (let n = 0; n < 30; n++) suyos.push((await enviarInvitacion(t.e, marta)).correo);
    const l = lento();
    const correos = {
      correo: l.correo,
      pais: "PE",
      origen: ORIGEN,
      carta: (i: Parameters<typeof cartaDeLaInvitacion>[0]) =>
        cartaDeLaInvitacion({ ...i, origen: ORIGEN, pais: "PE" }),
    } as never;
    const ts = await Promise.all(
      [1, 2].map(() =>
        iniciarTrabajador({ url: t.urlTrabajos, correos, esperaEntreReintentos: 0 }),
      ),
    );
    try {
      await Promise.all(
        ts.map((x) => x.cola.encolar("enviar_correos", {}, { unoPorClave: "enviar_correos" })),
      );
      expect(
        await contar("from pgmq.q_trabajos where message->>'nombre' = 'enviar_correos'", []).catch(
          () => "?",
        ),
      ).not.toBe(2);
      await Promise.all(ts.map((x) => x.correr()));
      expect(l.enviados.map((c) => c.para).sort()).toEqual(suyos.sort());
      expect(l.llamadas).toHaveLength(30);
    } finally {
      await Promise.all(ts.map((x) => x.cerrar()));
    }
  }, 300_000);

  it("RF-TAL-52: mandar mientras se envía otra vez: el envío nuevo siempre sale, una vez", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      await t.vaciarLaBandeja();
      const i = await enviarInvitacion(t.e, marta);
      const l = lento(3);
      const codigo = marta.codigo();
      const [, r] = await aLaVez(
        desfase(n) / 2,
        () => mandar(l.correo),
        () =>
          enviar(marta, `${INVITACIONES}/${i.id}/reenviar`, {
            opId: crypto.randomUUID(),
            codigo,
            envio: 1,
          }),
      );
      expect(r.status, `vuelta ${n}: ${await como(r)}`).toBe(200);
      const nuevo = new URL(((await r.json()) as { enlace: string }).enlace).hash.slice(1);
      await mandar(l.correo);
      const conElNuevo = l.enviados.filter((c) => c.texto.includes(nuevo));
      expect(conElNuevo, `vuelta ${n}`).toHaveLength(1);
      expect(l.enviados.at(-1)?.texto).toContain(nuevo);
    }
  }, 600_000);

  it("RF-TAL-52: mandar mientras se cancela: queda cancelada, sin nada pendiente", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      await t.vaciarLaBandeja();
      const i = await enviarInvitacion(t.e, marta);
      const l = lento(3);
      const [, r] = await aLaVez(
        desfase(n) / 2,
        () => mandar(l.correo),
        () =>
          enviar(ana, `${INVITACIONES}/${i.id}/cancelar`, { opId: crypto.randomUUID(), envio: 1 }),
      );
      expect(r.status, `vuelta ${n}: ${await como(r)}`).toBe(204);
      await pasaElTiempo();
      await mandar(correoFalso());
      const f = await invitacionA(t, i.id);
      expect(f?.situacion).toBe("cancelada");
      expect(["1:enviado", "1:sin_efecto"]).toContain(f?.correos);
    }
  }, 600_000);

  it("RF-TAL-52: se cae después de mandar y antes de anotar: al volver sale con la misma llave, una sola vez", async () => {
    await t.vaciarLaBandeja();
    const i = await enviarInvitacion(t.e, marta);
    const l = lento(0);
    let transacciones = 0;
    const seCae: BaseDeLaApp = {
      enTransaccion: (fn) => {
        transacciones += 1;
        if (transacciones === 2) return Promise.reject(new Error("se cortó"));
        return t.trabajos.enTransaccion(fn);
      },
    };
    await expect(mandar(l.correo, seCae)).rejects.toThrow("se cortó");
    expect((await invitacionA(t, i.id))?.correos).toBe("1:pendiente");
    expect(await mandar(l.correo)).toEqual({ enviados: 0, esperan: 0, fallidos: 0 });
    await pasaElTiempo();
    await t.dueno(
      "update control.envio_de_correo set proximo_intento_en = now() + interval '1 day' where situacion = 'pendiente' and invitacion_id <> $1",
      [i.id],
    );
    expect(await mandar(l.correo)).toEqual({ enviados: 1, esperan: 0, fallidos: 0 });
    expect(l.llamadas).toHaveLength(2);
    expect(new Set(l.llamadas).size).toBe(1);
    expect(l.enviados).toHaveLength(1);
    expect((await invitacionA(t, i.id))?.correos).toBe("1:enviado");
  });

  it("RF-TAL-52: mandar mientras se acepta: entra, y no queda nada pendiente", async () => {
    for (let n = 0; n < Math.min(VUELTAS, 50); n++) {
      await t.vaciarLaBandeja();
      const i = await enviarInvitacion(t.e, marta);
      const p = await invitada(t.e, i);
      const l = lento(2);
      const [, r] = await aLaVez(
        desfase(n) / 2,
        () => mandar(l.correo),
        () => enviar(p, "/api/equipo/invitacion/aceptar", { codigo: i.codigo }),
      );
      expect(r.status, `vuelta ${n}: ${await como(r)}`).toBe(204);
      const f = await invitacionA(t, i.id);
      expect(f?.situacion).toBe("aceptada");
      expect(f?.correos).not.toContain("pendiente");
    }
  }, 600_000);
});

describe("RF-TAL-52, RF-NEG-15: el código se revisa con una app y la puerta gasta el de otra", () => {
  it("RF-TAL-52: si otra sesión cambia la app entre las dos cosas, no se invita, ni con la espera más corta que se puede poner", async () => {
    await t.dueno(
      "update identidad.regla set valor = 1 where clave = 'identidad.horas_de_espera_de_la_app'",
    );
    try {
      const p = await delEquipo(t.e);
      const codigo = p.codigo();
      const cuerpo = pedidoDeInvitar(codigo, correoNuevo());
      // La ruta ya leyó la app vieja y espera el candado de su operación.
      const c = await t.b.dueno.reserve();
      await c`begin`;
      await c`select pg_advisory_xact_lock(hashtextextended(${`identidad.equipo.operacion|${p.cuenta}|${cuerpo.opId}`}, 0))`;
      const invitando = enviar(p, INVITACIONES, cuerpo);
      for (let k = 0; ; k++) {
        const [f] = await t.dueno<{ n: number }>(
          "select count(*)::int as n from pg_locks where not granted and locktype = 'advisory'",
        );
        if (f?.n) break;
        if (k > 200) throw new Error("la ruta no esperó");
        await espera(5);
      }
      // En otra sesión: se quita la app, prepara otra y da su primer código.
      const otra = new Navegador(t.e.app);
      await otra.entrar(google, perfil({ email: p.correo, sub: await subDe(p.cuenta) }));
      await t.dueno(
        "select identidad.quitar_la_app(s.id, 'administrador') from control.segundo_paso s where s.cuenta_id = $1 and s.estado = 'activo'",
        [p.cuenta],
      );
      await conSuApp(t.e, otra);
      await c`commit`;
      c.release();
      const r = await invitando;
      expect(r.status).toBe(403);
      expect(
        await contar("from control.invitacion_al_equipo where correo = $1", [cuerpo.correo]),
      ).toBe(0);
    } finally {
      await t.dueno(
        "update identidad.regla set valor = 48 where clave = 'identidad.horas_de_espera_de_la_app'",
      );
    }
  }, 60_000);
});

describe("RF-TAL-52: aceptar, y las demás rutas, dos veces a la vez", () => {
  it("RF-TAL-52: aceptar dos veces a la vez: las dos dicen que sí y hay un solo lugar", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      const i = await enviarInvitacion(t.e, marta);
      const p = await invitada(t.e, i);
      const [a, z] = await aLaVez(
        desfase(n) / 2,
        () => enviar(p, "/api/equipo/invitacion/aceptar", { codigo: i.codigo }),
        () => enviar(p, "/api/equipo/invitacion/aceptar", { codigo: i.codigo }),
      );
      expect([a.status, z.status], `vuelta ${n}: ${await como(a)} / ${await como(z)}`).toEqual([
        204, 204,
      ]);
      expect(await contar("from control.equipo_coddvisor where cuenta_id = $1", [p.cuenta])).toBe(
        1,
      );
      expect(
        await contar(
          "from control.cambio_del_equipo where cuenta_id = $1 and tipo = 'invitacion_aceptada'",
          [p.cuenta],
        ),
      ).toBe(1);
    }
  }, 600_000);

  it("RF-TAL-52: enviar otra vez dos veces: el mismo pedido da lo mismo; dos pedidos distintos, uno lee que cambió", async () => {
    for (let n = 0; n < VUELTAS; n++) {
      const i = await enviarInvitacion(t.e, marta);
      const ruta = `${INVITACIONES}/${i.id}/reenviar`;
      const p = { opId: crypto.randomUUID(), codigo: marta.codigo(), envio: 1 };
      const [a, z] = await aLaVez(
        desfase(n) / 2,
        () => enviar(marta, ruta, p),
        () => enviar(marta, ruta, p),
      );
      expect([a.status, z.status], `vuelta ${n}: ${await como(a)} / ${await como(z)}`).toEqual([
        200, 200,
      ]);
      expect(await z.json()).toEqual(await a.json());
      const codigo = marta.codigo();
      const [x, y] = await aLaVez(
        desfase(n) / 2,
        () => enviar(marta, ruta, { opId: crypto.randomUUID(), codigo, envio: 2 }),
        () => enviar(marta, ruta, { opId: crypto.randomUUID(), codigo, envio: 2 }),
      );
      expect([await como(x), await como(y)].sort(), `vuelta ${n}`).toEqual([
        "200",
        "409 equipo_cambio",
      ]);
      expect(await invitacionA(t, i.id)).toEqual({
        situacion: "pendiente",
        envio: 3,
        correos: "1:sin_efecto,2:sin_efecto,3:pendiente",
      });
    }
  }, 600_000);

  it("RF-TAL-52: nombre, rol, quitar, devolver y cancelar con el mismo op_id dos veces a la vez: la misma respuesta y un solo cambio", async () => {
    for (let n = 0; n < Math.min(VUELTAS, 30); n++) {
      const x = await administraPorInvitacion(t, marta);
      const i = await enviarInvitacion(t.e, marta);
      const lugar = `/api/equipo/personas/${x.lugar}`;
      const dos = async (ruta: string, cuerpo: object) => {
        const p = { opId: crypto.randomUUID(), ...cuerpo };
        const [a, z] = await aLaVez(
          desfase(n) / 4,
          () => enviar(marta, ruta, p),
          () => enviar(marta, ruta, p),
        );
        expect(z.status, `${ruta}: ${await como(a)} / ${await como(z)}`).toBe(a.status);
        expect(a.status).toBeLessThan(300);
        const [t1, t2] = [await a.text(), await z.text()];
        expect(t2).toBe(t1);
        return t1 ? (JSON.parse(t1) as { lugarId: string }) : null;
      };
      const [nom] = await t.dueno<{ id: string }>(
        "select id from control.nombre_del_equipo where cuenta_id = $1 and vigente_hasta is null",
        [x.cuenta],
      );
      await dos(`${lugar}/nombre`, { nombreId: nom?.id ?? null, nombre: "Ximena Ruiz" });
      const nuevo = await dos(`${lugar}/rol`, { rol: "revisor", codigo: marta.codigo() });
      const suyo = `/api/equipo/personas/${nuevo?.lugarId}`;
      await dos(`${suyo}/quitar`, {});
      await dos(`${suyo}/devolver`, { codigo: marta.codigo() });
      await dos(`${INVITACIONES}/${i.id}/cancelar`, { envio: 1 });
      expect(await contar("from control.equipo_coddvisor where cuenta_id = $1", [x.cuenta])).toBe(
        3,
      );
      expect(await contar("from control.cambio_del_equipo where cuenta_id = $1", [x.cuenta])).toBe(
        5,
      );
    }
  }, 600_000);
});
