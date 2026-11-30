// Worker de la medición de bases en el navegador. Recibe {accion, motor} y responde
// con tiempos en milisegundos. Todo corre aquí dentro, como correría la caja.
import { generar, sobreDe, terminos, uuidDe } from "./datos.mjs";
import { MOTORES } from "./motores.mjs";

const NOMBRE = "caja";
let db = null;
let motorActual = null;

const ahora = () => performance.now();

function percentiles(ms) {
  const o = [...ms].sort((a, b) => a - b);
  const p = (q) => o[Math.min(o.length - 1, Math.floor(q * o.length))];
  return { n: o.length, p50: +p(0.5).toFixed(3), p95: +p(0.95).toFixed(3), max: +o[o.length - 1].toFixed(3) };
}

// ---------------------------------------------------------------------------
// Carga SQL (SQLite y PGlite)
// ---------------------------------------------------------------------------
function esquemaSql(pg) {
  const entero = pg ? "bigint" : "INTEGER";
  return `
CREATE TABLE IF NOT EXISTS variante (id ${entero} PRIMARY KEY, producto_id ${entero} NOT NULL, nombre TEXT NOT NULL,
  nombre_min TEXT NOT NULL, talla TEXT, color TEXT, codigo TEXT NOT NULL UNIQUE, precio_centimos ${entero} NOT NULL, stock ${entero} NOT NULL);
CREATE INDEX IF NOT EXISTS variante_nombre ON variante(nombre_min);
CREATE INDEX IF NOT EXISTS variante_producto ON variante(producto_id);
CREATE TABLE IF NOT EXISTS venta (op_id TEXT PRIMARY KEY, ocurrido_en_ms ${entero}, total_centimos ${entero});
CREATE TABLE IF NOT EXISTS venta_linea (venta_op_id TEXT, n ${entero}, variante_id ${entero}, cantidad ${entero}, precio_centimos ${entero},
  PRIMARY KEY (venta_op_id, n));
CREATE TABLE IF NOT EXISTS movimiento_stock (id ${pg ? "bigserial" : "INTEGER"} PRIMARY KEY, variante_id ${entero}, cantidad ${entero}, op_id TEXT);
CREATE TABLE IF NOT EXISTS comando (secuencia ${entero} PRIMARY KEY, op_id TEXT UNIQUE, sobre TEXT, huella TEXT);
${pg ? "" : "CREATE VIRTUAL TABLE IF NOT EXISTS variante_fts USING fts5(nombre_min, content='variante', content_rowid='id');"}
`;
}

async function sembrarSql(pg) {
  const variantes = generar();
  const t0 = ahora();
  await db.exec("BEGIN");
  for (let i = 0; i < variantes.length; i += 100) {
    const tramo = variantes.slice(i, i + 100);
    const marcas = tramo.map(() => "(?,?,?,?,?,?,?,?,?)").join(",");
    const params = tramo.flatMap((v) => [v.id, v.producto_id, v.nombre, v.nombre_min, v.talla, v.color, v.codigo, v.precio_centimos, v.stock]);
    await db.run(`INSERT INTO variante (id, producto_id, nombre, nombre_min, talla, color, codigo, precio_centimos, stock) VALUES ${marcas}`, params);
  }
  if (!pg) await db.exec("INSERT INTO variante_fts(rowid, nombre_min) SELECT id, nombre_min FROM variante");
  await db.exec("COMMIT");
  return ahora() - t0;
}

