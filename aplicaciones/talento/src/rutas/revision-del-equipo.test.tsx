// RF-TAL-16: el caso del equipo cuando el negocio borró la dirección de su local. Sin distrito no se
// muestra su rótulo vacío, y sin dirección no se ofrece revisarla. Dibuja la pantalla como HTML, sin
// navegador.
import type { Caso, Catalogos } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it, vi } from "vitest";

const CAT: Catalogos = {
  unidades: [],
  oficios: [{ codigo: "cocina", clave: "talento.oficios.cocina" }],
  motivosDelEquipo: [],
  motivosDeRespuesta: [],
  consentimiento: null,
  motivosDeReporte: [],
  terminos: [],
};

const CON_DIRECCION: Caso = {
  id: "0190a1b2-0000-7000-8000-000000000001",
  situacion: "cerrada_por_el_negocio",
  motivoDeEntrada: "primer_aviso",
  motivo: null,
  entroEn: "2027-01-20T15:00:00.000Z",
  negocio: "Pollería de Prueba",
  distrito: "Comas",
  puesto: "Ayudante de cocina",
  tareas: "Picar y ordenar.",
  oficio: "cocina",
  pideExperiencia: false,
  cancelaciones: null,
  direccionDelLocal: {
    negocio: "0190a1b2-0000-7000-8000-000000000002",
    local: "0190a1b2-0000-7000-8000-000000000003",
    nombre: "Local principal",
    direccion: "Calle de Prueba 123",
    huella: "a".repeat(64),
    verificada: false,
    verificadaEn: null,
  },
  opciones: [],
};

let caso: Caso = CON_DIRECCION;
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  getRouteApi: () => ({ useLoaderData: () => ({ caso, cat: CAT }) }),
  useRouter: () => ({}),
}));
const { CasoDelEquipo } = await import("./revision-del-equipo.tsx");

const dibujar = (c: Caso) => {
  caso = c;
  return renderToStaticMarkup(<CasoDelEquipo />);
};

describe("RF-TAL-16: el caso del equipo sin la dirección del local", () => {
  it("RF-TAL-16: con su dirección, dice el distrito y ofrece revisarla", () => {
    const h = dibujar(CON_DIRECCION);
    assert.include(h, texto("talento.publico.distrito"));
    assert.include(h, "Comas");
    assert.include(h, texto("talento.equipo.direccion.titulo"));
    assert.include(h, "Calle de Prueba 123");
  });

  it("RF-TAL-16: borrada, no queda el rótulo del distrito ni la tarjeta para revisar la dirección", () => {
    const direccion = CON_DIRECCION.direccionDelLocal;
    assert.isOk(direccion);
    const h = dibujar({
      ...CON_DIRECCION,
      distrito: null,
      direccionDelLocal: { ...direccion, nombre: null, direccion: null },
    });
    assert.include(h, "Ayudante de cocina", "control: el caso se sigue leyendo");
    assert.notInclude(h, texto("talento.publico.distrito"));
    assert.notInclude(h, texto("talento.equipo.direccion.titulo"));
    assert.notInclude(h, texto("talento.equipo.direccion.marcar"));
  });
});
