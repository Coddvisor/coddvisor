// «Sale de» y el aviso de la respuesta vieja, de punta a punta: una pregunta de
// ejemplo cargada como en su migración (con el rol de la comunidad), su hilo
// pedido como lo pide el Worker, y la guía vuelta a verificar después.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { montarLaComunidad, ORIGENES_DE_PRUEBA, type MontajeDeLaComunidad } from "./montaje.ts";

let m: MontajeDeLaComunidad;
let hilo: string;
const texto = async (r: Response): Promise<string> => await r.text();

before(async () => {
  m = await montarLaComunidad();
  hilo = await m.comunidad.comoQuienMigra(async (t) => {
    await t.consultar("grant coddvisor_comunidad to current_user with set true, inherit false", []);
    await t.consultar("set local role coddvisor_comunidad", []);
    const [f] = await t.consultar(`
      select comunidad.cargar_del_equipo('PE', 'prueba-sale-de', 'planilla', 'bodega',
        'Tengo una bodega con dos ayudantes que ganan el mínimo. ¿Les toca gratificación en diciembre?',
        'Depende de si su negocio está inscrito en el REMYPE, no de cuántas personas tiene. Revísela con su contador.',
        '{gratificacion,cierre-de-caja}', array['2026-11-19', null]::date[])::text as id`, []);
    return String(f?.["id"]);
  });
});
after(async () => { await m.cerrar(); });

describe("«Sale de» en el hilo de una pregunta de ejemplo", () => {
  it("lista sus guías en orden, cada una con su enlace al sitio y, si se verifica, su fecha; sin aviso", async () => {
    const html = await texto(await m.pedir(`/hilo/${hilo}`));
    const sale = /<p class="origen">Sale de: (.*?)<\/p>/s.exec(html)?.[1] ?? "";
    assert.ok(sale.includes(`href="${ORIGENES_DE_PRUEBA.sitio}/herramientas/gratificacion/"`), sale);
    assert.ok(sale.includes(`href="${ORIGENES_DE_PRUEBA.sitio}/herramientas/cierre-de-caja/"`), sale);
    assert.ok(sale.indexOf("gratificacion") < sale.indexOf("cierre-de-caja"), "en el orden de la carga");
    assert.match(sale, /verificada el 19 de noviembre de 2026/);
    assert.equal((sale.match(/verificada el/g) ?? []).length, 1, "la guía que no se verifica va sin fecha");
    assert.ok(!html.includes('class="aviso-vieja"'));
  });

  it("si la guía se verificó después, avisa que la respuesta es de antes, con el enlace a la guía al día", async () => {
    await m.comunidad.comoQuienMigra(async (t) => {
      await t.consultar(`insert into comunidad.guia_verificada (pais_codigo, guia_codigo, fecha_verificada) values ('PE', 'gratificacion', '2026-12-15')`, []);
    });
    const html = await texto(await m.pedir(`/hilo/${hilo}`));
    const aviso = /<p class="aviso-vieja">(.*?)<\/p>/s.exec(html)?.[1] ?? "";
    assert.match(aviso, /^Esta respuesta es del 19 de noviembre de 2026\. La guía «<a /);
    assert.ok(aviso.includes(`href="${ORIGENES_DE_PRUEBA.sitio}/herramientas/gratificacion/"`), aviso);
    assert.match(aviso, /<\/a>» tiene la versión al día\.$/);
  });
});
