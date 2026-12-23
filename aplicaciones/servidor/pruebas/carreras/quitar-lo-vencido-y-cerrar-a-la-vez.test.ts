// RF-TAL-23 (decisiones 5 y 9 de R8): el aviso ya terminó (venció, o pasó su
// plazo para corregir) y la persona lo quita de su lista en el mismo instante en
// que el negocio lo cierra. Los dos terminan, sin bloqueo mutuo. Retirar escribe
// dos veces la misma postulación (cómo terminó, y después la vacía): a la
// segunda, PostgreSQL vuelve a revisar sus claves foráneas y pide la cara
// pública (for key share), que no puede estar trabada con «for update» por el
// cierre que espera esa postulación. El orden se fuerza con una pausa dentro de
// retirar. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, cerrarAviso, negocio, retirarPostulacion } from "../postulaciones-apoyo.ts";
import { comoQuedaron, conPostulantes } from "./cierre-a-la-vez-apoyo.ts";
import { pausarAlVaciarLaPostulacion } from "./pausa.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google, undefined, false, { esperaPorUnCandado: "60s" });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const deadlocks = async () =>
  (
    await t.dueno<{ n: number }>(
      "select deadlocks::int as n from pg_stat_database where datname = current_database()",
    )
  )[0]?.n ?? 0;

/** El tiempo pasa para el aviso: su cara pública queda como la dejaría el reloj. */
const elTiempoPasa = (aviso: string, cambio: string) =>
  t.b.dueno.begin(async (tx) => {
    await tx.unsafe("alter table empleo.aviso_publicado disable trigger user");
    await tx.unsafe(`update empleo.aviso_publicado set ${cambio} where id = $1`, [aviso]);
    await tx.unsafe("alter table empleo.aviso_publicado enable trigger user");
  });

describe("RF-TAL-23: quitar de la lista lo que ya terminó y cerrar a la vez", () => {
  it.each([
    {
      caso: "venció",
      cambio: "publicado_en = now() - interval '31 days', vence_en = now() - interval '1 day'",
      corregir: false,
      lee: "aviso_vencido",
      desde: "publicado",
    },
    {
      caso: "pasó su plazo para corregir",
      cambio:
        "publicado_en = now() - interval '11 days', corregir_hasta = now() - interval '1 minute'",
      corregir: true,
      lee: "aviso_cerrado",
      desde: "cerrado",
    },
  ])("RF-TAL-23: el aviso $caso: los dos terminan, sin bloqueo mutuo", async (c) => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const [una] = await conPostulantes(t, aviso, 1);
    if (!una) throw new Error("Nadie postuló");
    if (c.corregir) expect((await cerrarAviso(g, aviso, { motivo: "corregir" })).status).toBe(200);
    await elTiempoPasa(aviso, c.cambio);

    const antes = await deadlocks();
    // 1. La persona retira: se detiene en su primera escritura, con su postulación trabada.
    const pausa = await pausarAlVaciarLaPostulacion(t.b.dueno, una.id);
    const retiro = retirarPostulacion(una.p, una.id, c.lee);
    await pausa.llego();
    // 2. El negocio cierra: traba la cara pública y espera la postulación.
    const cierra = cerrarAviso(g, aviso, { desde: c.desde });
    await t.esperarEsperas(1);
    // 3. Retirar sigue: su segunda escritura pide la cara pública.
    await pausa.soltar();
    const [r, k] = await Promise.all([retiro, cierra]);
    await new Promise((s) => setTimeout(s, 1200)); // las estadísticas se publican al terminar

    expect({
      retirar: `${r.status} ${(await r.text()).slice(0, 200)}`,
      cerrar: k.status,
      deadlocks: (await deadlocks()) - antes,
      situacion: (await comoQuedaron(t, aviso))[0]?.situacion,
    }).toEqual({
      retirar: `200 ${JSON.stringify({ id: una.id, situacion: c.lee })}`,
      cerrar: 200,
      deadlocks: 0,
      situacion: c.lee,
    });
  });
});
