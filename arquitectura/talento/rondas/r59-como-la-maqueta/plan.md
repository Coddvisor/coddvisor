# R59 Las pantallas de quien busca trabajo, como la maqueta: el plan

Autor: FA
Fecha: 2026-12-30
Aprobó: FA, 2026-12-30

Va en cuatro solicitudes de código. FA ve cada pantalla junto a la maqueta antes de
unir. La S1 trae lo común; la S2, la ficha y postular; la S3, el Inicio y las entradas; la
S4, lo de la persona y la cabecera pegada. La S2 va antes que la S3, porque el aviso al
lado usa la pieza de la ficha.

## Lo que se construye

No hay tablas, migraciones, rutas del servidor ni datos nuevos. Ningún módulo pasa a usar
a otro.

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| El comparador abre la maqueta que manda, a 375 y 1440 px | `aplicaciones/talento/herramientas/comparar.ts` | RF-TAL-66 | S1 |
| La cabecera y el pie, de lado a lado; «Entrar» arriba en el celular | `paquetes/ui-web/src/Marco.tsx`, `paquetes/ui-recetas` | RF-TAL-66, EX-18, EX-33 | S1 |
| El pie: la frase, «Para negocios», «Privacidad» si existe y el libro, también en el CV | `Marco.tsx`, `src/rutas/raiz.tsx`, `src/cv/pagina.tsx`, `paginas-legales/complemento.ts` | RF-TAL-66, RF-TAL-19 | S1 |
| El encabezado con su bajada junta, el título de tarjeta, las píldoras y la medida de lectura de 560 px | `Encabezado.tsx`, `Composicion.tsx`, `paquetes/ui-recetas`, `paquetes/tokens` | EX-08, EX-17, EX-18 | S1 |
| La ficha clara, en una columna, con el sueldo grande y la barra «Quiero postular» | `src/piezas/aviso.tsx`, `src/rutas/trabajos.tsx`, `src/rutas-por-quien.ts`, `Etiquetas.tsx` | RF-TAL-66, RF-TAL-07, EX-10 | S2 |
| El panel de postular, con «Así le verá el negocio» primero y el botón ámbar | `src/piezas/aviso.tsx`, `src/piezas/ficha-de-la-persona.tsx` | RF-TAL-66, EX-10 | S2 |
| La tarjeta chica, con el sueldo primero | `TarjetaDeCifra.tsx`, `src/piezas/tarjeta-de-aviso.tsx` | RF-TAL-07, RF-TAL-66 | S3 |
| La lista con el aviso al lado | `src/rutas/inicio.tsx`, `src/enrutador.ts` | RF-TAL-66, RF-TAL-07 | S3 |
| La portada de quien busca trabajo, el saludo y «Así ve su postulación» | `inicio.tsx`, `src/piezas/asi-va-su-postulacion.tsx` (nueva), `LineaDeTiempo` | RF-TAL-66, EX-20 | S3 |
| Los tres pasos en «Para negocios», y Entrar | `src/rutas/para-negocios.tsx`, `src/piezas/tarjeta-de-entrada.tsx` | RF-TAL-66 | S3 |
| «Lo que sigue» en Mis postulaciones; Mi cuenta; los campos de Registre su negocio | `pantalla-de-mis-postulaciones.tsx`, `pantalla-de-cuenta.tsx`, `registro-de-negocio.tsx` | RF-TAL-66 | S4 |
| Las fechas en palabras, con las piezas de R43 (`diaEnPalabras`, `fechaEnPalabras`, `fraseEnPalabras`) | cada pantalla de `aplicaciones/talento/src` que escribe una | RF-TAL-66, EX-19 | S4 |
| La cabecera pegada arriba al bajar | `Marco.tsx` y lo que hoy se pega arriba, también en Postulantes | RF-TAL-66, EX-18 | S4 |
| Los textos | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-66, RF-TAL-19 | S1 a S4 |
| La lista de diferencias que quedan, y «Lo que se decidió en R59» | `arquitectura/modulos/empleo.md` | RF-TAL-66 | S4 |

