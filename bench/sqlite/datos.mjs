// Datos de prueba deterministas: 500 productos de ropa y calzado, 5,000 variantes
// (talla x color). Mismo resultado en cada corrida (generador con semilla).

export function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TIPOS = ["Polo", "Camisa", "Blusa", "Jean", "Pantalón", "Short", "Falda", "Vestido", "Casaca", "Chompa",
  "Polera", "Zapatilla", "Sandalia", "Botín", "Medias", "Correa", "Gorra", "Cartera", "Mochila", "Pijama",
  "Top", "Leggings", "Buzo", "Saco", "Chaleco"];
const DETALLES = ["básico", "estampado", "a rayas", "cuello V", "manga larga", "oversize", "slim", "clásico",
  "deportivo", "de vestir", "jogger", "denim", "de lino", "de algodón", "drill", "con capucha", "acolchado",
  "tejido", "satinado", "con bolsillos"];
const TALLAS_ROPA = ["XS", "S", "M", "L", "XL"];
const TALLAS_CALZADO = ["35", "36", "37", "38", "39"];
const COLORES = ["negro", "blanco", "azul", "rojo", "beige", "verde", "gris", "rosado", "marrón", "celeste"];

export const quitarTildes = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function ean13(base12) {
  let suma = 0;
  for (let i = 0; i < 12; i++) suma += Number(base12[i]) * (i % 2 === 0 ? 1 : 3);
  return base12 + String((10 - (suma % 10)) % 10);
}

/** 500 productos x 10 variantes (5 tallas x 2 colores) = 5,000 variantes. */
export function generar(semilla = 42) {
  const r = azar(semilla);
  const variantes = [];
  let id = 1;
  for (let p = 0; p < 500; p++) {
    const tipo = TIPOS[p % TIPOS.length];
    const detalle = DETALLES[Math.floor(p / TIPOS.length) % DETALLES.length];
    const nombreProducto = `${tipo} ${detalle}`;
    const calzado = ["Zapatilla", "Sandalia", "Botín"].includes(tipo);
    const tallas = calzado ? TALLAS_CALZADO : TALLAS_ROPA;
    const c1 = COLORES[Math.floor(r() * COLORES.length)];
    let c2 = COLORES[Math.floor(r() * COLORES.length)];
    if (c2 === c1) c2 = COLORES[(COLORES.indexOf(c1) + 1) % COLORES.length];
    const precio = (19 + Math.floor(r() * 180)) * 100 + (r() < 0.5 ? 90 : 0);
    for (const color of [c1, c2]) {
      for (const talla of tallas) {
        const nombre = `${nombreProducto} ${color} ${talla}`;
        variantes.push({
          id,
          producto_id: p + 1,
          nombre,
          nombre_min: quitarTildes(nombre),
          talla,
          color,
          codigo: ean13("775" + String(100000000 + id * 7919).slice(-9)),
          precio_centimos: precio,
          stock: Math.floor(r() * 12),
        });
        id++;
      }
    }
  }
  return variantes;
}

/** Términos de búsqueda: prefijos y palabras que una cajera escribe. */
export function terminos(variantes, n, semilla = 7) {
  const r = azar(semilla);
  const out = [];
  for (let i = 0; i < n; i++) {
    const v = variantes[Math.floor(r() * variantes.length)];
    const palabras = v.nombre_min.split(" ");
    out.push({
      codigo: v.codigo,
      prefijo: palabras[0].slice(0, 3),
      palabra: palabras[palabras.length - 2],
      producto_id: v.producto_id,
      lineas: [0, 1, 2].map(() => variantes[Math.floor(r() * variantes.length)].id),
    });
  }
  return out;
}

/** Un sobre sellado de tamaño realista (~700 bytes), como el del contrato de la caja. */
export function sobreDe(secuencia, opId, lineas) {
  return JSON.stringify({
    autor: { usuario_id: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b", via: "pin" },
    contexto: { app: "1.0.0", desfase_ms: 1250 },
    datos: { lineas: lineas.map((id) => ({ variante_id: id, cantidad: 1, precio: "59.90" })), moneda_codigo: "PEN", total: "179.70" },
    dispositivo_id: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c",
    huella_anterior: "a".repeat(64),
    ocurrido_en_ms: 1796000000000 + secuencia * 1000,
    op_id: opId,
    protocolo: 1,
    secuencia,
    tenant_id: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5d",
    verbo: "vender",
    verbo_version: 2,
  });
}

export function uuidDe(n) {
  const h = n.toString(16).padStart(12, "0");
  return `0190a1b2-c3d4-7e5f-8a9b-${h}`;
}
