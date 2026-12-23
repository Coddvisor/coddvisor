// RNF-DIS-03 en el sistema: la vuelta de Google que falla por la base deja una
// sola línea con PREFIJO_DEL_REGISTRO (registro.ts), aunque contar la entrada
// falle también; y la de quien no tiene acceso no deja ninguna. Talento lo
// prueba en el servidor (registro-sin-datos.test.ts). Lo encontró la revisión
// adversaria de R32: desde que empezar a entrar no usa la base, el fallo sale
// al volver, con un 302, y nadie lo contaba.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import { PREFIJO_DEL_REGISTRO } from "../servidor/registro.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  entrar,
  perfil,
  permitirAlta,
  SISTEMA,
  TALENTO,
} from "./apoyo.ts";
import { type GoogleFalso, iniciarGoogleFalso } from "./google-falso.ts";

let google: GoogleFalso;
let pg: PGlite;
let sistema: Autenticacion;
let registro: string[] = [];

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  pg = await baseDeEntrada();
  sistema = autenticacionDePrueba(pg, true, SISTEMA);
  registro = [];
  for (const m of ["error", "warn", "log"] as const)
    vi.spyOn(console, m).mockImplementation((...a: unknown[]) => void registro.push(a.join(" ")));
});
afterEach(async () => {
  vi.restoreAllMocks();
  if (!pg.closed) await pg.close();
});

const lasQueSeCuentan = () => registro.filter((l) => l.startsWith(PREFIJO_DEL_REGISTRO));
const errorDe = (ubicacion: string | null) => new URL(ubicacion ?? "").searchParams.get("error");

describe("RNF-DIS-03: la vuelta de Google al sistema y la línea que cuenta las fallas", () => {
  test("RNF-DIS-03: con la base caída deja una sola, aunque contar la entrada falle también", async () => {
    await pg.close();
    const r = await entrar(sistema, google, perfil(), SISTEMA);
    expect(errorDe(r.ubicacion)).toBe("internal_server_error");
    expect(lasQueSeCuentan(), registro.join("\n")).toHaveLength(1);
  });

  test("RNF-DIS-03: también si la web dice adónde volver con error, como lo hace: solo la ruta", async () => {
    const talento = autenticacionDePrueba(pg);
    await pg.close();
    await entrar(talento, google, perfil(), TALENTO, { bien: "/cuenta", siFalla: "/entrar" });
    expect(lasQueSeCuentan(), registro.join("\n")).toHaveLength(1);
  });

  test("RNF-DIS-03: quien entra bien no la deja, aunque su regreso lleve escrito nuestro error", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const r = await entrar(autenticacionDePrueba(pg), google, p, TALENTO, {
      bien: `${TALENTO.urlDeError}?error=internal_server_error`,
    });
    expect(r.cookieDeSesion).not.toBeNull();
    expect(errorDe(r.ubicacion)).toBe("internal_server_error");
    expect(lasQueSeCuentan()).toEqual([]);
  });

  test("RNF-DIS-03: quien no tiene acceso al sistema no deja ninguna", async () => {
    const p = perfil();
    await permitirAlta(pg, p.email);
    await entrar(autenticacionDePrueba(pg), google, p); // la cuenta nace en Talento
    const r = await entrar(sistema, google, p, SISTEMA);
    expect(errorDe(r.ubicacion)).toMatch(/^sin_(acceso|negocio)$/);
    expect(lasQueSeCuentan()).toEqual([]);
  });
});