## Decisiones

1. **Una sola pieza de aviso para su página y para el lado.**
   - Se decidió: la misma, en una columna; al lado cambia el nivel del título y suma «Ver
     el aviso completo».
   - Se descartó: dibujarla dos veces. El día que cambie una, la otra miente.
   - Se rompe si: las dos intentan abrir el panel al volver de entrar. Solo lo hace la
     página; una prueba lo vigila.
2. **La lista es la página madre y el aviso elegido va en la dirección.**
   - Se decidió: recuperar lo que R12 construyó y R36 quitó (`16c3a6e9`): cada toque suma
     un paso de «Atrás» sin mover la lista. El primero se abre solo, en la computadora y sin
     escribirlo en la dirección.
   - Se descartó: guardar el elegido en la memoria de la página, que rompe «Atrás».
   - Se rompe si: el primero se abre también en el celular: escondería la lista.
3. **La postulación más avanzada se calcula en la web.**
   - Se decidió: con la lista que ya entrega el servidor, y solo en la computadora.
     Entrevista aceptada, entrevista propuesta, le interesa y enviada, en ese orden.
   - Se descartó: una ruta nueva. La ronda no toca el servidor.
   - Se rompe si: la más avanzada no está entre las que trae la primera página. Saldría
     otra suya, nunca la de otra persona.
4. **Nada salta al llegar la cuenta.**
   - Se decidió: el saludo y la tarjeta tienen su lugar reservado desde el inicio, y la
     tarjeta queda en blanco hasta saber quién mira.
   - Se descartó: mostrar el ejemplo mientras tanto. Carlos vería una postulación que no es
     suya.
   - Se rompe si: un nombre largo baja a dos renglones a 320 px. El saludo usa solo el
     primer nombre y, si no cabe, se corta con puntos.
5. **«Enviar postulación» va en ámbar.**
   - Se decidió: solo ese panel. La barra del aviso se esconde mientras está abierto, así
     que sigue habiendo un solo ámbar (EX-10). Cambia la decisión 9 de R12.
   - Se descartó: permitirlo en todo panel. Los demás siguen sin ámbar, y su prueba también.
   - Se rompe si: la barra queda detrás del panel. La cuenta de ámbar lo frena.
6. **«Privacidad» sale en el pie solo si su página se armó.**
   - Se decidió: la compilación deja una marca en la página. Hoy no hay ninguna publicada,
     así que no saldrá hasta que el abogado la apruebe.
   - Se descartó: un texto que alguien prende a mano y puede olvidar.
   - Se rompe si: el enlace pasa por el enrutador, que diría que la página no existe.
7. **La cabecera se pega al final, en la S4.**
   - Se decidió: aparte, porque mueve todo lo que hoy se pega arriba.
   - Se descartó: ponerla en la S1, que obligaría a retocar pantallas de otras sesiones al
     empezar.
   - Se rompe si: tapa lo que se enfoca con el teclado o deja poco alto en un celular
     echado. La prueba lo mide a 320 px y con poco alto.
