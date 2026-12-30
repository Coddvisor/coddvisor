// RF-TAL-32 (R60, T6): se corrige un local mientras otra persona lo corrige, propone una
// cita en él, publica un aviso, guarda uno o borra su dirección. Corregir toma la fila
// del local y después el candado del negocio, como el olvido: nadie se espera en círculo
// y solo una de las dos cosas queda hecha. Corre sobre la imagen de Supabase.
import type { FichaDelNegocio, LocalesDelNegocio } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  aceptar,
  type Caso,
  direccionVerificada,
  miEntrevista,
  postulacionCon,
  proponer,
  propuesta,
} from "../entrevistas-apoyo.ts";
import {
  avisoEnviado,
  avisoVisible,
  type Negocio,
  negocio,
  olvidarLocales,
  problema,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const FICHA = "/api/talento/negocio/ficha";
const leerLocal = async (g: Negocio) => {
  const r = await g.n.pedir("/api/talento/negocio/locales");
  const [l] = ((await r.json()) as LocalesDelNegocio).locales;
  if (!l) throw new Error("el negocio no tiene un local");
  return l;
};
/** Prepara «Guardar cambios» con el local corregido, leído ahora. Se manda al llamarla. */
async function corregir(g: Negocio, cambios: object) {
  const f = (await (await g.n.pedir(FICHA)).json()) as FichaDelNegocio;
  const { id, version, nombre, direccion } = await leerLocal(g);
  const cuerpo = JSON.stringify({
    opId: crypto.randomUUID(),
    version: f.version,
    nombre: f.nombre,
    giro: null,
    desdeAnio: null,
    tamano: null,
    frase: null,
    local: { opId: crypto.randomUUID(), id, version, nombre, direccion, ...cambios },
  });
  return () => g.n.pedir(FICHA, { method: "PUT", body: cuerpo });
}
const MUDADO = { direccion: "Av. Nueva 12", distrito: { escrito: "Distrito Nuevo" } };

/** Pone a los dos pedidos en fila, en ese orden, detrás del candado del negocio, y lo suelta. */
async function enFila(
  g: Negocio,
  primero: () => Promise<Response>,
  segundo: () => Promise<Response>,
) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${g.negocioId}`}, 0))`;
  const uno = primero();
  await t.esperarEsperas(1);
  const dos = segundo();
  await t.esperarEsperas(2);
  await candado`commit`;
  candado.release();
  return Promise.all([uno, dos]);
}
const distritoDe = async (aviso: string) =>
  (
    await t.dueno<{ d: string }>("select distrito as d from empleo.aviso_publicado where id = $1", [
      aviso,
    ])
  )[0]?.d;

describe("RF-TAL-32: corregir un local y otra cosa a la vez", () => {
  it("RF-TAL-32: dos lo corrigen: la segunda lee que cambió", async () => {
    const g = await negocio(t);
    const uno = await corregir(g, { nombre: "Uno" });
    const dos = await corregir(g, { nombre: "Dos" });
    const [a, b] = await enFila(g, uno, dos);
    expect([a.status, b.status]).toEqual([200, 409]);
    expect((await problema(b)).clave).toBe("talento.errores.local.cambio");
    expect((await leerLocal(g)).nombre).toBe("Uno");
  });

  it("RF-TAL-32: dos suman uno con el mismo nombre: queda uno", async () => {
    const g = await negocio(t);
    const sumar = () =>
      g.n.pedir("/api/negocio/locales", {
        method: "POST",
        body: JSON.stringify({
          opId: crypto.randomUUID(),
          nombre: "Taller",
          direccion: "Jr. Dos 2",
          distrito: "Distrito",
          zonaHoraria: "America/Lima",
        }),
      });
    const estados = (await Promise.all([sumar(), sumar(), sumar()])).map((r) => r.status).sort();
    expect(estados).toEqual([201, 409, 409]);
  });

  it("RF-TAL-32, RF-TAL-14: si se cita primero, la dirección no cambia; si se corrige primero, no se cita ahí", async () => {
    const caso = async (): Promise<Caso> => {
      const c = await postulacionCon(t);
      await direccionVerificada(t, c.g);
      return c;
    };
    const citar = (c: Caso) => () =>
      proponer(c.g, c.id, undefined, undefined, undefined, "en_local");

    const antes = await caso();
    const [cita, tarde] = await enFila(antes.g, citar(antes), await corregir(antes.g, MUDADO));
    expect([cita.status, tarde.status]).toEqual([201, 409]);
    expect((await problema(tarde)).clave).toBe("talento.errores.local.con_entrevista");

    const despues = await caso();
    const [corregido, sinCita] = await enFila(
      despues.g,
      await corregir(despues.g, MUDADO),
      citar(despues),
    );
    expect(corregido.status, await corregido.clone().text()).toBe(200);
    // La dirección nueva no está revisada: la primera entrevista ahí es por llamada.
    expect(sinCita.status).toBe(422);
  });

  it("RF-TAL-32: mientras la persona acepta su cita en el local, la dirección no cambia debajo de ella", async () => {
    const c = await postulacionCon(t);
    await direccionVerificada(t, c.g);
    const cita = await propuesta(c.g, c.id, "en_local");
    const vista = await miEntrevista(c.p, c.id);
    const { direccion } = await leerLocal(c.g);
    const [aceptada, corregido] = await enFila(
      c.g,
      () => aceptar(c.p, cita, vista?.version ?? 0),
      await corregir(c.g, MUDADO),
    );
    expect([aceptada.status, corregido.status]).toEqual([200, 409]);
    expect((await miEntrevista(c.p, c.id))?.direccion).toBe(direccion);
  });

  it("RF-TAL-32: publicar a la vez deja el distrito nuevo, vaya quien vaya primero", async () => {
    for (const publicaPrimero of [true, false]) {
      const g = await negocio(t);
      await avisoVisible(t, g);
      let id = "";
      const publicar = async () => {
        const r = await avisoEnviado(g);
        id = r.id;
        return new Response(null, { status: 200 });
      };
      const mudar = await corregir(g, MUDADO);
      const [a, b] = publicaPrimero
        ? await enFila(g, publicar, mudar)
        : await enFila(g, mudar, publicar);
      expect([a.status, b.status]).toEqual([200, 200]);
      expect(await distritoDe(id)).toBe("Distrito Nuevo");
    }
  });

  it("RF-TAL-32, RF-TAL-16: con el olvido no se esperan en círculo, y nada escrito queda en un local olvidado", async () => {
    for (const olvidaPrimero of [true, false]) {
      const g = await negocio(t);
      const r = await g.n.pedir("/api/talento/olvidarme", {
        method: "POST",
        body: JSON.stringify({ opId: crypto.randomUUID() }),
      });
      expect(r.status).toBe(200);
      const mudar = await corregir(g, MUDADO);
      const olvidar = () => olvidarLocales(g);
      const [a, b] = olvidaPrimero
        ? await enFila(g, olvidar, mudar)
        : await enFila(g, mudar, olvidar);
      expect([a.status, b.status]).toEqual(olvidaPrimero ? [200, 404] : [200, 200]);
      const filas = await t.dueno<{ direccion: string | null; huellas: number }>(
        `select l.direccion, (select count(o.huella)::int from empleo.operacion o
                               where o.tenant_id = l.tenant_id and o.tipo = 'guardar_local') as huellas
           from nucleo.establecimiento l where l.tenant_id = $1`,
        [g.negocioId],
      );
      expect(filas).toEqual([{ direccion: null, huellas: 0 }]);
    }
  });
});
