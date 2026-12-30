// RF-TAL-07, EX-08: la tarjeta de un aviso en la lista pública. Muestra lo que paga primero, el puesto y
// sus datos, nunca el negocio; con una opción, su jornada; con veinte, las tres primeras y «y 17 opciones
// más».
import type { AvisoPublico, Catalogos } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/pruebas";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { TarjetaDeAviso } from "./tarjeta-de-aviso.tsx";

const CAT: Catalogos = {
  unidades: [],
  oficios: [{ codigo: "cocina", clave: "talento.oficios.cocina" }],
  motivosDelEquipo: [],
  motivosDeRespuesta: [],
  consentimiento: null,
  motivosDeReporte: [],
  terminos: [],
};

const opciones = (n: number): AvisoPublico["opciones"] =>
  Array.from({ length: n }, (_, i) => ({
    sueldo: (1130 + i * 10).toFixed(2),
    moneda: "PEN",
    unidad: "mes",
    horasPorSemana: 48,
    diasPorSemana: 6,
    personas: 1,
  }));

const aviso = (n: number): AvisoPublico => ({
  id: crypto.randomUUID(),
  direccion: "ayudante-de-cocina",
  puesto: "Ayudante de cocina",
  oficio: "cocina",
  distrito: "San Juan de Lurigancho",
  publicadoEn: new Date().toISOString(),
  opciones: opciones(n),
});

const dibujar = (a: AvisoPublico) =>
  renderToStaticMarkup(<TarjetaDeAviso aviso={a} cat={CAT} href={`/aviso/${a.direccion}`} />);

/** Lo que se lee, sin las marcas: la cifra llega en partes (R36). */
const leido = (h: string) => h.replaceAll(/<[^>]+>/g, " ").replaceAll(/\s+/g, " ");

describe("RF-TAL-07, EX-08: la tarjeta de un aviso", () => {
  it("RF-TAL-07: con una opción, el puesto, sus datos, lo que paga con su jornada y al pie cuándo se publicó; sin el negocio", () => {
    const h = dibujar(aviso(1));
    assert.match(
      leido(h),
      /Ayudante de cocina.*San Juan de Lurigancho.*S\/\s?1,130 ?\.00 al mes.*Publicado hoy.*Ver el aviso/s,
    );
    assert.include(h, texto("talento.oficios.cocina"));
    assert.include(h, texto("talento.publico.publicado_hoy"));
    assert.include(h, texto("talento.avisos.abrir"));
    assert.equal(h.match(/<li[ >]/g)?.length, 1);
    assert.include(h, "48 horas por semana, en 6 días, para 1 persona");
    assert.notInclude(h, "opciones más");
    assert.notInclude(h, "opción más");
    // RF-TAL-07: la tarjeta no dice el negocio, ni con su rótulo.
    assert.notInclude(h, texto("talento.publico.negocio"));
  });

  it("EX-08: con veinte opciones, muestra las tres primeras, cada una con su cifra, y cuántas más hay", () => {
    const h = dibujar(aviso(20));
    assert.equal(h.match(/<li[ >]/g)?.length, 3);
    for (const monto of ["1,130", "1,140", "1,150"])
      assert.match(h, new RegExp(`>[^<]*${monto}<`), `la cifra de ${monto} va en su propia caja`);
    assert.notMatch(h, /1,160/);
    assert.include(h, texto("talento.publico.opciones_mas.varias", { n: "17" }));
  });

  it("EX-18: la muestra dice lo mismo, sin «Ver el aviso»: no lleva a nada y parecería un enlace", () => {
    const h = renderToStaticMarkup(<TarjetaDeAviso muestra aviso={aviso(1)} cat={CAT} />);
    assert.include(h, texto("talento.publico.publicado_hoy"));
    assert.notInclude(h, texto("talento.avisos.abrir"));
    assert.notInclude(h, "<a ");
  });

  it("EX-08: con cuatro, dice «y 1 opción más», en singular", () => {
    assert.include(dibujar(aviso(4)), texto("talento.publico.opciones_mas.una"));
  });
});
