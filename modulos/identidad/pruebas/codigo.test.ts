// Las piezas del código para entrar con el correo (RF-TAL-55; R47, T16).
import { describe, expect, it } from "vitest";
import { MARGEN_DE_LA_COOKIE_MS, piezasDelCodigo } from "../servidor/codigo.ts";

const SECRETO = "secreto-de-prueba-que-no-es-de-nadie-0123456789";
const p = piezasDelCodigo(SECRETO);
const otro = piezasDelCodigo(`${SECRETO}-otro`);
const ID = "01940000-0000-7000-8000-000000000001";
const OTRO_ID = "01940000-0000-7000-8000-000000000002";
const PEDIDO = {
  id: ID,
  correo: "rosa@example.com",
  otroDesde: 1_000,
  sirveHasta: Date.now() + 600_000,
};

describe("RF-TAL-55: el código", () => {
  it("RF-TAL-55: el mismo pedido da el mismo código, con sus cifras, y otro pedido da otro", () => {
    expect(p.codigo(ID, 6)).toBe(p.codigo(ID, 6));
    expect(p.codigo(ID, 6)).toMatch(/^\d{6}$/);
    expect(p.codigo(ID, 8)).toMatch(/^\d{8}$/);
    expect(p.codigo(OTRO_ID, 6)).not.toBe(p.codigo(ID, 6));
  });

  it("RF-TAL-55: los códigos salen repartidos, también los que empiezan con cero", () => {
    const codigos = Array.from({ length: 3000 }, () => p.codigo(crypto.randomUUID(), 6));
    expect(codigos.every((c) => /^\d{6}$/.test(c))).toBe(true);
    const primeras = new Set(codigos.map((c) => c[0]));
    expect(primeras.size).toBe(10);
    expect(new Set(codigos).size).toBeGreaterThan(2950);
  });

  it("RF-TAL-55: con otro secreto no coincide nada", () => {
    expect(otro.codigo(ID, 6)).not.toBe(p.codigo(ID, 6));
    expect(otro.resumen(ID, "482913")).not.toBe(p.resumen(ID, "482913"));
    expect(otro.huellaDeLaConexion("192.0.2.7")).not.toBe(p.huellaDeLaConexion("192.0.2.7"));
    expect(otro.abrir(p.cerrar(PEDIDO))).toBeNull();
  });

  it("RF-TAL-55: el resumen va atado a su fila y no deja ver el código", () => {
    expect(p.resumen(ID, "482913")).toMatch(/^[0-9a-f]{64}$/);
    expect(p.resumen(OTRO_ID, "482913")).not.toBe(p.resumen(ID, "482913"));
    expect(p.resumen(ID, "482914")).not.toBe(p.resumen(ID, "482913"));
  });
});

describe("RF-TAL-55: la huella de la conexión", () => {
  it("RF-TAL-55: no lleva la dirección, y una IPv6 cuenta por su red /64", () => {
    const h = p.huellaDeLaConexion("192.0.2.7");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).toBe(p.huellaDeLaConexion("::ffff:192.0.2.7"));
    expect(p.huellaDeLaConexion("2001:db8:1:2::1")).toBe(
      p.huellaDeLaConexion("2001:db8:1:2:aaaa::9"),
    );
    expect(p.huellaDeLaConexion("2001:db8:1:3::1")).not.toBe(
      p.huellaDeLaConexion("2001:db8:1:2::1"),
    );
  });
  it("RF-TAL-55: sin dirección todos cuentan juntos: nadie se salta el tope por no decirla", () => {
    expect(p.huellaDeLaConexion(null)).toBe(p.huellaDeLaConexion(""));
  });
});

describe("RF-TAL-55: la cookie del navegador", () => {
  it("RF-TAL-55: recuerda el pedido, cifrado", () => {
    const valor = p.cerrar(PEDIDO);
    expect(p.abrir(valor)).toEqual(PEDIDO);
    for (const parte of valor.split("."))
      expect(Buffer.from(parte, "base64url").toString("latin1")).not.toContain("rosa");
    expect(valor).not.toContain(ID);
    // Cabe en una cookie, también con el correo más largo.
    expect(p.cerrar({ ...PEDIDO, correo: `${"a".repeat(242)}@example.com` }).length).toBeLessThan(
      1000,
    );
  });

  it("RF-TAL-55: una cookie alterada no abre", () => {
    const valor = p.cerrar(PEDIDO);
    for (let i = 0; i < valor.length; i += 7) {
      const letra = valor[i] === "A" ? "B" : "A";
      expect(p.abrir(`${valor.slice(0, i)}${letra}${valor.slice(i + 1)}`)).toBeNull();
    }
    for (const mal of [undefined, "", "v1", "v1.a.b.c", valor.slice(0, -4)])
      expect(p.abrir(mal)).toBeNull();
  });

  it("RF-TAL-55: vence sola, aunque el navegador la guarde", () => {
    let hora = 1_000_000;
    const conReloj = piezasDelCodigo(SECRETO, () => hora);
    const pedido = { ...PEDIDO, sirveHasta: hora + 45 * 60_000 };
    const valor = conReloj.cerrar(pedido);
    hora = pedido.sirveHasta + MARGEN_DE_LA_COOKIE_MS - 1;
    expect(conReloj.abrir(valor)).toEqual(pedido);
    hora += 1;
    expect(conReloj.abrir(valor)).toBeNull();
  });
});
