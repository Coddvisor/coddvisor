#!/bin/sh
# Corre un comando con la CPU limitada por cgroups v1 (freno del sistema operativo).
# Uso: comun/con-freno.sh <factor> <comando...>. factor 4 = 1/4 de un núcleo para
# TODO el navegador (página, Worker, GPU y red juntos). Hace falta porque el freno
# de DevTools no alcanza a los Workers. Periodo corto (10 ms) para no meter pausas
# largas en las latencias.
set -e
FACTOR="$1"; shift
G=/sys/fs/cgroup/cpu/bench-x$FACTOR
mkdir -p "$G"
echo 10000 > "$G/cpu.cfs_period_us"
echo $((10000 / FACTOR)) > "$G/cpu.cfs_quota_us"
echo $$ > "$G/cgroup.procs"
exec "$@"
