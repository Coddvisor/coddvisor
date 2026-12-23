// RF-TAL-07, EX-08: la tarjeta de un aviso en la lista pública. Muestra lo que paga primero, el puesto y
// sus datos, nunca el negocio; con una opción, su jornada; con veinte, las tres primeras y «y 17 opciones
// más».
import type { AvisoPublico, Catalogos } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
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

describe("RF-TAL-07, EX-08: la tarjeta de un aviso", () => {
  it("RF-TAL-07: con una opción, lo que paga va primero, después el puesto, sus datos y su jornada; sin el negocio", () => {
    const h = dibujar(aviso(1));
    assert.match(h, /S\/\s1,130\.00<\/span><span[^>]*>al mes<\/span>.*Ayudante de cocina/s);
    assert.include(h, "San Juan de Lurigancho");
    assert.include(h, texto("talento.oficios.cocina"));
    assert.include(h, texto("talento.publico.publicado_hoy"));
    assert.equal(h.match(/<li>/g)?.length, 1);
    assert.include(h, "48 horas por semana, en 6 días, para 1 persona");
    assert.notInclude(h, "opciones más");
    assert.notInclude(h, "opción más");
    // RF-TAL-07: la tarjeta no dice el negocio, ni con su rótulo.
    assert.notInclude(h, texto("talento.publico.negocio"));
  });

  it("EX-08: con veinte opciones, muestra las tres primeras con su sueldo y cuántas más hay", () => {
    const h = dibujar(aviso(20));
    assert.equal(h.match(/<li>/g)?.length, 3);
    assert.match(h, /S\/\s1,150\.00 al mes/);
    assert.notMatch(h, /1,160\.00/);
    assert.include(h, texto("talento.publico.opciones_mas.varias", { n: "17" }));
  });

  it("EX-08: con cuatro, dice «y 1 opción más», en singular", () => {
    assert.include(dibujar(aviso(4)), texto("talento.publico.opciones_mas.una"));
  });
});
