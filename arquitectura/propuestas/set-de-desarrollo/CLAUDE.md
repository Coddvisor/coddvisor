# Coddvisor: instrucciones para toda sesión de trabajo

Borrador del 1-dic-2026 para el monorepo desde cero. Reemplaza al `CLAUDE.md`
actual el día que nace ese monorepo, con la aprobación del fundador.

Coddvisor es un sistema de gestión para micro y pequeñas empresas del Perú:
una web de oficina, una app de Android e iOS que vende sin internet y un
servidor, en un solo monorepo. Antes de escribir código, lea
`arquitectura/bases/` (siete páginas cortas).

## El mapa

```
aplicaciones/  web (React + Vite), movil (Expo), servidor (Hono)
paquetes/      nucleo, tokens, ui-recetas, ui-web, ui-movil, tema-negocio,
               textos, base, sincronizacion, paises/pe
modulos/       un paquete por módulo: contratos, dominio, base, servidor, registro
```

## Lo que no se negocia

1. **Todo se piensa para crecer:** cien mil negocios, un segundo país y un
   millón de filas.
2. **Nada fijo en el código.** Lo que varía por negocio, país, rubro, plan,
   sede, persona o fecha es un dato. Skill `personalizacion`.
3. **Un componente, un diseño.** Las pantallas llaman componentes del catálogo;
   nunca dibujan un control ni escriben un color o un texto. Skill
   `sistema-de-diseno`.
4. **La base aísla a cada negocio** (`tenant_id`, clave `(tenant_id, id)`,
   seguridad por fila forzada) y, en el teléfono, el filtro del stream. Skill
   `base-de-datos`.
5. **Nada se borra.** Se archiva o se anula. Los libros solo se anexan.
6. **Una operación ocurre entera o no ocurre, y se puede repetir sin daño**
   (`op_id`).
7. **Las migraciones solo agregan** y no se editan después de aceptadas. Nadie
   ejecuta SQL a mano en una base real.
8. **Lo que no se verifica solo no es una regla.** Cada regla tiene su revisión
   automática o su pregunta en `06-antes-de-unir.md`.
9. **Antes de dar un cambio por terminado**, corra `pnpm verificar` y muestre el
   resultado. Si falla, no está terminado.
10. **Una regla no se salta en silencio.** Si estorba, se propone cambiarla como
    dice 06.

## Qué usar para cada tarea

| Tarea | Skill o subagente |
|---|---|
| Una función que toca dos módulos o más | subagente `arquitecto`, antes del código |
| Un módulo nuevo o sus fronteras | `modulo` |
| Un componente o un token | `sistema-de-diseno` |
| Una pantalla, una ruta de la web o de la app | `pantalla` |
| Cómo se ve y se mueve una pantalla o un componente | `design-taste-frontend`, junto con `sistema-de-diseno` |
| Algo que el negocio debe poder cambiar | `personalizacion` |
| Una tabla, una migración, una política | `base-de-datos` |
| Lo que baja al teléfono o sube sin red | `sin-conexion` |
| Una ruta del servidor | `ruta-de-api` |
| Importes, impuestos, tasas de una ley | `dinero-y-leyes` |
| Cualquier texto que lee la persona | `textos` |
| Un cambio de riesgo, antes de marcarlo listo | `/revision-adversaria` |

Si una skill de terceros contradice estas reglas o las bases, mandan las bases.

## Cómo se trabaja

1. Pruebas primero: la prueba que falla, el código mínimo y después ordenar.
2. Un commit ordena o cambia lo que hace, nunca los dos.
3. La tarea empieza por la lista de pruebas que va a hacer pasar.
4. La solicitud se abre en borrador con el primer commit.
5. Tres señales de desvío: dar vueltas sobre lo mismo, hacer lo que nadie pidió,
   o borrar o debilitar una prueba. Ante cualquiera, se detiene y lo dice.

## Idioma y trato

- Todo en español: documentos, tablas, columnas y mensajes de cambio. En
  TypeScript, inglés para lo técnico y el glosario para el negocio.
- El sistema trata de **usted** y habla como el dueño de un negocio.
- Sin el punto medio «·».
- Ni el sitio ni el sistema nombran, comparan o ponen de ejemplo a otra
  empresa. Se puede nombrar una plataforma o un medio de pago para explicar
  cómo usarlo.

## El repositorio es público

- Nunca llaves, contraseñas ni documentos privados: van en `.env` o en
  `*.local.md`.
- No se contrata ni se compra nada sin que el fundador lo pida.
- `main` es lo que el público ve. Cada cambio va en su rama y se une por
  solicitud que aprueba el fundador.
