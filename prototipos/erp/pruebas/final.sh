#!/bin/bash
# Corrida final: todas las tandas, por grupos, con el servidor de pruebas 8766
cd "$(dirname "$0")"
: > final.txt
unset ANTES
./todas.sh plan.json o01.json ola1b.json todo.json ola1.json nav.json nav2.json gate.json >> final.txt 2>&1
./todas.sh gate2.json tri06.json int1.json vista.json vista-cel.json vista-osc.json fix1.json >> final.txt 2>&1
./todas.sh s-b1.json s-b2.json s-b3.json s-b4.json s-b5.json s-b7.json s-o2.json >> final.txt 2>&1
./todas.sh s-o2r.json s-o2r2.json s-o2n.json s-o2c.json s-o3a.json s-o3b.json s-c3cli.json >> final.txt 2>&1
./todas.sh s-c3com.json s-c3res.json s-c1.json s-fgpro.json s-pp.json s-gan2.json s-rol1.json s-rol2.json >> final.txt 2>&1
./todas.sh s-rol3.json rol-lc.json rol-lc-cel.json rol-dr.json rol-dr-cel.json rol-ct.json rol-ct-cel.json >> final.txt 2>&1
./todas.sh s-rol4.json mod.json ini.json nav3.json menu2.json >> final.txt 2>&1
export ANTES="C.E.negocioDatos.plan='p3'; C.guardar(); C.resolver(); return 1;"
./todas.sh p3-o4.json p3-c3imp.json p3-c3res.json p3-d1.json p3-fg.json >> final.txt 2>&1
echo FIN >> final.txt
