# Rediseño del sitio público: las tareas de la maqueta

Autor: FE
Fecha: 2026-12-10
Plan: `prototipos/sitio-rediseno/plan.md`

Cada tarea empieza por su prueba, que falla; después el código mínimo; después
ordenar. Un commit ordena o cambia lo que hace, nunca los dos. Cada tarea dice
qué criterio de la especificación cumple y cuándo está hecha. «Hecha» incluye
`npm run verificar` en `sistema/`.

- [x] **T1. El medidor en vivo.** Hecha el 10-dic-2026. Prueba:
      `sistema/herramientas/sitio-rediseno-medidor.test.mjs` abre una página de
      ejemplo con cifras conocidas por construcción (no depende del sitio, que
      cambia) y comprueba que `medir/medidor.js` cuenta bien los criterios 1 y
      3 a 14. `medir/portada-actual.mjs` mide la portada de hoy con el mismo
      medidor. Cifras de hoy, a 375 px, contra las de la especificación: anchos
      de corte 20 (20), alto 14 pantallas (14.1), animaciones de sombra,
      desenfoque o fondo 5 (5), sombras en reposo 22 (25), tamaños de letra 24
      (37), espacios 32 (40), esquinas 19 (15), duraciones 32 (23). Las que no
      coinciden vienen de otras mediciones, hechas con otros scripts fuera del
      repositorio: desde aquí, esta herramienta es la que mide la portada de
      hoy y la maqueta nueva, y las metas son las que valen. El medidor cuenta
      lo que se dibuja, aunque todavía no se haya revelado al bajar.
- [x] **T2. Las medidas compartidas.** Hecha el 10-dic-2026. Prueba:
      `sistema/herramientas/sitio-rediseno-medidas.test.mjs` falla si una
      medida compartida deja de valer lo mismo que en
      `prototipos/talento-rediseno/estilo.css`, si Talento la quita, o si una
      medida «solo del sitio» ya existe en Talento. Comprueba además la escala
      de espacios de EX-17 (diez, de 4 a 128 px), siete duraciones con nombre,
      cinco esquinas con nombre y que lo que responde a la persona no pase de
      200 ms. `medidas.css` tiene dos secciones: las compartidas y las del
      sitio (los espacios de 96 y 128 px, la píldora y el peso liviano de los
      títulos). No se comparte el peso de los títulos: los de Talento son de
      700 y los del sitio, de 400. `medidas.html` muestra todas las medidas, y
      `fuentes.css` trae las letras de la marca. Cumple los criterios 5, 6 y 11.
      Nota: el medidor ya no cuenta como espacio un margen `auto` que solo
      centra.
- [ ] **T3. La base de la maqueta.** Prueba: cabecera, menú (Rubros, Producto,
      Recursos y Nosotros), pie y barra de la maqueta, a 375, 768 y 1440 px, con
      un solo botón ámbar y sin choques con `colisiones.js`. Cumple los
      criterios 12, 14 y 18. Hecha cuando los cuatro moldes comparten esa base.
- [ ] **T4. La portada, sin el bucle.** Prueba: el título y el primer párrafo se
      ven completos en el primer pintado; la portada mide 9 pantallas o menos en
      celular; 8 tamaños de letra o menos; 0 señales de plantilla. Cumple los
      criterios 1, 2, 3, 4 y 19. Hecha cuando pasan a 375 y a 1080 px.
- [ ] **T5. El cierre de la noche.** Prueba: un solo bucle a la vista; se
      detiene fuera de la vista; con «menos movimiento» queda cuadrada en
      S/ 4,320.50; solo mueve forma y opacidad. Cumple los criterios 8, 9 y 10.
      Hecha cuando las tres pruebas pasan y el bucle se mide a 60 cuadros por
      segundo en la Mac.
- [ ] **T6. La herramienta gratis en la portada.** Prueba: la venta entre 1.18
      da el IGV con la tasa leída de un dato, y coincide con la herramienta del
      sitio en `web/`. Cumple el criterio 17 en cuanto a cálculo y textos.
      Hecha cuando el resultado es el mismo en la portada y en el molde de
      herramienta.
- [ ] **T7. Los otros tres moldes.** Prueba por molde, a los tres anchos: sin
      choques, sin señales de plantilla, con sus fuentes y fecha de revisión
      en la guía. Cumple los criterios 13, 17, 18 y 19. Hecha cuando los tres
      moldes pasan.
- [ ] **T8. Con el procesador más lento y en el teléfono.** Medir la fluidez en
      Chrome con el procesador 4 veces más lento y en el Android de gama baja.
      Cumple el criterio 15. Hecha cuando no hay cuadros largos; si los hay, se
      simplifica el bucle y se repite.
- [ ] **T9. La prueba con una persona sin contexto.** Las tres tareas de la
      especificación, en el Android de gama baja. Cumple el criterio 16. Hecha
      cuando la persona las hace sola; se anota lo que le costó.
- [ ] **T10. La excepción a EX-17, unida con la de la solicitud 332.** Traer
      `main` cuando la 332 esté unida y escribir un solo párrafo en
      `arquitectura/bases/04-experiencia.md`. Hecha cuando una sola excepción
      cubre la página de error y la vitrina, y los topes de la especificación
      están en ella.
- [ ] **T11. El cierre.** Traer `main`, correr `npm run verificar` en `sistema/` y
      `pnpm verificar` en la raíz, llenar la plantilla de la solicitud y abrirla
      desde GitHub. Hecha cuando las dos verificaciones pasan y la fundadora
      aprueba la maqueta. La une un administrador.
