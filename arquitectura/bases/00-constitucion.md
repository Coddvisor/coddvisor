# La constitución de Coddvisor

Autor: DR
Fecha: 2026-12-08

Toda especificación, plan y tarea la cumple. No crea reglas: resume las de
`CLAUDE.md`, las bases (01 a 07) y los requerimientos, y dice dónde vive cada
una y qué la hace cumplir. Talento suma la suya, al inicio de
`../talento/RF-TAL.md`.

1. **Requerimiento primero.** Toda especificación y toda prueba nombran el
   requerimiento o la regla que cumplen (RF-VEN-03, BD-01).
   Sale de: `../requerimientos/LEEME.md`; `../funciones/LEEME.md`, «Cumple».
   La hace cumplir: `pnpm funciones` y el informe por ola de `pnpm verificar`.
2. **Ningún código sin su plan en `main`.** Todo cambio de `aplicaciones/`,
   `paquetes/` o `modulos/` nombra su plan unido o una salida a la vista.
   Sale de: `../funciones/LEEME.md`, «El candado».
   La hace cumplir: el gancho y la revisión de GitHub «Plan antes del código».
3. **Pruebas primero.** Cada tarea empieza por la prueba que falla.
   Sale de: `CLAUDE.md`, monorepo nuevo.
   La hace cumplir: nadie (solo la salida «arreglo» pide una prueba).
4. **Un negocio no ve a otro.** Lo impide la base, con el negocio en cada
   clave y seguridad por fila forzada.
   Sale de: 01, principio 4; 02, «Aislamiento».
   La hace cumplir: las reglas BD de `npm run verificar`; el revisor de privacidad.
5. **Nada se borra y los libros solo se anexan.** Eliminar es cambiar el
   estado; un error se corrige con el movimiento inverso. Olvidar a una
   persona es vaciar sus datos y dejar la fila eliminada (en un libro, solo
   vaciarlos); solo las huellas vencidas y las cuentas del proveedor se borran.
   Sale de: 01, principio 5; 02, BD-10 y BD-18.
   La hace cumplir: BD-10 y BD-18 en `npm run verificar`, y BD-15 para lo que
   puede hacer una migración de olvido.
6. **Una operación ocurre entera y se puede repetir sin daño.** Va en una
   transacción, y aplicarla dos veces da lo mismo que una.
   Sale de: 01, principios 6 y 7.
   La hace cumplir: 06-antes-de-unir.md, «Datos».
7. **Nada fijo en el código.** Lo que varía por negocio, país, rubro, plan,
   fecha o marca es un dato.
   Sale de: 03; 01, principio 2.
   La hace cumplir: la guardia de valores fijos (VF-01 a VF-06), en los dos lugares;
   VF-07 y VF-08 (los decimales de una moneda, PL-04), en el monorepo nuevo.
8. **Módulos con fronteras.** Cada módulo toca solo sus tablas y habla con
   los demás por su puerta. La excepción son sus filas de fábrica: su
   migración las siembra en los catálogos de `configuracion` y de
   `identidad`. Cada tabla vive en la base de su producto, y la carpeta de
   su migración dice a qué base llega.
   Sale de: 05; 02, BD-15, regla 6.
   La hace cumplir: las reglas FR y PU de `npm run verificar`; la prueba de
   fronteras del monorepo; la lista de destinos (`paquetes/base/destinos.ts`)
   y los sellos de cada base, en `pnpm verificar`. (Cambio del 20-dic-2026:
   antes no decía en qué base vive cada tabla.)
9. **Lo entiende cualquiera.** El sistema habla de usted, en español, sin
   jerga, y cada control sale de un solo componente.
   Sale de: 04; `CLAUDE.md`, «Idioma y trato».
   La hace cumplir: las pruebas de páginas de `sistema/` (EX-02, EX-10, EX-17
   a EX-21); en el monorepo, el revisor de pantallas.
10. **El teléfono modesto, sin internet.** Vender no depende de la red, y
    cada pantalla cabe en su peso.
    Sale de: 01, principio 9; 04, «Qué tan rápido».
    La hace cumplir: EX-20, para el peso; 06-antes-de-unir.md, para sin red.
11. **Las protecciones se cumplen mientras existan.** Las llaves van fuera del
    repositorio, las migraciones solo agregan, nadie ejecuta SQL a mano en una
    base real y solo un administrador une.
    Sale de: `CLAUDE.md`; 02, BD-15; 06, «Quién aprueba».
    La hace cumplir: los sellos de migraciones, uno por base (CT-01), la pared
    de `.claude/` y la protección de `main`.
12. **Una regla se cambia a la vista.** Ninguna es intocable: se cambia en
    una solicitud que trae su documento, su revisión y su prueba.
    Sale de: 06, «Cuándo se cambia una regla»; 01, principio 10.
    La hace cumplir: 06-antes-de-unir.md, «Las reglas».
