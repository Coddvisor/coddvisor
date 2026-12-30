// RF-TAL-08, RF-TAL-53 y EX-12: lo escrito en Mi perfil sobre lo último que se guardó, y lo que se envía.
import type { Perfil } from "@coddvisor/empleo/contratos";
import { describe, expect, it } from "vitest";
import {
  type Campo,
  desdeElPerfil,
  type Escrito,
  type Guardado,
  type Lista,
  paraEnviar,
  sinGuardar,
  sobreLoUltimo,
} from "./perfil-escrito.ts";

type Cambio = {
  valores?: Partial<Record<Campo, string>>;
  listas?: Partial<Record<Lista, string[]>>;
  trabajos?: Escrito["trabajos"];
};
const VACIO = desdeElPerfil(null);
const perfil = (
  version: number | null,
  { valores = {}, listas = {}, trabajos = [] }: Cambio = {},
  id: string | null = version === null ? null : "perfil-de-rosa",
): Guardado => ({
  id,
  version,
  valores: { ...VACIO.valores, ...valores },
  listas: { ...VACIO.listas, ...listas },
  trabajos,
  nombresDeDistritos: {},
});
const PANADERIA = { oficio: "panaderia", negocio: "panaderia", tiempo: "n_1_3_anos" };
const CAJA = { oficio: "caja", negocio: "restaurante", tiempo: "mas_3_anos" };

describe("RF-TAL-08, EX-12: lo escrito en Mi perfil, sobre lo último que se guardó", () => {
  it("lo que la persona cambió se queda; lo que no tocó toma lo último", () => {
    const antes = perfil(1, { valores: { nombre: "Rosa", distrito: "Comas" } });
    const escrito = perfil(1, { valores: { nombre: "Rosa", distrito: "Ate" } });
    const ultimo = perfil(2, { valores: { nombre: "Rosa Quispe", distrito: "Comas" } });
    const junto = sobreLoUltimo(antes, escrito, ultimo);
    expect(junto.version).toBe(2);
    expect(junto.valores).toMatchObject({ nombre: "Rosa Quispe", distrito: "Ate" });
  });

  it("el primer guardado llegó sin respuesta y ella corrigió una letra: queda la corrección", () => {
    const escrito = perfil(null, { valores: { nombre: "Rosa Quispe", distrito: "Ate" } });
    const ultimo = perfil(1, { valores: { nombre: "Rosa Quispi", distrito: "Ate" } });
    expect(sobreLoUltimo(perfil(null), escrito, ultimo).valores).toMatchObject({
      nombre: "Rosa Quispe",
      distrito: "Ate",
    });
  });

  it("los oficios sin tocar toman lo último, aunque vengan en otro orden; los tocados se quedan", () => {
    const con = (v: number, oficios: string[]) => perfil(v, { listas: { oficios } });
    const antes = con(1, ["cocina", "limpieza"]);
    const ultimo = con(2, ["ventas"]);
    const oficios = (e: Guardado) => sobreLoUltimo(antes, e, ultimo).listas.oficios;
    expect(oficios(con(1, ["limpieza", "cocina"]))).toEqual(["ventas"]);
    expect(oficios(con(1, ["cocina"]))).toEqual(["cocina"]);
  });

  it("lo que deshizo después de un envío sin respuesta no vuelve", () => {
    const antes = perfil(1, { valores: { distrito: "Comas" }, listas: { oficios: ["cocina"] } });
    // Lo envió, el servidor lo guardó y la respuesta se perdió; después volvió todo a como estaba.
    const enviado = perfil(1, {
      valores: { distrito: "Ate", presentacion: "Soy puntual." },
      listas: { oficios: ["ventas"], horarios: ["tardes"] },
      trabajos: [CAJA],
    });
    const sobre = { ...antes, sinRespuesta: [enviado] };
    const junto = sobreLoUltimo(sobre, antes, { ...enviado, version: 2 });
    expect(junto).toMatchObject({
      version: 2,
      valores: antes.valores,
      listas: antes.listas,
      trabajos: [],
    });
    // Y se envía aunque sea igual a lo que había: el servidor quedó con lo otro.
    expect(paraEnviar(sobre, antes, "PE")).toMatchObject({ horarios: [], trabajosAnteriores: [] });
  });

  it("si el perfil guardado ya es otro, lo escrito no pasa a él", () => {
    const antes = perfil(1, { valores: { nombre: "Rosa" }, trabajos: [CAJA] });
    const escrito = perfil(1, { valores: { nombre: "Rosa Quispe" }, trabajos: [PANADERIA] });
    const ultimo = perfil(4, { valores: { nombre: "Luis" } }, "perfil-de-luis");
    const { id: _id, ...deLuis } = ultimo;
    expect(sobreLoUltimo(antes, escrito, ultimo)).toEqual(deLuis);
  });

  it("RF-TAL-53: dos pestañas que cambian cosas distintas no se pisan", () => {
    const antes = perfil(1, { listas: { horarios: ["tardes"] }, trabajos: [CAJA] });
    const estaPestana = perfil(1, {
      listas: { horarios: ["tardes", "noches"] },
      trabajos: [CAJA],
    });
    const laOtra = perfil(2, {
      listas: { horarios: ["tardes"], sabeHacer: ["masas_y_horno"] },
      trabajos: [CAJA, PANADERIA],
    });
    expect(sobreLoUltimo(antes, estaPestana, laOtra)).toMatchObject({
      listas: { horarios: ["tardes", "noches"], sabeHacer: ["masas_y_horno"] },
      trabajos: [CAJA, PANADERIA],
    });
  });

  it("RF-TAL-32: el distrito y su código van juntos: nunca uno de cada pestaña", () => {
    const antes = perfil(1, { valores: { distrito: "Comas, Lima", distritoCodigo: "150110" } });
    const aMano = perfil(1, { valores: { distrito: "Donde mi tía" } });
    const laOtra = perfil(2, { valores: { distrito: "Ate, Lima", distritoCodigo: "150103" } });
    expect(sobreLoUltimo(antes, aMano, laOtra).valores).toMatchObject({
      distrito: "Donde mi tía",
      distritoCodigo: "",
    });
    expect(sobreLoUltimo(antes, antes, laOtra).valores).toMatchObject({
      distrito: "Ate, Lima",
      distritoCodigo: "150103",
    });
  });
});

