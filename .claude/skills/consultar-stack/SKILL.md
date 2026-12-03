---
name: consultar-stack
description: Arma una página visual con el gráfico del stack completo de Coddvisor (app, web, núcleo compartido, sincronización, servidor, base, servicios y taller), cómo se conectan las partes, qué entra en cada fase y las decisiones abiertas. Úsela siempre que la persona escriba «Consultar stack» (con mayúsculas o minúsculas), o pida ver el stack, sus herramientas o su gráfico.
---

# Consultar stack

Arma `arquitectura/consultas/stack.html` y se la muestra a la persona.

## Pasos

1. **Revise que los datos estén al día.**

   ```bash
   node arquitectura/consultas/generar-stack.mjs --revisar
   ```

   Dice cuántos días tienen los datos y si hay zonas, fases o decisiones sueltas.

2. **Compare `arquitectura/consultas/stack.json` con la fuente.** La fuente es
   `arquitectura/research_notes/investigacion-del-stack-indice.md`: la
   sección 4 (el stack vigente) y la sección 5 (decisiones). Mire también las
   notas de `arquitectura/research_notes/` más nuevas que la fecha
   `actualizado` de `stack.json`. Si la nota no está en su copia, sigue en la
   rama de investigación hasta que entre a `main` en su propia solicitud:
   `git show origin/claude/brave-bohr-bha9ff:arquitectura/research_notes/investigacion-del-stack-indice.md`.
   - Si una herramienta, versión, fase o decisión cambió, actualice
     `stack.json` y su fecha `actualizado`.
   - Una herramienta nueva va en la zona donde vive, con «para» en una frase
     corta en español, su fase y, si depende de una decisión abierta, su
     `decision` (por ejemplo `P6`).
   - No agregue ni quite herramientas que la investigación no decidió. Si la
     fuente y `stack.json` no coinciden y no está claro cuál vale, pregunte.

3. **Genere la página.**

   ```bash
   node arquitectura/consultas/generar-stack.mjs
   ```

4. **Muéstrela.** Entregue `arquitectura/consultas/stack.html` a la persona
   para que la vea (en la app de escritorio, como archivo para ver en el
   panel). Si no hay forma de mostrarla, dé la ruta para abrirla en el
   navegador.

5. **Resuma en 3 a 5 líneas:** qué cambió desde la última vez y qué decisiones
   siguen abiertas.

## Lo que no hace

- No cambia el stack: solo lo muestra. Las decisiones las toma el fundador.
