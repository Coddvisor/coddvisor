// RF-TAL-17: el freno de los reportes y de las visitas cuenta a quien pide por
// la misma clave que el Worker: la IPv4 entera o la red /64 de una IPv6. Quien
// tiene una red IPv6 tiene millones de direcciones dentro de ella; si cada una
// contara aparte, cambiar de dirección en cada pedido esquivaría el tope.
import { claveDeLaConexion as claveDelFreno } from "@coddvisor/nucleo";
import { describe, expect, it } from "vitest";
import { crearFrenoPorIp } from "../servidor/freno.ts";

const AHORA = () => Date.UTC(2026, 11, 20, 10, 0, 0);

describe("RF-TAL-17: el freno cuenta una IPv6 por su red /64", () => {
  it("RF-TAL-17: dos direcciones de la misma red /64 comparten el tope", () => {
    const freno = crearFrenoPorIp(1, AHORA);
    expect(freno.permitir("2001:db8:1:2::1")).toBe(true);
    expect(freno.permitir("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe(false);
  });

  it("RF-TAL-17: otra red /64 tiene su propio tope", () => {
    const freno = crearFrenoPorIp(1, AHORA);
    expect(freno.permitir("2001:db8:1:2::1")).toBe(true);
    expect(freno.permitir("2001:db8:1:3::1")).toBe(true);
  });

  it("RF-TAL-17: la clave es la misma escrita de cualquier forma, y una IPv4 escrita como IPv6 cuenta como la IPv4", () => {
    expect(claveDelFreno("2001:DB8:0001:0002:0:0:0:1")).toBe(claveDelFreno("2001:db8:1:2::ffff"));
    expect(claveDelFreno("::ffff:192.0.2.7")).toBe("192.0.2.7");
    expect(claveDelFreno(" 192.0.2.7 ")).toBe("192.0.2.7");
    expect(claveDelFreno("fe80::1%eth0")).toBe(claveDelFreno("fe80::2"));
  });

  it("RF-TAL-17: lo que no es una IP se cuenta tal cual", () => {
    expect(claveDelFreno("no-es-una-ip")).toBe("no-es-una-ip");
    expect(claveDelFreno("1:2:3")).toBe("1:2:3");
  });
});
