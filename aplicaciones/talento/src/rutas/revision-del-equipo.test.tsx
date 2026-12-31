// El caso del equipo, dibujado como HTML, sin navegador.
// RF-TAL-16: cuando el negocio borró la dirección de su local, sin distrito no se muestra su rótulo vacío, y
// sin dirección no se ofrece revisarla.
// RF-TAL-17 (R34): de un reporte, el equipo lee primero lo que se reportó, y nada promete que el aviso sigue a
// la vista si ya no lo está.
import type { Caso, Catalogos, TextoReportado } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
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

describe("RF-TAL-17: el caso de un reporte dice lo que se reportó", () => {
  const FRASE = "Traiga 50 soles para su uniforme.";
  const LIMPIO = "Picar y ordenar.";
  const reportado = (
    tareas: string,
    papel: TextoReportado["papel"] = "publicada",
  ): TextoReportado => ({
    papel,
    igualAlDeHoy: tareas === LIMPIO,
    puesto: "Ayudante de cocina",
    tareas,
    oficio: "cocina",
    pideExperiencia: false,
    opciones: [],
  });
  const DE_REPORTE: Caso = {
    ...CON_DIRECCION,
    situacion: "pendiente",
    motivoDeEntrada: "reporte",
    direccionDelLocal: null,
    tareas: LIMPIO,
    reportes: {
      motivos: [{ motivo: "cobra_a_quien_postula", veces: 1 }],
      primeroEn: null,
      ultimoEn: null,
      deMas: 0,
    },
    avisoHoy: "a_la_vista",
    textos: [reportado(LIMPIO)],
  };
  const veces = (h: string, frase: string) => h.split(frase).length - 1;

  const HOY = texto("talento.equipo.asi_esta_hoy");
  const CAMBIO = texto("talento.equipo.ya_cambio");
  /** Que todo eso salga en el HTML, y en ese orden. */
  const enOrden = (h: string, partes: string[]) => {
    let desde = 0;
    for (const x of partes) {
      const donde = h.indexOf(x, desde);
      assert.isAtLeast(donde, 0, `«${x}» no sale en su lugar`);
      desde = donde + x.length;
    }
  };

  it("RF-TAL-17: si el negocio no lo cambió, el texto sale una vez, como lo que se reportó, y dice que así está hoy", () => {
    const h = dibujar(DE_REPORTE);
    enOrden(h, [texto("talento.equipo.lo_reportado"), HOY, LIMPIO]);
    assert.strictEqual(veces(h, LIMPIO), 1);
    assert.strictEqual(veces(h, HOY), 1);
    assert.notInclude(h, CAMBIO);
    assert.notInclude(h, texto("talento.equipo.lo_aceptado"));
  });

  it("RF-TAL-17: si lo cambió, sale primero lo reportado y lo dice, y después el de hoy", () => {
    const h = dibujar({ ...DE_REPORTE, textos: [reportado(FRASE)] });
    enOrden(h, [texto("talento.equipo.lo_reportado"), CAMBIO, FRASE, HOY, LIMPIO]);
    assert.strictEqual(veces(h, CAMBIO), 1);
  });

  it("RF-TAL-17: reportado cuando ya estaba limpio, el de hoy no se repite y lo que aceptó quien postuló va aparte", () => {
    const h = dibujar({ ...DE_REPORTE, textos: [reportado(LIMPIO), reportado(FRASE, "aceptada")] });
    enOrden(h, [
      texto("talento.equipo.lo_reportado"),
      HOY,
      LIMPIO,
      texto("talento.equipo.lo_aceptado"),
      CAMBIO,
      FRASE,
    ]);
    assert.strictEqual(veces(h, LIMPIO), 1);
    assert.strictEqual(veces(h, HOY), 1);
    assert.strictEqual(veces(h, CAMBIO), 1);
  });

  it("RF-TAL-17: dos textos publicados van bajo un solo título, y cada uno dice si es el de hoy", () => {
    const h = dibujar({ ...DE_REPORTE, textos: [reportado(LIMPIO), reportado(FRASE)] });
    // Un solo título: dos regiones de la página no se llaman igual.
    assert.strictEqual(veces(h, texto("talento.equipo.lo_reportado")), 1);
    enOrden(h, [HOY, LIMPIO, CAMBIO, FRASE]);
    assert.strictEqual(veces(h, LIMPIO), 1);
  });

  it("RF-TAL-17: si el negocio borró las tareas, el de hoy las muestra como un dato que falta", () => {
    const h = dibujar({ ...DE_REPORTE, tareas: "", textos: [reportado(FRASE)] });
    assert.strictEqual(veces(h, texto("talento.publico.tareas")), 2);
  });

  it("RF-TAL-17: a la vista, el botón dice que se queda a la vista, y no hay nada que avisar", () => {
    const h = dibujar(DE_REPORTE);
    assert.include(h, texto("talento.equipo.desestimar"));
    assert.notInclude(h, texto("talento.equipo.aviso_cerrado"));
    assert.notInclude(h, texto("talento.equipo.aviso_fuera_de_la_vista"));
  });

  for (const [avisoHoy, clave] of [
    ["cerrado", "talento.equipo.aviso_cerrado"],
    ["pausado", "talento.equipo.aviso_fuera_de_la_vista"],
    ["vencido", "talento.equipo.aviso_fuera_de_la_vista"],
    ["corrigiendose", "talento.equipo.aviso_fuera_de_la_vista"],
    ["esperando_al_equipo", "talento.equipo.aviso_fuera_de_la_vista"],
    ["no_aprobado", "talento.equipo.aviso_fuera_de_la_vista"],
  ] as const)
    it(`RF-TAL-17: ${avisoHoy}, dice que igual lo puede retirar y no promete que sigue a la vista`, () => {
      const h = dibujar({ ...DE_REPORTE, avisoHoy });
      assert.include(h, texto(clave));
      assert.include(h, texto("talento.equipo.retirar"));
      assert.include(h, `>${texto("talento.equipo.solo_desestimar")}<`);
      assert.notInclude(h, texto("talento.equipo.desestimar"));
      assert.notInclude(h, "sigue a la vista");
    });

  it("RF-TAL-17: ya resuelto, conserva lo que se reportó y no ofrece retirarlo", () => {
    const h = dibujar({
      ...DE_REPORTE,
      situacion: "desestimada",
      avisoHoy: "cerrado",
      textos: [reportado(FRASE)],
    });
    assert.include(h, FRASE);
    assert.notInclude(h, texto("talento.equipo.aviso_cerrado"));
  });

  it("RF-TAL-17, RF-TAL-54: la frase del negocio se lee una vez, antes de lo que se reportó", () => {
    const suFrase = "Cocina casera desde temprano";
    const h = dibujar({ ...DE_REPORTE, frase: suFrase });
    assert.strictEqual(veces(h, suFrase), 1);
    assert.isBelow(h.indexOf(suFrase), h.indexOf(texto("talento.equipo.lo_reportado")));
    assert.notInclude(dibujar(DE_REPORTE), texto("talento.equipo.ficha.su_frase"));
  });

  it("RF-TAL-17: sin los textos, como en un servidor anterior, se lee el de hoy", () => {
    const { avisoHoy: _, textos: __, ...anterior } = DE_REPORTE;
    const h = dibujar(anterior);
    assert.strictEqual(veces(h, LIMPIO), 1);
    assert.notInclude(h, texto("talento.equipo.lo_reportado"));
    assert.notInclude(h, "a la vista");
  });
});

