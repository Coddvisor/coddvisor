#!/bin/bash
# Corre varias tandas de escenas a la vez, cada una con su Chrome y su puerto.
# Uso: ./todas.sh tanda1.json tanda2.json ...   (ANTES="..." se pasa a todas)
cd "$(dirname "$0")"; export SERVIDOR=${SERVIDOR:-8766}
puerto=${PUERTO0:-9350}
for t in "$@"; do
  n=$(basename "$t" .json)
  PUERTO=$puerto node capturar.mjs "$t" "cap-$n" > "sal-$n.txt" 2>&1 &
  puerto=$((puerto+1))
done
wait
for t in "$@"; do
  n=$(basename "$t" .json)
  python3 - "$n" <<'PY'
import json,sys
n=sys.argv[1]
try: d=json.load(open('cap-%s/informe.json'%n))
except Exception as ex: print(n, 'SIN INFORME', ex); sys.exit()
mal=[i for i in d if i['errores'] or i.get('fuera') or i.get('vacia') or (i.get('sinPagina') and 'no-existe' not in i['escena'] and 'noexiste' not in i['escena'])]
print('%-14s %3d escenas, %d con problemas' % (n, len(d), len(mal)))
for i in mal[:12]:
    print('    ', i['escena'], '|', ' || '.join(sorted(set(x.split('\n')[0][:120] for x in i['errores'])))[:260], '| fuera:', i.get('fuera'), '| SIN PÁGINA' if i.get('sinPagina') else '', '| VACÍA' if i.get('vacia') else '')
PY
done