describe("RF-TAL-53: lo que se envía al guardar", () => {
  const guardado = desdeElPerfil({
    id: "p",
    version: 3,
    nombre: "Rosa",
    fechaNacimiento: null,
    distrito: "Comas",
    celular: "987654321",
    presentacion: null,
    oficios: ["cocina"],
    experiencia: "Dos años en cocina",
    estudios: "primaria",
    aniosDeExperiencia: "n_1_3_anos",
    trabajosAnteriores: [CAJA],
    horarios: ["tardes"],
    puedeEmpezarYa: true,
  } as Perfil);
  const con = (valores: Partial<Record<Campo, string>>): Escrito => ({
    ...guardado,
    valores: { ...guardado.valores, ...valores },
  });

  it("lo que se elige va solo si cambió: cambiar el celular no toca nada más ni renueva «Puedo empezar ya»", () => {
    expect(paraEnviar(guardado, con({ celular: "+51 911-222 333" }), "PE")).toEqual({
      nombre: "Rosa",
      fechaNacimiento: null,
      distrito: "Comas",
      celular: "+51911222333",
      presentacion: null,
      oficios: ["cocina"],
      experiencia: "Dos años en cocina",
    });
  });

  it("lo que se quita va vacío, con el país de sus listas", () => {
    const envio = paraEnviar(
      guardado,
      { ...con({ estudios: "" }), listas: { ...guardado.listas, horarios: [] } },
      "PE",
    );
    expect(envio).toMatchObject({ pais: "PE", estudios: null, horarios: [] });
    expect(envio).not.toHaveProperty("trabajosAnteriores");
  });

  it("con «Sin experiencia», los trabajos anteriores se van al guardar; uno sin llenar no se envía", () => {
    expect(
      paraEnviar(guardado, con({ aniosDeExperiencia: "sin_experiencia" }), "PE"),
    ).toMatchObject({ aniosDeExperiencia: "sin_experiencia", trabajosAnteriores: [] });
    const conUnoVacio = {
      ...guardado,
      trabajos: [CAJA, { oficio: "", negocio: "", tiempo: "" }],
    };
    expect(sinGuardar(conUnoVacio, guardado)).toBe(false);
    expect(paraEnviar(guardado, conUnoVacio, "PE")).not.toHaveProperty("trabajosAnteriores");
  });
});
