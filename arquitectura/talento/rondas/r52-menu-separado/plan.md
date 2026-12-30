# R52 El menú de cada lado, sin mezclarlos: el plan

Autor: FA
Fecha: 2026-12-28
Aprobó: FA, 2026-12-28

Va en una sola solicitud de código. No toca la base, el servidor ni la app.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| El lado de quien mira, y las filas del menú de la cuenta de cada lado. Salen `otrosLados` del negocio y de la persona | `aplicaciones/talento/src/menu.ts` | RF-TAL-59, EX-22, EX-26 |
| El lado elegido, por pestaña del navegador y atado a la cuenta | `aplicaciones/talento/src/lado-elegido.ts` (nuevo) | RF-TAL-59 |
| La raíz arma el menú, el logo lleva al inicio del lado, y los dos «Salir» (el del menú y el de Mi cuenta) olvidan lo elegido | `src/rutas/raiz.tsx`, `pantalla-de-cuenta.tsx` | RF-TAL-59, RF-TAL-19, EX-20 |
| Cada ruta dice si es de un lado o vale para los dos | `staticData` de `inicio`, `trabajos`, `para-negocios`, `cuenta` y las demás de `src/rutas/` | RF-TAL-59, EX-26 |
| Mi cuenta de cada lado y su fila provisional | `src/rutas/pantalla-de-cuenta.tsx` | RF-TAL-59, EX-22 |
| El panel va después de la cabecera, no dentro: toma los colores de la página, con el ancho mínimo y la sombra de la maqueta | `paquetes/ui-web/src/Menu.tsx`, `Marco.tsx`, la receta `menu` y sus historias | RF-TAL-59, EX-08, EX-18 |
| El ícono del engranaje | `paquetes/ui-web/src/Iconos.tsx` | EX-08, EX-18 |
| La maqueta en oscuro, con su panel legible | `prototipos/talento/estilo.css` | EX-08 |
| La maqueta del rediseño, con las filas que hoy se abren | `prototipos/talento-rediseno/nucleo.js` | EX-08, EX-22 |
| «Lo que se decidió en R52» | `arquitectura/modulos/empleo.md` | todos |

Los textos ya existen: «Su equipo», «Buscar trabajo», «Ir a mi negocio». Se suma
uno: la bajada de Mi cuenta para quien tiene negocio y está del otro lado, porque
la de hoy nombra «su negocio» y esa tarjeta no sale ahí.

## Decisiones

1. **El lado es de la persona, no de cada página.**
   - Se decidió: con negocio, el lado es el del negocio. Solo tres cosas lo pasan
     al otro: «Buscar trabajo» (la fila de Mi cuenta y la del menú del equipo de
     Coddvisor), Mi perfil y Mis postulaciones. Una página del negocio lo devuelve,
     también con «Atrás». Quien no tiene negocio no elige nada: así, al registrar
     uno, queda del lado del negocio. La portada, un aviso público, «Para negocios» y las
     páginas sin lado conservan el que había.
   - Se descartó: que la página decida, como en R12. Tocar el logo o «Cómo lo
     ven» sacaba a la dueña de su negocio sin avisarle.
   - Se rompe si: alguien con negocio busca trabajo a menudo. Cada pestaña nueva
     abre en su negocio. Dura hasta la ronda de las cuentas.
2. **Lo elegido vive en la pestaña del navegador.**
   - Se decidió: `sessionStorage`, con el número de la cuenta que eligió. Sigue al
     recargar; una pestaña nueva empieza en el negocio. Si el navegador no deja
     guardar, dura hasta recargar.
   - Se descartó: llevarlo en la dirección, porque cada enlace a Mi cuenta tendría
     que repetirlo; y guardarlo en el servidor, una tabla para algo provisional.
   - Se rompe si: entra otra cuenta en la misma pestaña. Por eso va el número: el
     de otra no vale.
3. **El botón queda en la cabecera y el panel va justo después de ella.**
   - Se decidió: el catálogo separa las dos piezas del menú, y el Marco pone el
     panel como hermano de la cabecera, fuera del bloque oscuro. Así toma los
     colores de la página. Siguen unidos por `aria-controls` y `popovertarget`. El
     botón es lo último de la cabecera, así que Tab llega al panel sin ayuda.
   - Se descartó: un portal de React, que no se puede dibujar en el servidor y
     dejaría sin efecto las pruebas que miran el HTML. Y un bloque `data-tema="claro"` dentro del oscuro. La hoja no lo
     tiene, sumaría todos los colores otra vez y lo dejaría blanco en la página
     oscura.
   - Se rompe si: el navegador no conoce `popover` (antes de 2023). Ahí el panel
     va fijo y se ubica con el programa, como ya se hace dentro de una tabla. Lo
     que se toca y el foco se miran en el botón y en el panel: si no, tocar una
     fila cerraría el panel antes de abrirla.
4. **«Su equipo» conserva su nombre.**
   - Se decidió: la maqueta dice «Equipo», pero la fila se llama como su título
     (EX-22).
   - Se descartó: renombrar la pantalla, que toca otros textos y nadie lo pidió.
   - Se rompe si: no aplica.
