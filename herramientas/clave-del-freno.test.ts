// RF-TAL-17: el Worker de Talento (sistema/aplicaciones/repartidor) y la
// función (paquetes/nucleo, con el freno de los reportes y de las visitas) cuentan a
// quien pide con la misma clave: la IPv4 entera, o la red /64 de una IPv6. Si
// uno cambia la regla y el otro no, la misma persona se contaría de dos formas
// y todas las pruebas de cada lado seguirían pasando. Esta prueba pasa la
// misma lista de direcciones por las dos funciones y exige la clave escrita.
// Corre en la raíz: el Worker vive en sistema/, que usa npm, pero su archivo
// solo depende de su configuración, así que se importa tal cual.
import { assert, describe, it } from "vitest";
import { claveDeLaConexion as claveDeLaFuncion } from "../paquetes/nucleo/publico.ts";
import { claveDelFreno as claveDelWorker } from "../sistema/aplicaciones/repartidor/repartidor.ts";

/** Cada dirección y la clave con que deben contarla los dos. */
const CASOS: readonly (readonly [string, string])[] = [
  ["192.0.2.7", "192.0.2.7"],
  [" 192.0.2.7 ", "192.0.2.7"],
  ["2001:db8:1:2:aaaa:bbbb:cccc:dddd", "2001:0db8:0001:0002::/64"],
  ["2001:db8:1:2::1", "2001:0db8:0001:0002::/64"],
  ["2001:DB8:1:2:0:0:0:9", "2001:0db8:0001:0002::/64"],
  ["2001:db8:1:3::1", "2001:0db8:0001:0003::/64"],
  ["fe80::1%eth0", "fe80:0000:0000:0000::/64"],
  ["::ffff:192.0.2.7", "192.0.2.7"],
  ["::ffff:c000:207", "192.0.2.7"],
  ["::1", "0000:0000:0000:0000::/64"],
  ["no es una ip", "no es una ip"],
  ["1:2:3", "1:2:3"],
  ["", ""],
];

describe("RF-TAL-17: el Worker y la función cuentan a quien pide con la misma clave", () => {
  it("RF-TAL-17: cada dirección da la clave escrita, en el Worker y en la función", () => {
    for (const [ip, clave] of CASOS) {
      assert.strictEqual(claveDelWorker(ip), clave, `el Worker, con «${ip}»`);
      assert.strictEqual(claveDeLaFuncion(ip), clave, `la función, con «${ip}»`);
    }
  });
});