describe("RF-TAL-47, RF-TAL-62: de qué es un mensaje, en la cola del equipo", () => {
  it("RF-TAL-47, RF-TAL-62: también nombra el asunto que no se elige en «Escríbanos»; el que ya no está dice «Mensaje»", async () => {
    const { nombreDelAsunto } = await import("./revision-del-equipo.tsx");
    const cat: Catalogos = {
      ...CAT,
      escribanos: {
        asuntos: [{ codigo: "una_consulta", clave: "talento.escribanos.asuntos.una_consulta" }],
        asuntosAparte: [
          { codigo: "aparte", clave: "talento.planes.contrata_seguido" },
          { codigo: "uno_nuevo", clave: "talento.planes.que_esta_web_no_conoce" },
        ],
        largos: [],
      },
    };
    const consulta = texto("talento.escribanos.asuntos.una_consulta");
    assert.strictEqual(nombreDelAsunto(cat, "una_consulta"), consulta);
    assert.strictEqual(nombreDelAsunto(cat, "aparte"), texto("talento.planes.contrata_seguido"));
    assert.strictEqual(
      nombreDelAsunto(cat, "uno_retirado"),
      texto("talento.equipo.mensaje.nombre"),
    );
    // Uno que la base trae y esta web todavía no sabe nombrar no tumba la cola.
    assert.strictEqual(nombreDelAsunto(cat, "uno_nuevo"), texto("talento.equipo.mensaje.nombre"));
    // Un servidor de antes no manda la lista aparte.
    assert.strictEqual(
      nombreDelAsunto({ ...cat, escribanos: { asuntos: [], largos: [] } }, "aparte"),
      texto("talento.equipo.mensaje.nombre"),
    );
  });
});
