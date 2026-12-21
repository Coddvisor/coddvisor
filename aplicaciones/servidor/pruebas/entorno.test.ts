// El servidor no arranca con una llave de menos, y no la dice en voz alta.
import { describe, expect, it } from "vitest";
import { arrancar } from "../src/arranque.ts";
import { leerEntorno, leerEntornoDelMotor } from "../src/entorno.ts";
import { ENCABEZADOS_DEL_REPARTIDOR } from "../src/puerta.ts";
import { entornoDePrueba } from "./apoyo.ts";

const comoTexto = (e: ReturnType<typeof entornoDePrueba>) =>
  Object.fromEntries(Object.entries(e).map(([k, v]) => [k, String(v)]));

describe("RNF-SEG-02: las llaves vienen del entorno", () => {
  it("RNF-SEG-02: el servidor no arranca si falta una llave del entorno", async () => {
    const completo = comoTexto(entornoDePrueba());
    expect(leerEntorno(completo).TALENTO_ORIGEN).toBe(completo.TALENTO_ORIGEN);
    for (const llave of [
      "TALENTO_ORIGEN",
      "AUTENTICACION_SECRETO",
      "GOOGLE_CLIENTE_ID",
      "GOOGLE_CLIENTE_SECRETO",
      "PORTERO_LLAVE",
      "SEGUNDO_PASO_LLAVE",
      "BASE_DE_DATOS_URL",
      "BASE_DE_DATOS_URL_AUTENTICACION",
    ]) {
      const { [llave]: _quitada, ...sinUna } = completo;
      expect(() => leerEntorno(sinUna), llave).toThrow(llave);
      await expect(arrancar(sinUna), llave).rejects.toThrow(llave);
    }
  });

  it("RNF-SEG-02: el error dice qué llave falta o está mal, nunca su valor", () => {
    const completo = comoTexto(entornoDePrueba());
    const corto = {
      ...completo,
      AUTENTICACION_SECRETO: "corto",
      TALENTO_ORIGEN: "http://inseguro.test",
    };
    let mensaje = "";
    try {
      leerEntorno(corto);
    } catch (e) {
      mensaje = (e as Error).message;
    }
    expect(mensaje).toContain("AUTENTICACION_SECRETO");
    expect(mensaje).toContain("TALENTO_ORIGEN");
    expect(mensaje).not.toContain(completo.PORTERO_LLAVE);
    expect(mensaje).not.toContain("corto");
  });

  it("RF-TAL-17: el encabezado de la IP de quien reporta viene del entorno, con el del borde de hoy por defecto", () => {
    const { CABECERA_DE_LA_IP: _sin, ...completo } = comoTexto(entornoDePrueba());
    expect(leerEntorno(completo).CABECERA_DE_LA_IP).toBe("cf-connecting-ip");
    expect(
      leerEntorno({ ...completo, CABECERA_DE_LA_IP: "x-ip-del-borde" }).CABECERA_DE_LA_IP,
    ).toBe("x-ip-del-borde");
    expect(() => leerEntorno({ ...completo, CABECERA_DE_LA_IP: "no vale: esto" })).toThrow(
      "CABECERA_DE_LA_IP",
    );
  });

  it("RNF-SEG-01: las conexiones a la base son un dato: 2 por defecto, de 1 a 20", () => {
    const { BASE_DE_DATOS_CONEXIONES: _sin, ...completo } = comoTexto(entornoDePrueba());
    expect(leerEntorno(completo).BASE_DE_DATOS_CONEXIONES).toBe(2);
    expect(
      leerEntorno({ ...completo, BASE_DE_DATOS_CONEXIONES: "5" }).BASE_DE_DATOS_CONEXIONES,
    ).toBe(5);
    for (const malo of ["0", "21", "dos", "1.5"])
      expect(() => leerEntorno({ ...completo, BASE_DE_DATOS_CONEXIONES: malo }), malo).toThrow(
        "BASE_DE_DATOS_CONEXIONES",
      );
  });

  it("RNF-DIS-03: el tope de tiempo por consulta es un dato: 8 s por defecto, más que la espera por un candado y menos que la espera por una conexión", () => {
    const { BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: _sin, ...completo } = comoTexto(entornoDePrueba());
    expect(leerEntorno(completo).BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA).toBe(8);
    expect(leerEntorno({ ...completo, BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: "" })).toMatchObject({
      BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: 8,
    });
    expect(
      leerEntorno({ ...completo, BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: "5" })
        .BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA,
    ).toBe(5);
    // Igual o menos que la espera por un candado (3 s), un candado tomado se
    // leería como una consulta lenta; desde la espera por una conexión (10 s),
    // un pedido en la fila se rinde antes de que la consulta lenta suelte la
    // suya. «0» apagaría el tope: en PostgreSQL, 0 es sin límite.
    for (const malo of ["0", "3", "10", "-1", "ocho", "4.5"])
      expect(
        () => leerEntorno({ ...completo, BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: malo }),
        malo,
      ).toThrow("BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA");
    for (const bueno of ["4", "9"])
      expect(
        leerEntorno({ ...completo, BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: bueno })
          .BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA,
      ).toBe(Number(bueno));
  });
});

