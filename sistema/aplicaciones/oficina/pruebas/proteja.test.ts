// Lo que decide el inicio sobre «Proteja su negocio» (inicio/proteja.js): se
// muestra solo si el servicio dice que se recuerda (la cuenta entró sin app y un
// rol suyo tiene recordatorio), y después de «Más tarde» vuelve recién a los días
// que manda el servicio, que los lee de su catálogo. Ningún número de días está
// escrito en la página. Y cómo se conecta con la página (conectarProteja), con
// una página de mentira: que muestre el aviso cuando toca, y que «Más tarde»
// guarde la hora y lo esconda. Y la memoria del navegador (masTardeEnLaMemoria),
// con una memoria de mentira: lo que guarda «Más tarde» se lee igual la próxima
// vez, separado por membresía, y sin memoria se sigue sin error.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

type Proteccion = { recordar: boolean; cadaDias: number | null; membresia: string };
type Piezas = {
  aviso: { hidden: boolean | string };
  proteger: { href: string };
  masTarde: { addEventListener: (tipo: "click", alTocar: () => void) => void };
  destino: string;
  leer: (membresia: string) => number | null;
  guardar: (membresia: string, cuando: number) => void;
  ahora: () => number;
  despues: () => void;
};
type Memoria = { getItem: (clave: string) => string | null; setItem: (clave: string, valor: string) => void };
type Modulo = {
  MS_POR_DIA: number;
  DONDE_SE_GUARDA: string;
  proteccionDe: (valor: unknown) => Proteccion | null;
  tocaRecordar: (proteccion: Proteccion | null, masTardeEn: number | null, ahora: number) => boolean;
  conectarProteja: (proteccion: Proteccion | null, piezas: Piezas) => boolean;
  masTardeEnLaMemoria: (memoria: () => Memoria) => Pick<Piezas, "leer" | "guardar">;
};

// La ruta va en una variable: el módulo es JavaScript del navegador y aquí solo se llama.
const ruta = new URL("../inicio/proteja.js", import.meta.url);
const p = (await import(ruta.href)) as Modulo;

const DIA = 24 * 60 * 60 * 1000;
const AHORA = Date.UTC(2026, 10, 28, 15);
const conRecordatorio = (cadaDias: number | null): Proteccion => ({ recordar: cadaDias !== null, cadaDias, membresia: "m-1" });

