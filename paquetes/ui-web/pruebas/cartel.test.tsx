// El cartel para la puerta (R19 T19, RF-TAL-31): lleva todo lo que dice la
// especificación, sin poder quitar el sueldo, y el papel sale de los datos del
// país. Que salga en una sola hoja en A4 y en A5, sin el marco, lo prueba
// pruebas-navegador/cartel.e2e.ts en un navegador de verdad.
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { Cartel, type PropsDelCartel } from "../src/para-imprimir.ts";

const BASE: PropsDelCartel = {
  encabezado: "Buscamos gente",
  puesto: "Ayudante de cocina",
  sueldos: ["S/ 1,200.00 al mes, 48 horas a la semana", "S/ 60.00 al día, 8 horas"],
  distrito: "La Victoria, Lima",
  nombre: "Pollería El Buen Sabor",
  direccion: "https://talento.coddvisor.com/aviso/k7m2qx-ayudante-de-cocina?de=cartel",
  direccionALaVista: "talento.coddvisor.com/aviso/k7m2qx",
  etiquetaDelCodigo: "Código para abrir el aviso en el teléfono",
  llamado: "Postule desde su celular",
  instruccion: "Abra la cámara y apunte al código.",
  frases: [
    "Postular no le cuesta nada.",
    "Coddvisor Talento es un servicio privado. No es del Estado.",
    "La dirección de los avisos de Coddvisor empieza con talento.coddvisor.com.",
  ],
  papel: { anchoMm: 210, altoMm: 297 },
};

const dibujar = (props: Partial<PropsDelCartel> = {}) =>
  renderToStaticMarkup(<Cartel {...BASE} {...props} />);

describe("RF-TAL-31: el cartel para la puerta", () => {
  it("RF-TAL-31: lleva el encabezado, el puesto, cada sueldo, el distrito, el código, la dirección, el nombre y las frases del pie", () => {
    const h = dibujar();
    for (const texto of [
      "Buscamos gente",
      "Ayudante de cocina",
      "S/ 1,200.00 al mes, 48 horas a la semana",
      "S/ 60.00 al día, 8 horas",
      "La Victoria, Lima",
      "talento.coddvisor.com/aviso/k7m2qx",
      "Pollería El Buen Sabor",
      "Postule desde su celular",
      "Abra la cámara y apunte al código.",
      "Postular no le cuesta nada.",
      "Coddvisor Talento es un servicio privado. No es del Estado.",
      "La dirección de los avisos de Coddvisor empieza con talento.coddvisor.com.",
    ]) {
      assert.include(h, texto);
    }
    assert.match(h, /<svg[^>]* role="img" aria-label="Código para abrir el aviso en el teléfono"/);
  });

  it("RF-TAL-31: con RUC de persona natural no hay nombre, y sin distrito no queda un hueco", () => {
    const h = dibujar({ nombre: undefined, distrito: undefined });
    assert.notInclude(h, "Pollería El Buen Sabor");
    assert.notInclude(h, 'data-parte="nombre"');
    assert.notInclude(h, 'data-parte="distrito"');
  });

  it("RF-TAL-31: el sueldo no tiene casilla para quitarlo: el cartel no trae controles", () => {
    const h = dibujar();
    assert.notMatch(h, /<(input|button|select|label)\b/);
  });

  it("RF-TAL-31: el papel sale del dato del país: su proporción y su hoja sin márgenes", () => {
    const a4 = dibujar();
    assert.include(a4, "aspect-ratio:210 / 297");
    assert.include(a4, "size: 210mm 297mm");
    const a5 = dibujar({ papel: { anchoMm: 148, altoMm: 210 } });
    assert.include(a5, "aspect-ratio:148 / 210");
    assert.include(a5, "size: 148mm 210mm");
    assert.include(a5, "margin: 0");
  });

  it("RF-TAL-31: el cartel se marca para que la hoja de imprimir deje fuera todo lo demás", () => {
    assert.match(dibujar(), /<section[^>]* data-cartel=""/);
  });
});
