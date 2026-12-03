---
name: consultar-skills
description: Arma una página visual con todas las skills y subagentes del repositorio de Coddvisor y las candidatas de terceros, qué hace cada una y con cuáles se superpone. Úsela siempre que la persona escriba «Consultar Skills» (con mayúsculas o minúsculas), o pida ver, listar o comparar las skills, o decidir si agregar o quitar una.
---

# Consultar Skills

Arma `arquitectura/consultas/skills.html` y se la muestra a la persona. La página
sirve para decidir si una skill nueva se agrega sin más o si reemplaza a otra.

## Pasos

1. **Revise que el catálogo esté al día.**

   ```bash
   node arquitectura/consultas/generar-skills.mjs --revisar
   ```

   Lista las skills del repositorio sin ficha, las fichas sin skill y las
   superposiciones que nombran algo que no existe.

2. **Complete lo que falte** en `arquitectura/consultas/catalogo-skills.json`:
   - una skill propia nueva va en `fichas`, con su categoría, «breve» (una
     frase de hasta 20 palabras, en español), fase y con qué se superpone;
   - una skill de terceros investigada en esta sesión va en `candidatas`, con
     su repositorio, licencia, estrellas, fecha del último cambio, estado
     (`usar`, `usar-traducida`, `adaptar`, `referencia` o `no-usar`), nota y
     la nota de `arquitectura/research_notes/` donde se revisó (las de la
     investigación del stack siguen en la rama `claude/brave-bohr-bha9ff`
     hasta que entren a `main`);
   - si la persona decidió algo sobre una skill (traerla, descartarla,
     reemplazar otra), cambie su estado y diga en la nota quién lo decidió y
     cuándo. No cambie un estado por su cuenta.

   Las estrellas y la licencia se leen con `gh api repos/<dueño>/<repo>`. No
   instale ni ejecute ninguna skill de terceros para llenar el catálogo.

3. **Genere la página.**

   ```bash
   node arquitectura/consultas/generar-skills.mjs
   ```

4. **Muéstrela.** Entregue `arquitectura/consultas/skills.html` a la persona
   para que la vea (en la app de escritorio, como archivo para ver en el
   panel). Si no hay forma de mostrarla, dé la ruta para abrirla en el
   navegador.

5. **Resuma en 3 a 5 líneas:** cuántas hay por estado, las fichas que faltaban
   y cualquier superposición nueva que convenga mirar.

## Lo que no hace

- No instala, no borra ni activa skills: solo muestra el estado.
- No inventa datos: si algo no se pudo leer, la nota lo dice.