describe("«Proteja su negocio» en el inicio", () => {
  it("sin «Más tarde», aparece si el servicio dice que se recuerda", () => {
    assert.equal(p.tocaRecordar(conRecordatorio(7), null, AHORA), true);
  });

  it("no aparece con la app (el servicio no recuerda), ni a un rol sin recordatorio, ni si el servicio es de antes", () => {
    assert.equal(p.tocaRecordar({ recordar: false, cadaDias: null, membresia: "m-1" }, null, AHORA), false);
    assert.equal(p.tocaRecordar(conRecordatorio(null), null, AHORA), false);
    assert.equal(p.tocaRecordar(p.proteccionDe(undefined), null, AHORA), false);
  });

  it("después de «Más tarde» vuelve a los días que manda el servicio, y no antes", () => {
    for (const dias of [1, 7, 30]) {
      const proteccion = conRecordatorio(dias);
      assert.equal(p.tocaRecordar(proteccion, AHORA - dias * DIA + 1, AHORA), false, String(dias));
      assert.equal(p.tocaRecordar(proteccion, AHORA - dias * DIA, AHORA), true, String(dias));
    }
    // Un reloj que vuelve atrás no lo hace aparecer antes de tiempo.
    assert.equal(p.tocaRecordar(conRecordatorio(7), AHORA + DIA, AHORA), false);
  });

  it("solo acepta lo que tiene la forma que manda el servicio", () => {
    assert.deepEqual(p.proteccionDe({ recordar: true, cadaDias: 7, membresia: "m-1" }), { recordar: true, cadaDias: 7, membresia: "m-1" });
    for (const malo of [null, "si", { recordar: "true", cadaDias: 7, membresia: "m" }, { recordar: true, cadaDias: 0, membresia: "m" }, { recordar: true, cadaDias: 1.5, membresia: "m" }, { recordar: true, cadaDias: 7, membresia: "" }]) {
      assert.equal(p.proteccionDe(malo), null, JSON.stringify(malo));
    }
    assert.equal(p.MS_POR_DIA, DIA);
  });

  /** La página de mentira: el aviso escondido, como nace, y lo que guarda el navegador. */
  function paginaDePrueba(guardado: number | null = null) {
    const clics: Array<() => void> = [];
    const guardados: Array<[string, number]> = [];
    let focos = 0;
    let hora = AHORA;
    const piezas: Piezas = {
      aviso: { hidden: true },
      proteger: { href: "/entrar/app-de-codigos" },
      masTarde: { addEventListener: (_tipo, alTocar) => { clics.push(alTocar); } },
      destino: "/entrar/app-de-codigos?negocio=n-1",
      leer: (membresia) => (membresia === "m-1" ? guardado : null),
      guardar: (membresia, cuando) => { guardados.push([membresia, cuando]); },
      ahora: () => hora,
      despues: () => { focos += 1; },
    };
    return {
      piezas,
      guardados,
      tocarMasTarde: () => { for (const c of clics) c(); },
      pasar: (ms: number) => { hora += ms; },
      get focos() { return focos; },
      get clics() { return clics.length; },
    };
  }

  it("la página lo muestra cuando toca, con «Protegerlo ahora» hacia el negocio", () => {
    const pagina = paginaDePrueba();
    assert.equal(p.conectarProteja(conRecordatorio(7), pagina.piezas), true);
    assert.equal(pagina.piezas.aviso.hidden, false);
    assert.equal(pagina.piezas.proteger.href, "/entrar/app-de-codigos?negocio=n-1");
  });

  it("«Más tarde» guarda la hora con la membresía, esconde el aviso y devuelve el foco", () => {
    const pagina = paginaDePrueba();
    p.conectarProteja(conRecordatorio(7), pagina.piezas);
    pagina.pasar(5000);
    pagina.tocarMasTarde();
    assert.deepEqual(pagina.guardados, [["m-1", AHORA + 5000]]);
    assert.equal(pagina.piezas.aviso.hidden, true);
    assert.equal(pagina.focos, 1);
  });

  it("no lo muestra ni lo conecta si no toca: con la app, a un rol sin recordatorio, antes de los días o con un servicio de antes", () => {
    for (const [proteccion, guardado] of [
      [{ recordar: false, cadaDias: null, membresia: "m-1" }, null],
      [conRecordatorio(null), null],
      [conRecordatorio(7), AHORA - 6 * DIA],
      [p.proteccionDe(undefined), null],
    ] as const) {
      const pagina = paginaDePrueba(guardado);
      assert.equal(p.conectarProteja(proteccion, pagina.piezas), false, JSON.stringify(proteccion));
      assert.equal(pagina.piezas.aviso.hidden, true);
      assert.equal(pagina.piezas.proteger.href, "/entrar/app-de-codigos");
      assert.equal(pagina.clics, 0);
    }
  });

  it("después de «Más tarde», vuelve a los días que manda el servicio y no antes", () => {
    const pagina = paginaDePrueba(AHORA - 7 * DIA);
    assert.equal(p.conectarProteja(conRecordatorio(7), pagina.piezas), true);
    assert.equal(p.conectarProteja(conRecordatorio(7), paginaDePrueba(AHORA - 7 * DIA + 1).piezas), false);
  });

  /** Una memoria de mentira, como window.localStorage: guarda textos por clave. */
  function memoriaDePrueba() {
    const guardado = new Map<string, string>();
    const memoria: Memoria = {
      getItem: (clave) => guardado.get(clave) ?? null,
      setItem: (clave, valor) => { guardado.set(clave, valor); },
    };
    return { memoria, guardado };
  }

  it("lo que guarda «Más tarde» en la memoria se lee igual la próxima vez, y separado por membresía", () => {
    const { memoria, guardado } = memoriaDePrueba();
    const enLaMemoria = p.masTardeEnLaMemoria(() => memoria);
    assert.equal(enLaMemoria.leer("m-1"), null);
    enLaMemoria.guardar("m-1", AHORA);
    assert.deepEqual([...guardado], [[`${p.DONDE_SE_GUARDA}m-1`, String(AHORA)]]);
    // Otra vez en la página (un módulo nuevo sobre la misma memoria) lee la misma hora.
    assert.equal(p.masTardeEnLaMemoria(() => memoria).leer("m-1"), AHORA);
    // Otra persona en el mismo navegador no hereda el «Más tarde».
    assert.equal(enLaMemoria.leer("m-2"), null);
  });

  it("de punta a punta: «Más tarde» en una visita lo esconde en la siguiente hasta que pasan los días", () => {
    const { memoria } = memoriaDePrueba();
    const visita = (hora: number) => {
      const pagina = paginaDePrueba();
      Object.assign(pagina.piezas, p.masTardeEnLaMemoria(() => memoria), { ahora: () => hora });
      return { mostro: p.conectarProteja(conRecordatorio(7), pagina.piezas), pagina };
    };
    const primera = visita(AHORA);
    assert.equal(primera.mostro, true);
    primera.pagina.tocarMasTarde();
    assert.equal(visita(AHORA + 7 * DIA - 1).mostro, false);
    assert.equal(visita(AHORA + 7 * DIA).mostro, true);
  });

  it("lo que no es una hora, o una memoria que falla, se toma como si no hubiera «Más tarde», sin error", () => {
    const { memoria, guardado } = memoriaDePrueba();
    for (const malo of ["", "abc", "0", "-5", "Infinity"]) {
      guardado.set(`${p.DONDE_SE_GUARDA}m-1`, malo);
      assert.equal(p.masTardeEnLaMemoria(() => memoria).leer("m-1"), null, malo);
    }
    // En modo privado, o con un navegador que la bloquea, hasta pedir la memoria falla.
    const sinMemoria = p.masTardeEnLaMemoria(() => { throw new Error("SecurityError"); });
    assert.equal(sinMemoria.leer("m-1"), null);
    assert.doesNotThrow(() => sinMemoria.guardar("m-1", AHORA));
    // Una memoria llena: guardar falla, y se sigue.
    const llena = p.masTardeEnLaMemoria(() => ({ getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } }));
    assert.doesNotThrow(() => llena.guardar("m-1", AHORA));
  });

  it("los días no están escritos en la página: llegan del servicio", () => {
    const js = readFileSync(new URL("../inicio/inicio.js", import.meta.url), "utf8") + readFileSync(ruta, "utf8");
    assert.doesNotMatch(js, /cadaDias\s*[:=]\s*\d/);
    assert.match(js, /proteccion\.cadaDias \* MS_POR_DIA/);
  });
});
