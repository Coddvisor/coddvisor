// Los motores que se comparan. Cada uno expone la misma interfaz asíncrona:
//   exec(sql)                -> sin resultado (esquema, BEGIN/COMMIT)
//   all(sql, params)         -> filas como arreglos
//   run(sql, params)         -> sin resultado
//   cerrar()
// Las consultas se escriben con «?» y PGlite las recibe como $1, $2...

const NM = "/node_modules";

// ---------------------------------------------------------------------------
// SQLite oficial (@sqlite.org/sqlite-wasm)
// ---------------------------------------------------------------------------
let sqlite3Promesa = null;
async function sqliteOficial() {
  if (!sqlite3Promesa) {
    sqlite3Promesa = import(`${NM}/@sqlite.org/sqlite-wasm/dist/index.mjs`).then((m) =>
      m.default({ print: () => {}, printErr: () => {} }),
    );
  }
  return sqlite3Promesa;
}

function envolverOo1(db) {
  return {
    async exec(sql) {
      db.exec(sql);
    },
    async all(sql, params = []) {
      return db.exec({ sql, bind: params, rowMode: "array", returnValue: "resultRows" });
    },
    async run(sql, params = []) {
      db.exec({ sql, bind: params });
    },
    async cerrar() {
      db.close();
    },
  };
}

export const MOTORES = {
  "sqlite-sahpool": {
    descripcion: "SQLite oficial 3.54.1, VFS opfs-sahpool (sin COOP/COEP)",
    aislar: false,
    async abrir(nombre) {
      const sqlite3 = await sqliteOficial();
      const pool = await sqlite3.installOpfsSAHPoolVfs({ name: "bench-pool", directory: "/bench-pool" });
      return envolverOo1(new pool.OpfsSAHPoolDb(`/${nombre}.db`));
    },
  },
  "sqlite-sahpool-wal": {
    descripcion: "SQLite oficial 3.54.1, opfs-sahpool con locking_mode=exclusive y journal_mode=WAL",
    aislar: false,
    async abrir(nombre) {
      const sqlite3 = await sqliteOficial();
      const pool = await sqlite3.installOpfsSAHPoolVfs({ name: "bench-pool", directory: "/bench-pool" });
      const db = new pool.OpfsSAHPoolDb(`/${nombre}-wal.db`);
      db.exec("PRAGMA locking_mode=exclusive; PRAGMA journal_mode=wal;");
      return envolverOo1(db);
    },
  },
  "sqlite-opfs": {
    descripcion: "SQLite oficial 3.54.1, VFS opfs (pide COOP/COEP y SharedArrayBuffer)",
    aislar: true,
    async abrir(nombre) {
      const sqlite3 = await sqliteOficial();
      if (!sqlite3.oo1.OpfsDb) throw new Error("VFS opfs no disponible");
      return envolverOo1(new sqlite3.oo1.OpfsDb(`/${nombre}-opfs.db`, "c"));
    },
  },
  "sqlite-opfs-wl": {
    descripcion: "SQLite oficial 3.54.1, VFS opfs-wl (opfs con Web Locks; pide COOP/COEP)",
    aislar: true,
    async abrir(nombre) {
      const sqlite3 = await sqliteOficial();
      if (!sqlite3.oo1.OpfsWlDb) throw new Error("VFS opfs-wl no disponible");
      return envolverOo1(new sqlite3.oo1.OpfsWlDb(`/${nombre}-opfswl.db`, "c"));
    },
  },
  "sqlite-memoria": {
    descripcion: "SQLite oficial 3.54.1 en memoria (sin guardar: piso de referencia)",
    aislar: false,
    async abrir() {
      const sqlite3 = await sqliteOficial();
      return envolverOo1(new sqlite3.oo1.DB(":memory:", "c"));
    },
  },

  // -------------------------------------------------------------------------
  // wa-sqlite (la rama de PowerSync, @journeyapps/wa-sqlite 2.0.10)
  // -------------------------------------------------------------------------
  "wa-sqlite-coopsync": {
    descripcion: "wa-sqlite (rama de PowerSync) compilación síncrona, OPFSCoopSyncVFS",
    aislar: false,
    async abrir(nombre) {
      return abrirWa("wa-sqlite.mjs", "OPFSCoopSyncVFS", `${nombre}-coop.db`);
    },
  },
  "wa-sqlite-idb": {
    descripcion: "wa-sqlite (rama de PowerSync) compilación asíncrona, IDBBatchAtomicVFS",
    aislar: false,
    async abrir(nombre) {
      return abrirWa("wa-sqlite-async.mjs", "IDBBatchAtomicVFS", `${nombre}-idb.db`);
    },
  },

  // -------------------------------------------------------------------------
  // PGlite (Postgres en WebAssembly)
  // -------------------------------------------------------------------------
  "pglite-idb": {
    descripcion: "PGlite 0.5.17 guardado en IndexedDB",
    aislar: false,
    pg: true,
    async abrir(nombre) {
      const { PGlite } = await import(`${NM}/@electric-sql/pglite/dist/index.js`);
      const db = await PGlite.create(`idb://${nombre}`);
      return envolverPg(db);
    },
  },
  "pglite-opfs": {
    descripcion: "PGlite 0.5.17 guardado en OPFS (opfs-ahp)",
    aislar: false,
    pg: true,
    async abrir(nombre) {
      const { PGlite } = await import(`${NM}/@electric-sql/pglite/dist/index.js`);
      const db = await PGlite.create(`opfs-ahp://${nombre}`);
      return envolverPg(db);
    },
  },
};

function aDolares(sql) {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

function envolverPg(db) {
  return {
    async exec(sql) {
      await db.exec(sql);
    },
    async all(sql, params = []) {
      const r = await db.query(aDolares(sql), params, { rowMode: "array" });
      return r.rows;
    },
    async run(sql, params = []) {
      await db.query(aDolares(sql), params);
    },
    async cerrar() {
      await db.close();
    },
  };
}

async function abrirWa(compilacion, claseVfs, archivo) {
  const base = `${NM}/@journeyapps/wa-sqlite`;
  const { default: Fabrica } = await import(`${base}/dist/${compilacion}`);
  const SQLite = await import(`${base}/src/sqlite-api.js`);
  const modulo = await Fabrica();
  const sqlite3 = SQLite.Factory(modulo);
  const { [claseVfs]: Vfs } = await import(`${base}/src/examples/${claseVfs}.js`);
  const vfs = await Vfs.create(`bench-${claseVfs}`, modulo);
  sqlite3.vfs_register(vfs, true);
  const db = await sqlite3.open_v2(archivo);
  const correr = async (sql, params) => {
    const filas = [];
    for await (const stmt of sqlite3.statements(db, sql)) {
      if (params && params.length) sqlite3.bind_collection(stmt, params);
      while ((await sqlite3.step(stmt)) === SQLite.SQLITE_ROW) filas.push(sqlite3.row(stmt));
    }
    return filas;
  };
  return {
    async exec(sql) {
      await sqlite3.exec(db, sql);
    },
    all: correr,
    async run(sql, params) {
      await correr(sql, params);
    },
    async cerrar() {
      await sqlite3.close(db);
    },
  };
}