5. **R46 y R51 suman su fila en la misma lista.**
   - Se decidió: `menu.ts` queda con una lista por lado. R46 suma «Mi negocio»
     arriba de «Su equipo»; R51 suma «Inicio» a las pestañas y cambia en un solo
     lugar a dónde llevan el logo y «Ir a mi negocio».
   - Se descartó: esperar a que se unan. Este cambio no depende de ellas.
   - Se rompe si: se unen a la vez. La segunda trae `main` y vuelve a correr
     `menu.test.ts`.

## Pruebas

Cada una se escribe antes que su código y falla.

| Prueba | Cumple |
|---|---|
| `menu.test.ts`: las filas exactas del menú de la cuenta de la dueña, la encargada, la persona, el equipo y la visita | RF-TAL-59, EX-22 |
| `menu.test.ts`: con negocio, cada ruta del enrutador da el lado que toca, sin haber elegido y habiendo elegido buscar trabajo; el equipo de Coddvisor con negocio pasa a buscar trabajo | RF-TAL-59, EX-26 |
| `menu.test.ts`: ninguna página sale a la vez en las pestañas y en el menú de la cuenta | EX-22 |
| `lado-elegido.test.ts`: sigue al recargar, no vale para otra cuenta, se olvida al salir y aguanta un navegador que no deja guardar | RF-TAL-59 |
| `marco-sin-fugas.test.ts`: con el acceso cortado, nada del negocio en el menú | RF-TAL-59 |
| Componentes: el panel queda fuera del bloque oscuro; sin `popover`, tocar una fila la abre, tocar fuera cierra y Tab entra | RF-TAL-59, EX-18 |
| `marco.e2e.ts`: Mi cuenta desde Mis avisos conserva el menú, también al recargar; la fila pasa al otro lado y vuelve; quien no tiene negocio no la ve; quien abrió Mi perfil y después registra su negocio queda en el negocio | RF-TAL-59 |
| `marco.e2e.ts`: el logo y «Cómo lo ven» no sacan a la dueña de su lado | RF-TAL-59 |
| `marco.e2e.ts`: el fondo del panel es el de la página, en claro y en oscuro, a 375 y a 1280 px; con el teclado, Tab entra y Escape devuelve el foco; axe sin faltas | EX-08, EX-18 |
| `marco.e2e.ts`: en Su equipo, el celular marca la cuenta | EX-26 |
| `portada-sin-esperar.e2e.ts`: la portada se ve igual de pronto, y a la dueña no le ofrece «Entrar» | EX-20 |

Hay pruebas que dicen lo contrario de lo que FA decidió. Se reescriben con la regla
nueva, no se borran:

- `menu.test.ts`: «Su equipo» como pestaña y marcada; el menú de la dueña en una
  página de quien busca trabajo; el paso al otro lado; y los sitios de la barra al
  llegar la cuenta, que para la dueña pasan de tres a dos.
- `marco.e2e.ts`: Mi cuenta con el menú de quien busca trabajo, «Su equipo»
  marcada, el paso al otro lado y las tres pestañas de la dueña con letra grande.

## Riesgos

- **Quien tiene las dos cosas no encuentra su perfil.** La fila de Mi cuenta dice
  «Buscar trabajo», y los enlaces a sus postulaciones siguen abriendo.
- **En la portada, a la dueña le cambia el menú al llegar su cuenta.** Antes de
  saber quién mira solo se ve «Avisos»; después, «Mis avisos». El contenido no se
  mueve; la barra del celular pasa de tres sitios a dos, una vez. Es una excepción a
  la vista de «nada salta» (EX-20), solo para quien tiene negocio, y termina cuando
  R51 sume «Inicio». Se descartó guardar un sitio vacío en la barra.
- **La barra del celular queda con dos pestañas,** Mis avisos y Cuenta, hasta que
  R51 sume «Inicio».
- **Dos personas a la vez y sin internet.** No aplica: nada se guarda en el
  servidor. Si la cuenta no responde, se ve el menú de la visita, como hoy.
- **El menú también lo usan las filas de las tablas.** Sus pruebas vuelven a
  correr: el cambio de sitio es solo del Marco.

## Qué no cambia

- Quién puede ver o hacer qué: lo decide el servidor. Esto solo ordena el menú.
- El menú de la visita y el del equipo de Coddvisor, que conserva sus dos pasos.
- Las direcciones de las páginas, y a dónde se llega después de entrar.
- Postular con una cuenta que tiene negocio: sigue pudiendo, hasta la ronda de
  las cuentas.

## Skills y revisores

`implementar`, `pantalla`, `sistema-de-diseno`, `design-taste-frontend` y
`textos`; al terminar, `revisor-de-pantallas` y `revisor-reglas-del-proyecto`. No
pide `/revision-adversaria`: no hay tablas, permisos, dinero ni datos personales
nuevos. No se llamó al subagente `arquitecto`: toca una sola aplicación y el
catálogo, ningún módulo.
