// RF-TAL-53 y RF-TAL-10: la vista previa dice lo mismo que recibe el negocio, sin el correo, el celular ni la
// fecha de nacimiento; lo que no se llenó, y una copia de antes, no dejan huecos.
import type { Catalogos, Copia } from "@coddvisor/empleo/contratos";
import { LISTAS_DEL_PERFIL, REQUISITOS } from "@coddvisor/pais-pe";
import { texto } from "@coddvisor/textos";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  copiaDeLoEscrito,
  gruposDeSaber,
  opcionesDe,
  trabajoCambiado,
} from "../listas-del-perfil.ts";
import type { ParaElegir } from "../lo-que-se-elige.ts";
import { desdeElPerfil } from "../perfil-escrito.ts";
import { FichaDeLaPersona } from "./ficha-de-la-persona.tsx";

const CAT = {
  oficios: ["panaderia", "almacen", "caja"].map((codigo) => ({
    codigo,
    clave: `talento.oficios.${codigo}`,
  })),
} as unknown as Catalogos;
const PARA = {
  listas: {
    pais: "PE",
    topes: { oficios: 5, trabajosAnteriores: 3, distritos: 5, diasDeEmpezarYa: 14 },
    opciones: Object.entries(LISTAS_DEL_PERFIL).flatMap(([lista, l]) =>
      l.map(([codigo, nombre]) => ({ lista, codigo, nombre })),
    ),
  },
  requisitos: REQUISITOS.map((r) => ({ ...r, vaEnElPerfil: r.vaEnElPerfil })),
} as unknown as ParaElegir;

const CARLOS = desdeElPerfil({
  id: "p",
  version: 1,
  nombre: "Carlos Mendoza",
  fechaNacimiento: "1998-04-12",
  distrito: "San Juan de Lurigancho, Lima",
  distritoCodigo: "150132",
  celular: "987654321",
  presentacion: null,
  oficios: ["panaderia", "almacen"],
  experiencia: null,
  estudios: "secundaria_completa",
  aniosDeExperiencia: "n_1_3_anos",
  trabajosAnteriores: [{ oficio: "panaderia", negocio: "panaderia", tiempo: "n_1_3_anos" }],
  horarios: ["madrugadas", "mananas"],
  jornadas: ["por_turnos"],
  distritosDondePuede: [{ codigo: "150103", nombre: "Ate, Lima" }],
  sabeHacer: ["masas_y_horno", "atender_clientes"],
  puedeEmpezarYa: true,
});
/** Lo que arma empleo.copia_del_perfil con ese perfil (perfil-a-toques.test.ts del servidor). */
const COPIA: Copia = {
  nombre: "Carlos Mendoza",
  distrito: "San Juan de Lurigancho, Lima",
  oficios: ["panaderia", "almacen"],
  experiencia: null,
  presentacion: null,
  estudios: "Secundaria completa",
  aniosDeExperiencia: "De 1 a 3 años",
  trabajosAnteriores: [{ oficio: "panaderia", negocio: "Panadería", tiempo: "De 1 a 3 años" }],
  horarios: ["Mañanas", "Madrugadas"],
  jornadas: ["Por turnos"],
  distritosDondePuede: ["Ate, Lima"],
  sabeHacer: ["Atender a los clientes", "Preparar masas y hornear"],
  puedeEmpezarYa: true,
};
const leido = (copia: Copia, enviada: boolean) =>
  renderToStaticMarkup(<FichaDeLaPersona copia={copia} cat={CAT} enviada={enviada} />)
    .replaceAll(/<[^>]+>/g, "|")
    .replaceAll(/\|+/g, "|");

