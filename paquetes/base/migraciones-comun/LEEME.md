# `migraciones-comun/`: llega a las dos bases

Lo que toda base necesita: la forma de toda tabla, los tipos de número, las monedas, el registro de los cambios aplicados, las funciones de las cuentas (`nucleo`, `identidad`, `portero`, `control` y las de los planes) y las filas de permisos, aunque nombren una acción del ERP. No nombra nada que solo usa una base, ni reemplaza `nucleo.rol_de_puertas`.
Antes de unirse se aplica en las bases de pruebas de las dos. Va después de lo último de las dos bases y queda en los dos sellos (`pnpm candado`).
La lista de qué es de quién está en `../destinos.ts`, y la explica la regla 6 de BD-15 en `arquitectura/bases/02-base-de-datos.md`.
