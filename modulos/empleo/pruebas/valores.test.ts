// RF-TAL-27: los límites de empleo, en sus bordes. Se escribieron antes de sacar
// Zod de la web, contra lo que los contratos aceptaban ese día: mover un límite
// de archivo no puede cambiar lo que aceptan la base, el servidor ni la pantalla.
import { describe, expect, it } from "vitest";
import {
  CELULAR,
  CLAVE_DEL_MOTIVO_DE_ENTRADA,
  HORA_DE_ENTREVISTA,
  HORAS_DE_UN_DIA,
  horasCabenEnLosDias,
  LARGO_DEL_MENSAJE,
  LIMITES_DE_OPCION,
  LIMITES_DEL_PERFIL,
  MensajeNuevo,
  ModalidadDeEntrevista,
  MotivoDeEntrada,
  OpcionParaGuardar,
  PerfilParaGuardar,
  ProponerEntrevista,
} from "../contratos/publico.ts";

const ID = "0199b3a2-5c1e-7000-8000-000000000001";
const perfil = {
  opId: ID,
  version: null,
  nombre: null,
  fechaNacimiento: null,
  distrito: null,
  celular: null,
  presentacion: null,
  oficios: [] as string[],
  experiencia: null,
};
const conPerfil = (cambio: Partial<Record<keyof typeof perfil, unknown>>) =>
  PerfilParaGuardar.safeParse({ ...perfil, ...cambio }).success;
const opcion = {
  sueldo: null,
  unidad: null,
  horasPorSemana: null,
  diasPorSemana: null,
  personas: null,
};
const conOpcion = (cambio: Partial<Record<keyof typeof opcion, unknown>>) =>
  OpcionParaGuardar.safeParse({ ...opcion, ...cambio }).success;
const conTexto = (texto: string) => MensajeNuevo.safeParse({ opId: ID, texto }).success;
const conHora = (hora: string) =>
  ProponerEntrevista.safeParse({ opId: ID, fecha: "2026-12-20", hora, modalidad: "en_local" })
    .success;

describe("RF-TAL-27: los límites de hoy no se mueven", () => {
  it("RF-TAL-27: el perfil acepta 120, 500 y 10 oficios, y uno más no", () => {
    expect(LIMITES_DEL_PERFIL).toEqual({
      nombre: 120,
      distrito: 120,
      presentacion: 500,
      experiencia: 500,
      oficios: 10,
      codigo: 60,
      trabajosAnteriores: 10,
      porLista: 100,
    });
    for (const [campo, tope] of [
      ["nombre", 120],
      ["distrito", 120],
      ["presentacion", 500],
      ["experiencia", 500],
    ] as const) {
      expect(conPerfil({ [campo]: "a".repeat(tope) }), campo).toBe(true);
      expect(conPerfil({ [campo]: "a".repeat(tope + 1) }), campo).toBe(false);
    }
    const oficios = (n: number) =>
      Array.from({ length: n }, (_, i) => `oficio_${"a".repeat(i + 1)}`);
    expect(conPerfil({ oficios: oficios(10) })).toBe(true);
    expect(conPerfil({ oficios: oficios(11) })).toBe(false);
  });

  it("RF-TAL-27: el celular va de 6 a 15 cifras, con + al inicio, y se escribe en hasta 20", () => {
    expect(CELULAR.largoAlEscribir).toBe(20);
    for (const bueno of ["123456", "+123456", "1".repeat(15)]) {
      expect(CELULAR.forma.test(bueno), bueno).toBe(true);
      expect(conPerfil({ celular: bueno }), bueno).toBe(true);
    }
    for (const malo of ["12345", "1".repeat(16), "987 654 321", "12345+"]) {
      expect(CELULAR.forma.test(malo), malo).toBe(false);
      expect(conPerfil({ celular: malo }), malo).toBe(false);
    }
  });

  it("RF-TAL-27: un mensaje lleva de 1 a 1000 letras, sin contar los espacios de los lados", () => {
    expect(LARGO_DEL_MENSAJE).toEqual({ minimo: 1, maximo: 1000 });
    expect(conTexto("   ")).toBe(false);
    expect(conTexto("a")).toBe(true);
    expect(conTexto(`  ${"a".repeat(1000)}  `)).toBe(true);
    expect(conTexto("a".repeat(1001))).toBe(false);
  });

  it("RF-TAL-27: una opción va de 1 a 168 horas, de 1 a 7 días y de 1 a 999 personas", () => {
    expect(LIMITES_DE_OPCION).toEqual({
      horasPorSemana: { desde: 1, hasta: 168 },
      diasPorSemana: { desde: 1, hasta: 7 },
      personas: { desde: 1, hasta: 999 },
    });
    for (const [campo, desde, hasta] of [
      ["horasPorSemana", 1, 168],
      ["diasPorSemana", 1, 7],
      ["personas", 1, 999],
    ] as const) {
      expect(conOpcion({ [campo]: desde }), campo).toBe(true);
      expect(conOpcion({ [campo]: hasta }), campo).toBe(true);
      expect(conOpcion({ [campo]: desde - 1 }), campo).toBe(false);
      expect(conOpcion({ [campo]: hasta + 1 }), campo).toBe(false);
    }
  });

  it("RF-TAL-27: las horas por semana caben en los días que se trabaja", () => {
    expect(HORAS_DE_UN_DIA).toBe(24);
    expect(horasCabenEnLosDias(24, 1)).toBe(true);
    expect(horasCabenEnLosDias(25, 1)).toBe(false);
    expect(horasCabenEnLosDias(null, 1)).toBe(true);
    expect(horasCabenEnLosDias(168, null)).toBe(true);
    expect(horasCabenEnLosDias(168, undefined)).toBe(true);
    expect(conOpcion({ horasPorSemana: 24, diasPorSemana: 1 })).toBe(true);
    expect(conOpcion({ horasPorSemana: 25, diasPorSemana: 1 })).toBe(false);
  });

  it("RF-TAL-27: la hora de una entrevista va de 00:00 a 23:59", () => {
    for (const buena of ["00:00", "23:59"]) {
      expect(HORA_DE_ENTREVISTA.test(buena), buena).toBe(true);
      expect(conHora(buena), buena).toBe(true);
    }
    for (const mala of ["24:00", "23:60", "9:00", ""]) {
      expect(HORA_DE_ENTREVISTA.test(mala), mala).toBe(false);
      expect(conHora(mala), mala).toBe(false);
    }
  });

  it("RF-TAL-27: la modalidad es en el local o por llamada, y ninguna otra", () => {
    expect(ModalidadDeEntrevista.options).toEqual(["en_local", "por_llamada"]);
    for (const otra of ["virtual", "", null, undefined])
      expect(ModalidadDeEntrevista.safeParse(otra).success, String(otra)).toBe(false);
  });

  it("RF-TAL-27: cada motivo de entrada a la cola tiene su texto", () => {
    expect(MotivoDeEntrada.options).toEqual([
      "primer_aviso",
      "cancelaciones",
      "reporte",
      "aviso_retirado",
    ]);
    expect(Object.keys(CLAVE_DEL_MOTIVO_DE_ENTRADA)).toEqual(MotivoDeEntrada.options);
  });
});
