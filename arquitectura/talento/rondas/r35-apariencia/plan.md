# Plan de R35 Apariencia

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Una tarjeta en «Mi cuenta» para ver Talento claro, oscuro o igual que el
dispositivo. La elección vive solo en el navegador. No hay tablas, rutas del
servidor, migraciones ni dependencias nuevas.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| La elección: su clave, sus tres valores, leerla, cambiarla y seguir a otra pestaña | `aplicaciones/talento/src/apariencia.ts` | RF-TAL-43 |
| El archivo que la aplica antes de pintar, y cómo llega al HTML | `aplicaciones/talento/src/antes-de-pintar.js`, `vite.config.ts` e `index.html` | RF-TAL-43 |
| La tarjeta «Apariencia» | `aplicaciones/talento/src/rutas/cuenta.tsx` | RF-TAL-43, EX-08, RF-TAL-19 |
| `Eleccion` avisa cuando se elige y muestra la elegida que se le dice | `paquetes/ui-web/src/Campos.tsx`, con su historia y su prueba | EX-08, EX-18 |
| Los textos de la tarjeta | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-43 |
| Las revisiones que miran el modo oscuro lo piden por la elección | `pruebas-e2e/revisar.ts`, `pruebas-e2e/recorrido.e2e.ts` y `herramientas/comparar.ts` | RF-TAL-19, EX-18 |
| La tarjeta en la maqueta aprobada | `prototipos/talento-rediseno/persona.js` | EX-08 |

## Decisiones

1. **Dónde se guarda.**
   - Se decidió: en el almacenamiento del navegador (`localStorage`), con la
     clave `coddvisor.talento.apariencia` y los valores `claro`, `oscuro` y
     `dispositivo`.
   - Se descartó: guardarla en la cuenta. Pediría una columna y una ruta, y no
     serviría a quien todavía no entró.
   - Se rompe si: alguien espera ver en su computadora lo que eligió en su
     celular. La tarjeta dice que se guarda en ese dispositivo.
2. **Cómo se aplica sin destello.**
   - Se decidió: el HTML llega con `data-tema="claro"`, y un archivo propio, muy
     pequeño, corre en la cabecera antes de pintar y lo cambia. Lo pone un
     complemento de `vite.config.ts`, con huella en el nombre, fuera de las
     marcas de la cabecera de un aviso compartido (RF-TAL-31).
   - Se descartó: escribir el programa dentro del HTML. La política de
     seguridad de la web lo bloquea, y no se afloja por esto. También, hacerlo
     al arrancar la web: se vería el otro color un instante.
   - Se rompe si: el archivo no llega. `main.tsx` aplica la elección al
     arrancar, y mientras tanto se ve claro.
3. **«Igual que mi dispositivo».**
   - Se decidió: quitar `data-tema`. Los estilos ya siguen solos al
     dispositivo.
   - Se descartó: escuchar el cambio desde el programa. Es repetir lo que el
     navegador hace.
   - Se rompe si: alguien vuelve a leer «sin atributo» como «nunca eligió». El
     valor guardado es el que manda, no el atributo.
4. **Las píldoras.**
   - Se decidió: usar las de `Eleccion` que trae la solicitud 660 de R12, y
     sumarles que avisen al elegir. La tarjeta espera a que esas píldoras estén
     en `main`; lo demás, no. Si la 660 se demora, sus píldoras van antes en su
     propia solicitud.
   - Se descartó: escribir aquí otra variante. Quedarían dos diseños del mismo
     control y un choque al unir.
   - Se rompe si: se publica «claro de fábrica» sin la tarjeta. Quien hoy ve
     oscuro no podría volver. Por eso el cambio de fábrica y la tarjeta salen en
     la misma solicitud.
5. **Las revisiones del modo oscuro.**
   - Se decidió: un ayudante pone el modo y comprueba que la página de verdad
     quedó en él.
   - Se descartó: dejar que emulen el dispositivo. Con claro de fábrica
     revisarían el claro dos veces, en verde, sin avisar.
   - Se rompe si: una prueba nueva vuelve a emular solo el dispositivo.

## Pruebas

Cada una nombra RF-TAL-43. Las de punta a punta van en
`aplicaciones/talento/pruebas-e2e/apariencia.e2e.ts`.

| Caso | Prueba |
|---|---|
| Nunca eligió, con el dispositivo en oscuro | Se ve claro y «Claro» está marcado |
| Elige «Oscuro» | Cambia al tocar; sigue al recargar, al ir a otra página y al salir |
| Nunca se ve clara antes de oscura | Con el programa principal retenido, la página ya está oscura |
| «Igual que mi dispositivo» | Cambia con el dispositivo, sin recargar |
| No viaja al servidor | Al elegir no sale ningún pedido, y ninguno posterior lleva el valor |
| Olvida sus datos | La elección sigue |
| El navegador no deja guardar | Cambia, y la tarjeta lo dice |
| Un valor que no es de la lista | Se ve claro |
| Teclado y accesibilidad | Se elige con las flechas; axe sin faltas en las tres |
| El cartel impreso | Sale claro con la página en oscuro (`paquetes/ui-web/pruebas-navegador/cartel.e2e.ts`) |

Además, una prueba de la web ya construida comprueba que el archivo de antes de
pintar va primero y fuera de las marcas, y una de unidad, que ese archivo y
`apariencia.ts` dicen la misma clave y los mismos valores.

## Riesgos

- **Dos pestañas a la vez:** gana la última elección. No se pierde ningún dato.
- **Sin internet:** Talento no abre sin red, igual que hoy. Elegir no necesita
  red.
- **El peso (RF-TAL-27):** el archivo suma unos 300 bytes y un pedido en la
  primera visita. El techo no se sube.
- **Quien hoy ve oscuro por su celular** lo verá claro al publicarse, hasta que
  elija.
- **Alguien que nunca usó un programa de gestión:** son tres palabras, y el
  cambio se ve al tocar.

## Qué no cambia

- La cabecera, el pie y las portadas siguen siempre oscuros.
- El CV en PDF: se escribe sin estilos de la web.
- Los colores y las medidas de `paquetes/tokens`.
- La política de seguridad y el repartidor de `sistema/`.
- El sistema, la comunidad, el sitio y la app.
- `MarcoDeEntrada`, que abre de noche en el sistema: Talento no lo usa.

## Skills y revisores

`implementar`, `sistema-de-diseno`, `pantalla`, `design-taste-frontend` y
`textos`. Lo revisa el subagente `revisor-de-pantallas`. No pide
`/revision-adversaria`: no toca dinero, tablas, permisos ni datos personales.