describe("RNF-SEG-01: el entorno del servidor en el motor de Supabase (R9)", () => {
  const delMotor = () => {
    const { CABECERA_DE_LA_IP: _sin, ...completo } = comoTexto(entornoDePrueba());
    return { ...completo, REPARTIDOR_SECRETO: "secreto-del-repartidor-de-prueba-0123456789" };
  };

  it("RNF-SEG-01: en el motor, el servidor no arranca sin el secreto del repartidor, ni con uno corto", () => {
    const { REPARTIDOR_SECRETO: _quitado, ...sinSecreto } = delMotor();
    expect(() => leerEntornoDelMotor(sinSecreto)).toThrow("REPARTIDOR_SECRETO");
    let mensaje = "";
    try {
      leerEntornoDelMotor({ ...delMotor(), REPARTIDOR_SECRETO: "corto" });
    } catch (e) {
      mensaje = (e as Error).message;
    }
    expect(mensaje).toContain("REPARTIDOR_SECRETO");
    expect(mensaje).not.toContain("corto");
    // Fuera del motor (en Node y en las pruebas) no se pide.
    expect(leerEntorno(sinSecreto).TALENTO_ORIGEN).toBe(entornoDePrueba().TALENTO_ORIGEN);
  });

  it("RF-TAL-17: en el motor, la IP de quien reporta sale siempre del encabezado que pone el repartidor", () => {
    // Revisión adversaria de R9: con el entorno de Node copiado al motor
    // (cf-connecting-ip), el freno contaría a todos con la IP del repartidor.
    for (const otro of [undefined, "cf-connecting-ip", "x-otro-borde"])
      expect(
        leerEntornoDelMotor({ ...delMotor(), CABECERA_DE_LA_IP: otro }).CABECERA_DE_LA_IP,
        String(otro),
      ).toBe(ENCABEZADOS_DEL_REPARTIDOR.ip);
  });

  it("RNF-SEG-02: en el motor, un secreto que no cabe tal cual en un encabezado no deja arrancar", () => {
    // Revisión adversaria de R9: un secreto pegado con un espacio o un salto
    // de línea a los lados nunca llega igual en un encabezado, y la puerta
    // respondía 403 a todo, también al repartidor.
    const S = "secreto-del-repartidor-de-prueba-0123456789";
    for (const malo of [`${S} `, ` ${S}`, `${S}\n`, `${S}\r\n`, " ".repeat(40), "€".repeat(32)]) {
      let mensaje = "";
      try {
        leerEntornoDelMotor({ ...delMotor(), REPARTIDOR_SECRETO: malo });
      } catch (e) {
        mensaje = (e as Error).message;
      }
      expect(mensaje, JSON.stringify(malo)).toContain("REPARTIDOR_SECRETO");
      expect(mensaje).not.toContain(S);
    }
  });
});
