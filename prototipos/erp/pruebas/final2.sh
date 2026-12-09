#!/bin/bash
# Corrida final de los módulos propuestos: la tanda de escenas de cada ayudante, tal como la dejó.
# Cada escena pone su plan en «antes». Usa otros puertos que final.sh, así pueden correr a la vez.
cd "$(dirname "$0")"
: > final2.txt
unset ANTES
export PUERTO0=9480
l=""
for x in as au ba co ct fi ga ge in pe pl ta ux ay pv dv pr tp cx cl se yp sp cm sc; do
  [ -f $x/escenas.json ] && cp $x/escenas.json m-$x.json && l="$l m-$x.json"
done
set -- $l
while [ $# -gt 0 ]; do
  g="$1 $2 $3 $4 $5 $6"; shift 6 2>/dev/null || shift $#
  ./todas.sh $g >> final2.txt 2>&1
done
echo FIN >> final2.txt