async function medirSql(pg) {
  const variantes = generar();
  const ts = terminos(variantes, 200);
  const r = {};
  const medir = async (nombre, n, fn) => {
    const ms = [];
    for (let i = 0; i < n; i++) {
      const t0 = ahora();
      await fn(ts[i % ts.length], i);
      ms.push(ahora() - t0);
    }
    r[nombre] = percentiles(ms);
  };
  // Calentar (primeras consultas compilan y llenan el caché de páginas).
  for (const t of ts.slice(0, 10)) await db.all("SELECT id FROM variante WHERE codigo = ?", [t.codigo]);

  await medir("por_codigo", 200, (t) => db.all("SELECT id, nombre, precio_centimos, stock FROM variante WHERE codigo = ?", [t.codigo]));
  await medir("prefijo", 200, (t) =>
    db.all("SELECT id, nombre FROM variante WHERE nombre_min >= ? AND nombre_min < ? ORDER BY nombre_min LIMIT 50", [t.prefijo, t.prefijo + "￿"]),
  );
  await medir("contiene", 100, (t) => db.all("SELECT id, nombre FROM variante WHERE nombre_min LIKE ? LIMIT 50", [`%${t.palabra}%`]));
  if (!pg) {
    await medir("fts", 200, (t) =>
      db.all("SELECT rowid FROM variante_fts WHERE variante_fts MATCH ? LIMIT 50", [`"${t.prefijo}"* "${t.palabra}"*`]),
    );
  }
  await medir("grilla", 200, (t) => db.all("SELECT id, talla, color, stock FROM variante WHERE producto_id = ?", [t.producto_id]));

  const [[base]] = await db.all("SELECT coalesce(max(secuencia), 0) FROM comando");
  let secuencia = Number(base);
  await medir("vender", 200, async (t, i) => {
    secuencia++;
    const op = uuidDe(Date.now() * 1000 + i);
    await db.exec("BEGIN");
    await db.run("INSERT INTO venta (op_id, ocurrido_en_ms, total_centimos) VALUES (?,?,?)", [op, Date.now(), 17970]);
    for (const [n, vid] of t.lineas.entries()) {
      await db.run("INSERT INTO venta_linea (venta_op_id, n, variante_id, cantidad, precio_centimos) VALUES (?,?,?,?,?)", [op, n, vid, 1, 5990]);
      await db.run("INSERT INTO movimiento_stock (variante_id, cantidad, op_id) VALUES (?,?,?)", [vid, -1, op]);
      await db.run("UPDATE variante SET stock = stock - 1 WHERE id = ?", [vid]);
    }
    await db.run("INSERT INTO comando (secuencia, op_id, sobre, huella) VALUES (?,?,?,?)", [
      secuencia,
      op,
      sobreDe(secuencia, op, t.lineas),
      "b".repeat(64),
    ]);
    await db.exec("COMMIT");
  });
  return r;
}

// ---------------------------------------------------------------------------
// IndexedDB a secas (sin SQL): la misma carga escrita a mano
// ---------------------------------------------------------------------------
function idbAbrir(nombre) {
  return new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open(`bench-${nombre}`, 1);
    pedido.onupgradeneeded = () => {
      const b = pedido.result;
      const v = b.createObjectStore("variante", { keyPath: "id" });
      v.createIndex("codigo", "codigo", { unique: true });
      v.createIndex("nombre_min", "nombre_min");
      v.createIndex("producto_id", "producto_id");
      b.createObjectStore("venta", { keyPath: "op_id" });
      b.createObjectStore("venta_linea", { keyPath: ["venta_op_id", "n"] });
      b.createObjectStore("movimiento_stock", { autoIncrement: true });
      b.createObjectStore("comando", { keyPath: "secuencia" });
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rechazar(pedido.error);
  });
}
const prom = (p) => new Promise((ok, mal) => { p.onsuccess = () => ok(p.result); p.onerror = () => mal(p.error); });
const fin = (tx) => new Promise((ok, mal) => { tx.oncomplete = ok; tx.onerror = () => mal(tx.error); tx.onabort = () => mal(tx.error); });

