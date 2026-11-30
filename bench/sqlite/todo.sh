#!/bin/sh
# Corre la medición completa: sin freno y con freno 4x, 3 repeticiones (PGlite, 1).
set -e
cd "$(dirname "$0")/.."
RAPIDOS=sqlite-sahpool,sqlite-sahpool-wal,sqlite-opfs,sqlite-opfs-wl,sqlite-memoria,wa-sqlite-coopsync,wa-sqlite-idb,indexeddb-relaxed,indexeddb-strict
node sqlite/correr.mjs --etiqueta=x1 --rep=3 --motores=$RAPIDOS
node sqlite/correr.mjs --etiqueta=x1-pglite --rep=1 --motores=pglite-idb,pglite-opfs
comun/con-freno.sh 4 node sqlite/correr.mjs --etiqueta=x4 --rep=3 --motores=$RAPIDOS
comun/con-freno.sh 4 node sqlite/correr.mjs --etiqueta=x4-pglite --rep=1 --motores=pglite-idb,pglite-opfs
