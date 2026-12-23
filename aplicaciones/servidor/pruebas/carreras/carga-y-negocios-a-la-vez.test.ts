// RF-TAL-02 y RF-TAL-04 (R29 de Talento): la carga del padrón contra lo que un
// negocio hace a la vez. De la revisión adversaria del 22-dic-2026. Sobre la
// imagen de Supabase (PostgreSQL 17), con la carga y la app de verdad.
import { Readable } from "node:stream";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  type BaseDelPadron,
  baseDelPadronEnPostgres,
  cargarPadron,
} from "../../src/cargar-padron.ts";
import { CONOCIDO, haceDias, rucInventado, zipDe } from "../padron-apoyo.ts";
import {
  avisoVisible,
  type Negocio,
  negocio,
  personaConPerfil,
  postular,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let carga: BaseDelPadron & { cerrar(): Promise<void> };
let dia = 8;
/** Otros RUC, para que sumar o quitar uno no cambie el padrón más de un 5 %. */
const RELLENO = Array.from(
  { length: 200 },
  (_, i) => [rucInventado("20", 61_000_000 + i)] as const,
);
/** El candado con que la prueba detiene la carga a la mitad. */
const PAUSA = 7_290_029;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.dueno(
    "create role prueba_padron login password 'prueba' nosuperuser nobypassrls noinherit",
  );
  await t.dueno("grant coddvisor_padron to prueba_padron");
  await t.dueno(
    `create function public.prueba_pausa() returns trigger language plpgsql security definer as
       $$ begin perform pg_advisory_xact_lock(${PAUSA}); return new; end $$`,
  );
  carga = baseDelPadronEnPostgres(`postgres://prueba_padron:prueba@${t.b.base}`);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await carga?.cerrar();
  await t?.cerrar();
  await google?.cerrar();
});

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Un negocio de empresa con su RUC consultado y sin avisos enviados. */
async function consultado(): Promise<Negocio> {
  const g = await negocio(t);
  await t.dueno(
    `insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente)
       values (nucleo.uuid_nuevo(), $1, 'activo_y_habido', false, 'prueba')`,
    [g.negocioId],
  );
  return g;
}

/** La carga de verdad, con algo que corre antes o después de una de sus sentencias. */
function cargar(
  negocios: readonly Negocio[],
  sentencia: string,
  { antes, despues }: { antes?: () => Promise<unknown>; despues?: () => Promise<unknown> },
) {
  dia -= 1;
  return cargarPadron({
    zip: Readable.from([
      zipDe([[CONOCIDO], ...RELLENO, ...negocios.map((g) => [g.ruc ?? ""] as const)]),
    ]),
    fechaDelPadron: haceDias(dia),
    conocidos: [CONOCIDO],
    base: {
      enTransaccion: (fn) =>
        carga.enTransaccion((preguntar) =>
          fn(async (sql, params) => {
            const esa = sql.includes(sentencia);
            if (esa) await antes?.();
            const r = await preguntar(sql, params);
            if (esa) await despues?.();
            return r;
          }),
        ),
    },
  });
}

const corregir = (g: Negocio, ruc: string, opId: string = crypto.randomUUID()) =>
  g.n.pedir("/api/negocio/identificador", {
    method: "POST",
    body: JSON.stringify({ opId, visto: g.ruc, identificadorTributario: ruc }),
  });

describe("RF-TAL-04: la carga del padrón y un negocio que corrige su RUC", () => {
  it.each([1, 2, 3])(
    "RF-TAL-04: corregir al RUC de otro negocio no tumba la carga del padrón de todos (vuelta %i)",
    async () => {
      // La carga recorre los negocios en orden de id. El del RUC ajeno va
      // primero, el que corrige al final, y uno en el medio pone la pausa que
      // en la base real ponen los miles de negocios que hay entre los dos.
      const tres = [await consultado(), await consultado(), await consultado()].sort((x, y) =>
        x.negocioId < y.negocioId ? -1 : 1,
      );
      const [ajeno, medio, corrige] = tres as [Negocio, Negocio, Negocio];
      const pausa = await t.b.dueno.reserve();
      let resultado = "";
      let respuesta: Response;
      await pausa`begin`;
      try {
        await pausa`select pg_advisory_xact_lock(${PAUSA})`;
        await t.dueno(
          `create trigger prueba_pausa before update on nucleo.empresa for each row
             when (new.tenant_id = '${medio.negocioId}') execute function public.prueba_pausa()`,
        );

        const cargada = cargar(tres, "padron_anotar_razones_sociales", {}).then(
          (r) => r.resultado,
          (e: { code?: string }) => `la carga falló: ${e.code}`,
        );
        await t.esperarEsperas(1);
        const correccion = corregir(corrige, ajeno.ruc ?? "");
        await t.esperarEsperas(2);
        // Más que deadlock_timeout (1 s): la corrección ya revisó y no vio ciclo.
        await dormir(1_300);
        await pausa`commit`;
        [resultado, respuesta] = await Promise.all([cargada, correccion]);
      } finally {
        await pausa`rollback`;
        pausa.release();
        await t.dueno("drop trigger if exists prueba_pausa on nucleo.empresa");
      }
      expect({ resultado, corrigio: respuesta.status === 200 }).toEqual({
        resultado: "cargado",
        corrigio: false,
      });
    },
  );
});