function idbMotor(durabilidad) {
  let b = null;
  return {
    async abrir() {
      b = await idbAbrir(durabilidad);
    },
    async contar() {
      return prom(b.transaction("variante").objectStore("variante").count());
    },
    async sembrar() {
      const t0 = ahora();
      const tx = b.transaction("variante", "readwrite", { durability: durabilidad });
      const s = tx.objectStore("variante");
      for (const v of generar()) s.put(v);
      await fin(tx);
      return ahora() - t0;
    },
    async medir() {
      const variantes = generar();
      const ts = terminos(variantes, 200);
      const r = {};
      const medir = async (nombre, n, fn) => {
        const ms = [];
        for (let i = 0; i < n; i++) {
          const t0 = ahora();
          await fn(ts[i % ts.length], i);
          ms.push(ahora() - t0);
        }
        r[nombre] = percentiles(ms);
      };
      const st = () => b.transaction("variante").objectStore("variante");
      await medir("por_codigo", 200, (t) => prom(st().index("codigo").get(t.codigo)));
      await medir("prefijo", 200, (t) => prom(st().index("nombre_min").getAll(IDBKeyRange.bound(t.prefijo, t.prefijo + "￿"), 50)));
      await medir("contiene", 100, async (t) => (await prom(st().getAll())).filter((v) => v.nombre_min.includes(t.palabra)).slice(0, 50));
      await medir("grilla", 200, (t) => prom(st().index("producto_id").getAll(t.producto_id)));
      let secuencia = 0;
      await medir("vender", 200, async (t, i) => {
        secuencia++;
        const op = uuidDe(Date.now() * 1000 + i);
        const tx = b.transaction(["variante", "venta", "venta_linea", "movimiento_stock", "comando"], "readwrite", { durability: durabilidad });
        tx.objectStore("venta").put({ op_id: op, ocurrido_en_ms: Date.now(), total_centimos: 17970 });
        const vs = tx.objectStore("variante");
        for (const [n, vid] of t.lineas.entries()) {
          tx.objectStore("venta_linea").put({ venta_op_id: op, n, variante_id: vid, cantidad: 1, precio_centimos: 5990 });
          tx.objectStore("movimiento_stock").add({ variante_id: vid, cantidad: -1, op_id: op });
          const v = await prom(vs.get(vid));
          v.stock -= 1;
          vs.put(v);
        }
        tx.objectStore("comando").put({ secuencia: Date.now() * 1000 + i, op_id: op, sobre: sobreDe(secuencia, op, t.lineas), huella: "b".repeat(64) });
        await fin(tx);
      });
      return r;
    },
  };
}

const IDB = { "indexeddb-relaxed": "relaxed", "indexeddb-strict": "strict" };

// ---------------------------------------------------------------------------
// Mensajes
// ---------------------------------------------------------------------------
async function preparar(motor) {
  const t0 = ahora();
  if (IDB[motor]) {
    db = idbMotor(IDB[motor]);
    await db.abrir();
  } else {
    db = await MOTORES[motor].abrir(NOMBRE);
  }
  motorActual = motor;
  return ahora() - t0;
}

self.onmessage = async (e) => {
  const { accion, motor, id } = e.data;
  try {
    if (accion === "medir") {
      const abrir_ms = await preparar(motor);
      let r;
      if (IDB[motor]) {
        const sembrar_ms = (await db.contar()) === 0 ? await db.sembrar() : null;
        r = { abrir_ms, sembrar_ms, ...(await db.medir()) };
      } else {
        const pg = Boolean(MOTORES[motor].pg);
        const t0 = ahora();
        await db.exec(esquemaSql(pg));
        const esquema_ms = ahora() - t0;
        const [[filas]] = await db.all("SELECT count(*) FROM variante");
        const sembrar_ms = Number(filas) === 0 ? await sembrarSql(pg) : null;
        r = { abrir_ms, esquema_ms, sembrar_ms, ...(await medirSql(pg)) };
      }
      postMessage({ id, ok: true, r });
    } else if (accion === "arrancar") {
      // Arranque con la base ya creada: abrir y responder la primera búsqueda por código.
      const abrir_ms = await preparar(motor);
      const t0 = ahora();
      const codigo = generar()[1234].codigo;
      let filas;
      if (IDB[motor]) {
        const b = await idbAbrir(IDB[motor]);
        filas = [await prom(b.transaction("variante").objectStore("variante").index("codigo").get(codigo))];
      } else {
        filas = await db.all("SELECT id, nombre FROM variante WHERE codigo = ?", [codigo]);
      }
      postMessage({ id, ok: true, r: { abrir_ms, primera_consulta_ms: ahora() - t0, listo_desde_navegacion_ms: ahora(), filas: filas.length } });
    } else if (accion === "codigo") {
      // Ida y vuelta desde la página: buscar por código de barras.
      const filas = IDB[motorActual]
        ? [null]
        : await db.all("SELECT id, nombre, precio_centimos, stock FROM variante WHERE codigo = ?", [e.data.codigo]);
      postMessage({ id, ok: true, r: filas.length });
    }
  } catch (error) {
    postMessage({ id, ok: false, error: String(error?.stack ?? error) });
  }
};