8. **Las fechas pasan a palabras todas juntas, en la S4.**
   - Se decidió: solo se cambia qué pieza escribe la fecha. Espera a que la solicitud de R43
     (#855) esté en `main`.
   - Se descartó: que cada sesión cambie las suyas. Talento tendría dos formas de escribir
     una fecha por semanas.
   - Se rompe si: una pantalla nueva usa la pieza de antes. Una prueba la frena.

## Pruebas

Cada una se escribe antes que su código y falla.

| Prueba | Cumple |
|---|---|
| `marco.e2e.ts` y `marco-en-todas-las-rutas.e2e.ts`: los bordes nuevos, «Entrar» arriba, el pie y, en la S4, la cabecera pegada en cada ruta | RF-TAL-66, EX-33 |
| `paginas-legales.e2e.ts`: el pie con la página de privacidad y sin ella | RF-TAL-66 |
| `cinco-pantallas.e2e.ts` y `avisos.e2e.ts`: la ficha clara con todo lo que ya tenía, y la barra sin tapar lo último | RF-TAL-66, RF-TAL-07, RF-TAL-17 |
| `postular-panel.e2e.ts`: un solo ámbar con el panel abierto | RF-TAL-66, EX-10 |
| `aviso-al-lado.e2e.ts`: los 12 casos de antes de R36, y los de página a página en el celular | RF-TAL-66, RF-TAL-07 |
| `tarjeta-de-aviso.test.tsx`: el sueldo primero, cuántas opciones más y nunca el negocio | RF-TAL-07, RF-TAL-66 |
| `inicio-de-quien-busca.e2e.ts` (nueva): el título, el saludo, la más avanzada, el ejemplo, y nada de lo que no existe | RF-TAL-66 |
| `portada-sin-esperar.e2e.ts`: nada salta. Sus medidas no se tocan | RF-TAL-07, EX-20 |
| `entrar.e2e.ts`: los tres pasos en «Para negocios» | RF-TAL-66 |
| 320 a 1440 px, la letra al doble, 48 px y axe, en claro y en oscuro, en cada pantalla | RF-TAL-66, EX-17, EX-18, RF-TAL-19 |
| `fechas-en-palabras.test.ts` (nueva): ninguna pantalla escribe una fecha sola en cifras, salvo las que llevan hora y los campos | RF-TAL-66, EX-19 |
| `peso.e2e.ts`: el mismo techo, 570 KiB. Medido el 30-dic-2026: 537 KiB, antes de R56 | EX-20 |

Las pruebas que hoy piden lo contrario (la portada para el negocio, dos columnas en la
ficha, tres opciones en la tarjeta) se reescriben con los mismos casos. Ninguna se borra
ni se debilita.

## Riesgos

- **Otras rondas tocan los mismos archivos.** R56 puso la campana en la cabecera y ya está
  en `main`: `Marco.tsx`, `raiz.tsx` y `menu.ts` parten de ahí. R47 toca Entrar; R31, el
  Inicio; R54, R57 y R58 suman piezas al aviso y a las postulaciones. La segunda en llegar
  trae `main`.
- **Lo común cambia pantallas de otras sesiones.** La S1 y la S4 traen capturas de Mi
  negocio, Mi perfil, Postulantes y Mis avisos, antes y después.
- **El «acepto» de un aviso no pasa a otro.** Con dos avisos seguidos al lado, cada uno
  empieza de cero. Lo mira `revisor-privacidad`.
- **Celular lento o sin internet.** La portada sale igual. Si el aviso no carga, lo dice al
  lado y la lista sigue. Si no cargan sus postulaciones, la tarjeta muestra el ejemplo.
- **Una persona sin ayuda.** Carlos dice cuánto paga un aviso y cómo postular sin
  preguntar; se prueba con alguien sin contexto técnico al cerrar la S3.
- **Miles de avisos.** La lista sigue pidiéndose por partes. Lo nuevo es una lectura
  pública más por visita, la del primer aviso.

## Qué no cambia

- El servidor, qué datos se envían al postular, el consentimiento y los cupos.
- El menú de cada lado, el sistema de gestión y su entrada.
- Mi negocio, Postulantes, Mis avisos, Inicio del negocio, Mi perfil y la entrada con
  correo, salvo por lo común y por cómo escriben sus fechas.
- El buscador, los filtros, guardar avisos, las fotos y el mapa, que siguen sin existir.

## Skills y revisores

`implementar`, `sistema-de-diseno`, `pantalla`, `design-taste-frontend`, `textos` y
`validar`. `revisor-de-pantallas` en cada solicitud. La S2 y la S3 pasan por
`/revision-adversaria`, porque tocan postular y qué ve cada quien.
