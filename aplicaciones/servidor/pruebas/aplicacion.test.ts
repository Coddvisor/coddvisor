// La aplicación pasa a identidad su origen, su cookie, su regreso y sus
// orígenes de confianza (identidad no sabe de Talento). El servidor de hoy
// monta Talento; la cookie que ve el navegador sigue siendo
// __Host-coddvisor-talento. Revisión adversaria de R1.
import { baseMigrada } from "@coddvisor/base/pruebas";
import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app.ts";
import { conexionPGlite } from "../src/conexion-pglite.ts";
import { leerEntorno } from "../src/entorno.ts";
import { entradaDeTalento } from "../src/talento.ts";
import { COOKIE, entornoDePrueba, IDENTIFICADORES_DE_PRUEBA, Navegador, ORIGEN } from "./apoyo.ts";

const comoTexto = (e: ReturnType<typeof entornoDePrueba>) =>
  Object.fromEntries(Object.entries(e).map(([k, v]) => [k, String(v)]));

describe("RF-TAL-01: la entrada de Talento la pone el servidor, no identidad", () => {
  it("RF-TAL-01: Talento monta identidad con su cookie __Host-coddvisor-talento, su pantalla de entrar y su origen", () => {
    const entrada = entradaDeTalento(leerEntorno(comoTexto(entornoDePrueba())));
    expect(entrada).toEqual({
      origen: ORIGEN,
      origenesDeConfianza: [ORIGEN],
      cookie: { nombre: COOKIE, prefijo: "coddvisor-talento" },
      urlDeError: `${ORIGEN}/entrar`,
      nombreParaLaAppDeCodigos: "Coddvisor Talento",
      sistema: "talento",
    });
  });

  it("RF-TAL-01: los orígenes de confianza de más vienen del entorno, solo https y sin ruta", () => {
    const completo = comoTexto(entornoDePrueba());
    const otros = "https://caja.coddvisor.test,https://gestion.coddvisor.test";
    const entrada = entradaDeTalento(leerEntorno({ ...completo, ORIGENES_DE_CONFIANZA: otros }));
    expect(entrada.origenesDeConfianza).toEqual([
      ORIGEN,
      "https://caja.coddvisor.test",
      "https://gestion.coddvisor.test",
    ]);
    for (const malo of ["http://caja.coddvisor.test", "https://caja.coddvisor.test/ruta", "x"])
      expect(() => leerEntorno({ ...completo, ORIGENES_DE_CONFIANZA: malo }), malo).toThrow(
        "ORIGENES_DE_CONFIANZA",
      );
  });

  it("RF-TAL-01: un cambio se acepta desde cualquier origen de confianza que pasa la aplicación, y desde otro no", async () => {
    const entorno = entornoDePrueba();
    const conexion = await conexionPGlite(await baseMigrada());
    const caja = "https://caja.coddvisor.test";
    const app = crearApp({
      identificadores: IDENTIFICADORES_DE_PRUEBA,
      entorno,
      conexion,
      aplicacion: { ...entradaDeTalento(entorno), origenesDeConfianza: [ORIGEN, caja] },
    });
    const pedir = (origin: string) =>
      new Navegador(app).pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify({}),
        headers: { origin },
      });
    // Desde un origen de confianza pasa la revisión del origen y sigue (aquí,
    // sin sesión ni datos, la frena lo que viene después, no el origen).
    const desdeTalento = await pedir(ORIGEN);
    const desdeLaCaja = await pedir(caja);
    expect(desdeTalento.status).not.toBe(403);
    expect(desdeLaCaja.status).toBe(desdeTalento.status);
    const desdeOtro = await pedir("https://malo.example");
    expect(desdeOtro.status).toBe(403);
    expect(((await desdeOtro.json()) as { clave: string }).clave).toBe(
      "identidad.errores.otro_origen",
    );
    await conexion.cerrar();
  });
});
