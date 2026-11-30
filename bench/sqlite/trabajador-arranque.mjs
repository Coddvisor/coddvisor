// Worker de la prueba de arranque fallido de opfs-sahpool.
const q = new URL(self.location.href).searchParams;
const accion = q.get("accion");
const preservar = q.get("preservar") === "1";
const m = await import("/node_modules/@sqlite.org/sqlite-wasm/dist/index.mjs");
const sqlite3 = await m.default({ print: () => {}, printErr: () => {} });
const opciones = { name: "arranque", directory: "/arranque", ...(preservar ? { preserveOnInitFailure: true } : {}) };
try {
  if (accion === "crear") {
    const pool = await sqlite3.installOpfsSAHPoolVfs(opciones);
    const db = new pool.OpfsSAHPoolDb("/caja.db");
    db.exec("CREATE TABLE IF NOT EXISTS venta (n INTEGER PRIMARY KEY); DELETE FROM venta;");
    for (let i = 1; i <= 100; i++) db.exec({ sql: "INSERT INTO venta VALUES (?)", bind: [i] });
    db.close();
    postMessage({ ok: true, ventas: 100 });
  } else if (accion === "fallar") {
    // Un error pasajero: la tercera vez que se pide un archivo, el navegador falla.
    const original = FileSystemFileHandle.prototype.createSyncAccessHandle;
    let n = 0;
    FileSystemFileHandle.prototype.createSyncAccessHandle = function (...a) {
      n++;
      if (n === 3) return Promise.reject(new DOMException("simulado", "InvalidStateError"));
      return original.apply(this, a);
    };
    try {
      await sqlite3.installOpfsSAHPoolVfs(opciones);
      postMessage({ ok: true, fallo: false });
    } catch (e) {
      postMessage({ ok: true, fallo: true, error: String(e).slice(0, 160) });
    }
  } else {
    const pool = await sqlite3.installOpfsSAHPoolVfs(opciones);
    const archivos = pool.getFileNames();
    let ventas = null;
    if (archivos.includes("/caja.db")) {
      const db = new pool.OpfsSAHPoolDb("/caja.db");
      try { ventas = db.selectValue("SELECT count(*) FROM venta"); } catch { ventas = "sin tabla"; }
      db.close();
    }
    postMessage({ ok: true, archivos, ventas });
  }
} catch (e) {
  postMessage({ ok: false, error: String(e).slice(0, 300) });
}
