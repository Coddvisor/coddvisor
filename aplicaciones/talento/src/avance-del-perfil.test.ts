// RF-TAL-53: el avance de Mi perfil y qué sigue.
import { describe, expect, it } from "vitest";
import { avanceDelPerfil } from "./avance-del-perfil.ts";
import { type Campo, desdeElPerfil, type Escrito, type Lista } from "./perfil-escrito.ts";

const VACIO = desdeElPerfil(null);
const con = (
  valores: Partial<Record<Campo, string>> = {},
  listas: Partial<Record<Lista, string[]>> = {},
  trabajos: Escrito["trabajos"] = [],
): Escrito => ({
  ...VACIO,
  valores: { ...VACIO.valores, ...valores },
  listas: { ...VACIO.listas, ...listas },
  trabajos,
});
const PARA_POSTULAR = {
  nombre: "Carlos",
  fechaNacimiento: "1998-04-12",
  distrito: "Comas",
  celular: "987654321",
};

describe("RF-TAL-53: el avance de Mi perfil", () => {
  it("RF-TAL-53: vacío, lo primero es lo que falta para postular, aunque ya haya elegido otras cosas", () => {
    expect(avanceDelPerfil(VACIO)).toEqual({
      completas: 0,
      partes: 7,
      paraPostular: ["nombre", "fechaNacimiento", "distrito", "celular"],
      sigue: "datos",
    });
    const a = avanceDelPerfil(
      con({ ...PARA_POSTULAR, celular: " " }, { oficios: ["caja"], horarios: ["tardes"] }),
    );
    expect(a).toMatchObject({ completas: 2, paraPostular: ["celular"], sigue: "datos" });
  });

  it("RF-TAL-53: con los cuatro datos ya se postula, y lo demás sigue en el orden de la pantalla", () => {
    expect(avanceDelPerfil(con(PARA_POSTULAR))).toMatchObject({
      completas: 1,
      paraPostular: [],
      sigue: "oficios",
    });
  });

  it("RF-TAL-53: con «Sin experiencia» los trabajos anteriores no faltan; un trabajo a medias no cuenta", () => {
    const casi = { ...PARA_POSTULAR, estudios: "primaria" };
    const listas = { oficios: ["caja"], horarios: ["tardes"], sabeHacer: ["sacar_cuentas"] };
    expect(
      avanceDelPerfil(con({ ...casi, aniosDeExperiencia: "sin_experiencia" }, listas)),
    ).toEqual({ completas: 7, partes: 7, paraPostular: [], sigue: null });
    const aMedias = [{ oficio: "caja", negocio: "", tiempo: "" }];
    expect(
      avanceDelPerfil(con({ ...casi, aniosDeExperiencia: "n_1_3_anos" }, listas, aMedias)),
    ).toMatchObject({ completas: 6, sigue: "trabajos" });
    // Lo que contó con sus palabras antes de que hubiera listas también cuenta.
    expect(
      avanceDelPerfil(
        con({ ...casi, aniosDeExperiencia: "n_1_3_anos", experiencia: "Un año en caja" }, listas),
      ).sigue,
    ).toBeNull();
  });
});
