---
name: revision-adversaria
description: Corre la revisión adversaria de Coddvisor sobre un cambio de riesgo con cuatro revisores que intentan romperlo y un verificador que descarta lo que no se reproduce. Se usa antes de marcar lista una solicitud con una tabla nueva, una migración, dinero, permisos, datos personales, sincronización o una ruta que escribe. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
argument-hint: "[rama o número de solicitud]"
---

# Revisión adversaria

Es la decisión 5 de `arquitectura/propuestas/desarrollo-aumentado.md`, ya
aprobada: como pedirle a cuatro auditores que intenten robar la caja antes de
abrir la tienda.

## Cuándo

En cada cambio de riesgo: tabla nueva, migración que no es solo un comentario,
dinero, permisos, datos personales, sincronización o una ruta que escribe. No
en todo cambio: cuesta entre 10 y 30 minutos.

## Pasos

1. Correr `/code-review` sobre el cambio y anotar lo que encuentra.
2. Lanzar en paralelo, cada uno en su propia copia de trabajo, a los cuatro
   revisores con el diff y la lista de archivos del cambio:
   - `revisor-estados-imposibles`
   - `revisor-reglas-del-proyecto`
   - `revisor-privacidad`
   - `revisor-concurrencia`
   Si el cambio toca la base, sumar `revisor-de-base`. Si toca pantallas,
   `revisor-de-pantallas`.
3. Cada revisor devuelve sus hallazgos, y cada hallazgo trae **una prueba que
   falla** y la orden para correrla. Lo que no trae prueba se anota como
   sospecha, no como hallazgo.
4. Pasar todos los hallazgos al `verificador`, que vuelve a correr cada prueba
   en una copia limpia y descarta lo que no se reproduce.
5. Lo confirmado se corrige en el cambio, y su prueba queda como prueba
   permanente.
6. En la descripción de la solicitud, la sección «Revisión adversaria» dice:
   cuántos hallazgos hubo por revisor, cuántos confirmó el verificador, cuáles
   se corrigieron y cuáles quedan como sospecha.

## Si se decide no correrla

La solicitud lo dice con su motivo (decisión 7). Que la máquina no juzgue el
motivo no lo vuelve opcional.
