# Tareas: los errores de la base se traducen en un solo lugar

Autor: FA
Fecha: 2026-12-20

Cada tarea empieza por la prueba que falla. Un commit ordena o cambia lo que hace, nunca los dos.

- [x] T1 Ordenar: `alFallar` en `aplicaciones/servidor/src/al-fallar.ts` con lo que hace hoy (400 o 500); `app.ts` y `sistema.ts` dejan su copia. Va en su propio commit. Cumple: RNF-DIS-03.
  Hecho cuando: las pruebas de hoy siguen en verde y una prueba fija que los dos servidores responden igual ante un error de quien pide y ante uno del servidor. (hecha por FA, 2026-12-20)
- [x] T2 `seRepite` en `modulos/identidad/servidor/fallos-de-la-base.ts`, exportada por `servidor/publico.ts`, con la cadena de causas hasta 4 niveles. Cumple: RNF-DIS-03.
  Hecho cuando: P1 pasa con las tres formas del error y con los casos que no se repiten. (hecha por FA, 2026-12-20)
- [x] T3 `alFallar` responde 503 cuando `seRepite`, anota todo 5xx con `resumenDelFallo` y pone `no-store` en toda respuesta de error. Necesita: T1, T2. Cumple: RNF-DIS-03, EX-04.
  Hecho cuando: P2, P3 y P4 pasan, y toda prueba vieja que cambie de 500 a 503 queda nombrada en la solicitud. (hecha por FA, 2026-12-20)
- [x] T4 Prueba de pantalla: la clave del 503 se ve con su botón y pulsarlo vuelve a pedir. Necesita: T3. Cumple: EX-04.
  Hecho cuando: P6 pasa. (hecha por FA, 2026-12-20)
- [x] T5 Ordenar: identidad suelta los cinco códigos de `falloDeIdentidad`; `entrarAlUnico` y abrir negocio preguntan además `seRepite`. Va en su propio commit. Necesita: T3. Cumple: RNF-DIS-03.
  Hecho cuando: P5 pasa, los casos de los cinco códigos en `fallos-de-identidad.test.ts` esperan `null`, y las rutas de identidad siguen dando el mismo 503 por HTTP. (hecha por FA, 2026-12-20)
- [x] T6 Ordenar: tesorería suelta los cinco códigos y conserva CV055. Va en su propio commit. Necesita: T3. Cumple: RNF-DIS-03.
  Hecho cuando: `fallos-de-tesoreria.test.ts` espera `null` para los cinco códigos y 503 para CV055, y `medios-y-modulos.test.ts` sigue en verde. (hecha por FA, 2026-12-20)
- [x] T7 Empleo suelta los cinco códigos y Talento pasa a decir el texto de identidad. Cambian de clave `base-lenta.test.ts:65`, `carreras/guardar-a-la-vez.test.ts:27`, `carreras/tope-por-consulta.test.ts:179,252`, y `problema.test.ts:19-27` espera `null`. Las visitas siguen tragándose su 55P03. Necesita: T3. Cumple: RNF-DIS-03.
  Hecho cuando: esas pruebas pasan con la clave nueva y GET /api/talento/perfil sigue respondiendo 503. (hecha por FA, 2026-12-21)
- [x] T8 Prueba de carrera sobre la imagen real de Supabase: 57014 en GET /api/cuenta, y 57014 en el paso 4 de publicar con su repetición. Necesita: T7. Cumple: RNF-DIS-03.
  Hecho cuando: P7 pasa con postgres.js de verdad, no con PGlite, y queda un solo aviso publicado. (hecha por FA, 2026-12-21)
- [x] T9 Se retira `talento.errores.intente_de_nuevo` de `talento.json:161` con la skill `textos`, y se cierra el «queda pendiente» de `conexion.ts:40-49`. Necesita: T7, T8. Cumple: EX-04.
  Hecho cuando: `grep -rn talento.errores.intente_de_nuevo` no da nada fuera del catálogo antes de retirarla, la prueba del catálogo pasa, y ningún módulo traduce los cinco códigos a la clave común. (hecha por FA, 2026-12-20)
