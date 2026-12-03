// Worker de la prueba de cierre brusco. Modo «vender»: vende sin parar y avisa cada
// venta confirmada. Modo «revisar»: abre la base y cuenta lo que quedó.
const NM = "/node_modules";
const params = new URL(self.location.href).searchParams;
const modo = params.get("modo");

let sqlite3P = null;
const sqliteOficial = () =>
  (sqlite3P ??= import(`${NM}/@sqlite.org/sqlite-wasm/dist/index.mjs`).then((m) => m.default({ print: () => {}, printErr: () => {} })));

const DIARIOS = { "sahpool-delete": "delete", "sahpool-truncate": "truncate", "sahpool-wal": "wal", "sahpool-persist": "persist" };

async function abrirSql() {
  const sqlite3 = await sqliteOficial();
  const pool = await sqlite3.installOpfsSAHPoolVfs({ name: "dur-pool", directory: "/dur-pool", preserveOnInitFailure: true });
  const db = new pool.OpfsSAHPoolDb(`/caja-${modo}.db`);
  const diario = DIARIOS[modo];
  if (diario === "wal") db.exec("PRAGMA locking_mode=exclusive;");
  db.exec(`PRAGMA journal_mode=${diario}; PRAGMA synchronous=FULL;`);
  db.exec(`CREATE TABLE IF NOT EXISTS venta (n INTEGER PRIMARY KEY, total INTEGER);
           CREATE TABLE IF NOT EXISTS venta_linea (n INTEGER, k INTEGER, variante INTEGER, PRIMARY KEY (n, k));
           CREATE TABLE IF NOT EXISTS comando (n INTEGER PRIMARY KEY, sobre TEXT);`);
  return {
    max: () => db.selectValue("SELECT coalesce(max(n), 0) FROM venta"),
    vender(n) {
      db.exec("BEGIN IMMEDIATE");
      db.exec({ sql: "INSERT INTO venta (n, total) VALUES (?, ?)", bind: [n, 17970] });
      for (let k = 0; k < 3; k++) db.exec({ sql: "INSERT INTO venta_linea (n, k, variante) VALUES (?, ?, ?)", bind: [n, k, (n * 7 + k) % 5000] });
      db.exec({ sql: "INSERT INTO comando (n, sobre) VALUES (?, ?)", bind: [n, "x".repeat(700)] });
      db.exec("COMMIT");
    },
    revisar() {
      const integridad = db.selectValue("PRAGMA integrity_check");
      const ventas = db.selectValues("SELECT n FROM venta ORDER BY n");
      const incompletas = db.selectValue(
        "SELECT count(*) FROM venta v WHERE (SELECT count(*) FROM venta_linea l WHERE l.n = v.n) <> 3 OR NOT EXISTS (SELECT 1 FROM comando c WHERE c.n = v.n)",
      );
      const huerfanas = db.selectValue("SELECT count(*) FROM comando c WHERE NOT EXISTS (SELECT 1 FROM venta v WHERE v.n = c.n)");
      return { integridad, ventas, incompletas: incompletas + huerfanas };
    },
  };
}

// IndexedDB a secas, con la durabilidad pedida.
function abrirIdb(durabilidad) {
  const prom = (p) => new Promise((ok, mal) => { p.onsuccess = () => ok(p.result); p.onerror = () => mal(p.error); });
  return new Promise((ok, mal) => {
    const pedido = indexedDB.open(`dur-${modo}`, 1);
    pedido.onupgradeneeded = () => {
      const b = pedido.result;
      b.createObjectStore("venta", { keyPath: "n" });
      b.createObjectStore("venta_linea", { keyPath: ["n", "k"] });
      b.createObjectStore("comando", { keyPath: "n" });
    };
    pedido.onerror = () => mal(pedido.error);
    pedido.onsuccess = () => {
      const b = pedido.result;
      ok({
        async max() {
          const c = await prom(b.transaction("venta").objectStore("venta").openCursor(null, "prev"));
          return c ? c.key : 0;
        },
        vender(n) {
          const tx = b.transaction(["venta", "venta_linea", "comando"], "readwrite", { durability: durabilidad });
          tx.objectStore("venta").put({ n, total: 17970 });
          for (let k = 0; k < 3; k++) tx.objectStore("venta_linea").put({ n, k, variante: (n * 7 + k) % 5000 });
          tx.objectStore("comando").put({ n, sobre: "x".repeat(700) });
          return new Promise((ok2, mal2) => { tx.oncomplete = ok2; tx.onerror = () => mal2(tx.error); tx.onabort = () => mal2(tx.error); });
        },
        async revisar() {
          const tx = b.transaction(["venta", "venta_linea", "comando"]);
          const ventas = (await prom(tx.objectStore("venta").getAllKeys())).sort((a, x) => a - x);
          const lineas = await prom(tx.objectStore("venta_linea").getAllKeys());
          const comandos = new Set(await prom(tx.objectStore("comando").getAllKeys()));
          const porVenta = new Map();
          for (const [n] of lineas) porVenta.set(n, (porVenta.get(n) ?? 0) + 1);
          let incompletas = 0;
          for (const n of ventas) if (porVenta.get(n) !== 3 || !comandos.has(n)) incompletas++;
          for (const n of comandos) if (!ventas.includes(n)) incompletas++;
          return { integridad: "no aplica", ventas, incompletas };
        },
      });
    };
  });
}

const abrir = () => (modo.startsWith("indexeddb") ? abrirIdb(modo.split("-")[1]) : abrirSql());

self.onmessage = async (e) => {
  try {
    const db = await abrir();
    if (e.data === "revisar") {
      postMessage({ tipo: "revision", ...(await db.revisar()) });
      return;
    }
    let n = Number(await db.max());
    postMessage({ tipo: "lista", desde: n });
    for (;;) {
      n++;
      await db.vender(n);
      postMessage({ tipo: "confirmada", n });
    }
  } catch (error) {
    postMessage({ tipo: "error", error: String(error?.stack ?? error).slice(0, 500) });
  }
};
