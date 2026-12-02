// «Sale de» y el aviso de la respuesta vieja, de punta a punta: una pregunta de
// ejemplo cargada como en su migración (con el rol de la comunidad), su hilo
// pedido como lo pide el Worker, y sus guías vueltas a verificar después.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { montarLaComunidad, ORIGENES_DE_PRUEBA, type MontajeDeLaComunidad } from "./montaje.ts";

let m: MontajeDeLaComunidad;
const SITIO = ORIGENES_DE_PRUEBA.sitio;

/** Carga o rehace una pregunta de ejemplo, como la migración: con el rol de la comunidad. */
async function cargar(codigo: string, guias: string, fechas: string): Promise<string> {
  return await m.comunidad.comoQuienMigra(async (t) => {
    await t.consultar("grant coddvisor_comunidad to current_user with set true, inherit false", []);
    await t.consultar("set local role coddvisor_comunidad", []);
    const [f] = await t.consultar(`
      select comunidad.cargar_del_equipo('PE', $1, 'planilla', 'bodega',
        'Tengo una bodega con dos ayudantes que ganan el mínimo. ¿Les toca gratificación en diciembre?',
        'Depende de si su negocio está inscrito en el REMYPE, no de cuántas personas tiene. Revísela con su contador.',
        $2::text[], $3::date[])::text as id`, [codigo, guias, fechas]);
    return String(f?.["id"]);
  });
}
const verificar = async (guia: string, dia: string): Promise<void> => {
  await m.comunidad.comoQuienMigra(async (t) => {
    await t.consultar(`insert into comunidad.guia_verificada (pais_codigo, guia_codigo, fecha_verificada) values ('PE', $1, $2)`, [guia, dia]);
  });
};
const pagina = async (id: string): Promise<string> => await (await m.pedir(`/hilo/${id}`)).text();
// «Sale de» va después del libro, en su propia línea de texto.
const saleDe = (html: string): string => /<p class="origen"><svg\b.*?<\/svg><span>(Sale de: .*?)<\/span><\/p>/s.exec(html)?.[1] ?? "";
const aviso = (html: string): string | null => /<p class="aviso aviso-vieja">(.*?)<\/p>/s.exec(html)?.[1] ?? null;

before(async () => { m = await montarLaComunidad(); });
after(async () => { await m.cerrar(); });

describe("«Sale de» en el hilo de una pregunta de ejemplo", () => {
  it("lista sus guías en orden, con su enlace al sitio y, si se verifica, su fecha, y una «y» antes de la última; sin aviso", async () => {
    const id = await cargar("prueba-sale-de-1", "{gratificacion,cierre-de-caja}", "{2026-11-19,NULL}");
    const html = await pagina(id);
    const sale = saleDe(html);
    assert.match(sale, new RegExp(`^Sale de: <a class="enlace-en-el-texto" href="${SITIO}/herramientas/gratificacion/">[^<]+</a>, verificada contra la norma el 19 de noviembre de 2026; y <a class="enlace-en-el-texto" href="${SITIO}/herramientas/cierre-de-caja/">[^<]+</a>\\.$`), sale);
    assert.equal(aviso(html), null);
  });

  it("si una guía se verificó después, avisa que la respuesta es de antes, con el enlace a la guía al día", async () => {
    const id = await cargar("prueba-sale-de-2", "{remype}", "{2026-11-19}");
    await verificar("remype", "2026-12-15");
    assert.match(aviso(await pagina(id)) ?? "", new RegExp(`^Esta respuesta es del 19 de noviembre de 2026\\. La guía «<a class="enlace-en-el-texto" href="${SITIO}/blog/remype/">[^<]+</a>» tiene la versión al día\\.$`));
  });

  it("con dos guías verificadas después, las nombra a las dos, con la fecha más vieja que se usó", async () => {
    const id = await cargar("prueba-sale-de-3", "{sueldo-minimo,medio-tiempo}", "{2026-11-22,2026-11-21}");
    await verificar("sueldo-minimo", "2026-12-16");
    await verificar("medio-tiempo", "2026-12-16");
    const texto = aviso(await pagina(id)) ?? "";
    assert.match(texto, /^Esta respuesta es del 21 de noviembre de 2026\. Las guías «<a [^>]+\/blog\/sueldo-minimo\/">[^<]+<\/a>» y «<a [^>]+\/blog\/medio-tiempo\/">[^<]+<\/a>» tienen la versión al día\.$/);
  });

  it("una guía citada sin fecha que después se verifica por primera vez también avisa", async () => {
    const id = await cargar("prueba-sale-de-4", "{cierre-de-caja}", "{NULL}");
    await verificar("cierre-de-caja", "2026-12-17");
    assert.match(aviso(await pagina(id)) ?? "", /^Esta respuesta es de antes de que la guía «<a [^>]+\/herramientas\/cierre-de-caja\/">[^<]+<\/a>» se verificara contra la norma\. La guía tiene la versión al día\.$/);
  });

  it("muestra las guías de la última edición: si el equipo la rehace con otras, ya no nombra las de antes", async () => {
    const id = await cargar("prueba-sale-de-5", "{gratificacion}", "{2026-11-19}");
    await cargar("prueba-sale-de-5", "{boleta-o-factura}", "{2026-11-22}");
    const sale = saleDe(await pagina(id));
    assert.ok(sale.includes("/blog/boleta-o-factura/"), sale);
    assert.ok(!sale.includes("/herramientas/gratificacion/"), sale);
  });

  it("la tarjeta de la lista lleva el sello y el día de su verificación; si la guía se verifica después, ninguno de los dos", async () => {
    const id = await cargar("prueba-sale-de-7", "{cts}", "{2026-11-21}");
    const tarjeta = async (): Promise<string> => {
      const html = await (await m.pedir("/espacio/planilla?vista=nuevo")).text();
      return html.split('<a class="hilo" ').find((t) => t.includes(`href="/hilo/${id}"`)) ?? "";
    };
    const antes = await tarjeta();
    assert.ok(antes.includes("Sale de una guía verificada") && antes.includes("Verificada el 21 de noviembre de 2026"), antes);
    assert.ok(antes.includes('class="hilo-respuesta del-equipo"') && antes.includes("Depende de si su negocio está inscrito en el REMYPE"));
    // El hilo dice lo mismo.
    assert.ok((await pagina(id)).includes("Sale de una guía verificada"));
    await verificar("cts", "2026-12-19");
    const despues = await tarjeta();
    assert.ok(!despues.includes("Sale de una guía verificada") && !despues.includes("Verificada el"), despues);
    assert.ok(!(await pagina(id)).includes("Sale de una guía verificada"));
  });

  it("una guía que el sitio ya no publica va sin enlace, y nunca se anuncia como al día", async () => {
    const id = await cargar("prueba-sale-de-6", "{igv}", "{2026-11-19}");
    await verificar("igv", "2026-12-18");
    await m.comunidad.comoQuienMigra(async (t) => { await t.consultar(`update comunidad.guia set archivado_en = now(), estado = 'inactivo' where pais_codigo = 'PE' and codigo = 'igv'`, []); });
    const html = await pagina(id);
    assert.ok(!saleDe(html).includes("href="), saleDe(html));
    assert.equal(aviso(html), null);
  });
});