describe("RF-TAL-53 y RF-TAL-10: la ficha de la persona", () => {
  it("RF-TAL-53: con lo escrito se arma la misma copia que recibe el negocio", () => {
    expect(copiaDeLoEscrito(CARLOS, PARA)).toEqual(COPIA);
  });

  it("RF-TAL-10: las tres vistas dicen lo mismo; solo «empezar ya» se dice en pasado al enviarla", () => {
    const previa = leido(copiaDeLoEscrito(CARLOS, PARA), false);
    const enviada = leido(COPIA, true);
    expect(previa).toContain(texto("talento.copia.puede_empezar_ya"));
    expect(enviada).toContain(texto("talento.copia.podia_empezar_ya"));
    expect(
      enviada.replace(
        texto("talento.copia.podia_empezar_ya"),
        texto("talento.copia.puede_empezar_ya"),
      ),
    ).toBe(previa);
    expect(previa).toContain("Panadería: panadería, de 1 a 3 años");
    expect(previa).toContain("Experiencia: de 1 a 3 años");
    for (const nunca of ["987654321", "1998"]) expect(previa).not.toContain(nunca);
  });

  it("RF-TAL-53: una copia de antes sale sin rayas ni rótulos vacíos", () => {
    const vieja = leido(
      {
        nombre: "Rosa",
        distrito: "Comas",
        oficios: ["caja"],
        experiencia: "Un año en caja",
        presentacion: null,
      },
      true,
    );
    expect(vieja).toContain("Un año en caja");
    expect(vieja).not.toContain("\u2014");
    for (const clave of ["horarios", "jornadas", "puede_ir", "donde_trabajo", "presentacion"])
      expect(vieja).not.toContain(texto(`talento.copia.${clave}`));
  });

  it("RF-TAL-53: con «Sin experiencia», sus trabajos no se ven; sin las listas, solo lo básico", () => {
    const sin = {
      ...CARLOS,
      valores: { ...CARLOS.valores, aniosDeExperiencia: "sin_experiencia" },
    };
    expect(copiaDeLoEscrito(sin, PARA)).not.toHaveProperty("trabajosAnteriores");
    // Ni lo que escribió antes de ellos, tampoco si las listas no bajan.
    const conTexto = { ...sin, valores: { ...sin.valores, experiencia: "Dos años en cocina" } };
    for (const para of [PARA, null])
      expect(copiaDeLoEscrito(conTexto, para).experiencia).toBeNull();
    expect(leido(copiaDeLoEscrito(sin, PARA), false)).not.toContain("Experiencia:");
    expect(leido(copiaDeLoEscrito(sin, PARA), false)).toContain(" Sin experiencia.|");
    expect(Object.keys(copiaDeLoEscrito(CARLOS, null))).toHaveLength(5);
  });
});

describe("RF-TAL-53 y RF-TAL-30: las casillas de lo que sabe hacer", () => {
  it("RF-TAL-53: lo de todo oficio y lo de los suyos, cada cosa una vez, sin lo que no va en un perfil", () => {
    const grupos = gruposDeSaber(PARA, ["panaderia", "cocina"], []);
    expect(grupos.map((g) => g.de)).toEqual([
      "comun",
      { oficio: "panaderia" },
      { oficio: "cocina" },
    ]);
    const codigos = grupos.flatMap((g) => g.opciones.map((o) => o.codigo));
    expect(new Set(codigos).size).toBe(codigos.length);
    for (const no of ["fines_de_semana", "conocer_los_productos"])
      expect(codigos).not.toContain(no);
  });

  it("RF-TAL-53: al cambiar de oficio, lo que ya había marcado sigue a la vista, también si se retiró", () => {
    const retirada = { lista: "sabe_hacer", codigo: "usar_fax", nombre: "Usar el fax" };
    const grupos = gruposDeSaber(PARA, ["caja"], ["masas_y_horno", "usar_fax"], [retirada]);
    expect(grupos.at(-1)).toMatchObject({
      de: "marcado",
      opciones: [{ codigo: "masas_y_horno" }, { codigo: "usar_fax" }],
    });
  });
});

describe("RF-TAL-53: lo que Coddvisor retiró de una lista", () => {
  const sin = (lista: string, codigo: string): ParaElegir => ({
    ...PARA,
    listas: {
      ...PARA.listas,
      opciones: PARA.listas.opciones.filter((o) => o.lista !== lista || o.codigo !== codigo),
    },
  });

  it("RF-TAL-53: un trabajo con algo retirado vale como se guardó; al cambiarlo, eso queda por elegir", () => {
    const para = sin("tipo_de_negocio", "panaderia");
    const guardado = { oficio: "caja", negocio: "panaderia", tiempo: "n_1_3_anos" };
    expect(trabajoCambiado(para, guardado, [guardado])).toEqual(guardado);
    const cambiado = { ...guardado, tiempo: "mas_3_anos" };
    expect(trabajoCambiado(para, cambiado, [guardado])).toEqual({ ...cambiado, negocio: "" });
    expect(trabajoCambiado(PARA, cambiado, [guardado])).toEqual(cambiado);
  });

  it("RF-TAL-53: lo que viene a la vez como vigente y como retirado sale una sola vez", () => {
    const retiradas = [
      { lista: "sabe_hacer", codigo: "masas_y_horno", nombre: "Preparar masas y hornear" },
      { lista: "horario", codigo: "mananas", nombre: "Mañanas" },
    ];
    const copia = copiaDeLoEscrito(CARLOS, PARA, retiradas);
    expect(copia).toEqual(COPIA);
    const veces = (l: readonly { codigo: string }[], c: string) =>
      l.filter((o) => o.codigo === c).length;
    expect(veces(opcionesDe(PARA, "horario", retiradas), "mananas")).toBe(1);
    const grupos = gruposDeSaber(PARA, [], ["masas_y_horno"], retiradas);
    expect(
      veces(
        grupos.flatMap((g) => g.opciones),
        "masas_y_horno",
      ),
    ).toBe(1);
  });
});