describe("RF-TAL-04: lo que la carga deja trabado mientras termina", () => {
  it("RF-TAL-04: sumar un local no espera a que la carga termine, aunque le cambie la razón social", async () => {
    const g = await consultado();
    let estado = 0;
    await cargar([g], "padron_publicar_razones_sociales", {
      despues: async () => {
        estado = (
          await g.n.pedir("/api/negocio/locales", { method: "POST", body: JSON.stringify(LOCAL()) })
        ).status;
      },
    });
    expect(estado).toBeLessThan(300);
  });

  it("RF-TAL-08: postular no espera a que la carga recorra los demás negocios", async () => {
    // Desde R8 postular traba la cara pública para compartir. La carga recorre
    // los negocios en orden de id: la pausa en el segundo es la que en la base
    // real ponen los miles que vienen después del primero.
    const dos: { g: Negocio; aviso: string }[] = [];
    for (let i = 0; i < 2; i++) {
      const g = await negocio(t);
      dos.push({ g, aviso: await avisoVisible(t, g) });
    }
    dos.sort((x, y) => (x.g.negocioId < y.g.negocioId ? -1 : 1));
    const [primero, segundo] = dos as [(typeof dos)[0], (typeof dos)[0]];
    const persona = await personaConPerfil(t);
    await t.dueno(
      `create function public.prueba_pausa_en(uuid) returns boolean language plpgsql security definer as
         $$ begin if $1 = '${segundo.g.negocioId}' then perform pg_advisory_xact_lock(${PAUSA}); end if; return true; end $$`,
    );
    const pausa = await t.b.dueno.reserve();
    let estado = 0;
    let resultado = "";
    await pausa`begin`;
    try {
      await pausa`select pg_advisory_xact_lock(${PAUSA})`;
      const cargada = cargar([primero.g, segundo.g], "padron_publicar_razones_sociales", {
        antes: () =>
          t.dueno(
            "create policy prueba_pausa on empleo.aviso as restrictive for select using (public.prueba_pausa_en(tenant_id))",
          ),
      }).then(
        (r) => r.resultado,
        (e: { code?: string }) => `la carga falló: ${e.code}`,
      );
      await t.esperarEsperas(1);
      estado = (await postular(t, persona, primero.aviso)).status;
      await pausa`commit`;
      resultado = await cargada;
    } finally {
      await pausa`rollback`;
      pausa.release();
      await t.dueno("drop policy if exists prueba_pausa on empleo.aviso");
    }
    expect({ resultado, estado }).toEqual({ resultado: "cargado", estado: 201 });
    const puestas = await t.dueno<{ razon_social: string }>(
      "select razon_social from empleo.aviso_publicado where id = any($1::uuid[])",
      [[primero.aviso, segundo.aviso]],
    );
    expect(puestas.map((f) => f.razon_social)).toEqual([
      "EMPRESA INVENTADA SAC",
      "EMPRESA INVENTADA SAC",
    ]);
  });

  it("RF-TAL-02: con la razón social ya guardada, la carga no frena a quien corrige su RUC", async () => {
    const g = await consultado();
    await cargar([g], "padron_publicar_razones_sociales", {});
    let estado = 0;
    await cargar([g], "padron_publicar_razones_sociales", {
      despues: async () => {
        estado = (await corregir(g, rucDePrueba())).status;
      },
    });
    expect(estado).toBe(200);
  });
});

const LOCAL = () => ({
  opId: crypto.randomUUID(),
  nombre: "Otro local",
  direccion: "Calle Inventada 123",
  distrito: "Miraflores",
  zonaHoraria: "America/Lima",
});
