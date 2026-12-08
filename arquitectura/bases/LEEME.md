# Las bases de Coddvisor

Ocho páginas que dicen cómo se construye el sistema hoy. Son el punto de
partida para toda persona y todo asistente que escriba en este repositorio, no
un límite: se escribieron con lo que se sabía en su momento, y si aparece una
forma mejor, se cambian.

El informe de arquitectura (`../reports/`) explica **por qué** se decidió cada
cosa, con sus fuentes. Estas páginas dicen **qué hacer**, en reglas que se
pueden revisar.

| Página | Qué responde |
|---|---|
| [00-constitucion.md](00-constitucion.md) | ¿Qué cumple toda especificación, plan y tarea, en una página? |
| [01-principios.md](01-principios.md) | ¿Con qué criterio se decide lo que no está escrito? |
| [02-base-de-datos.md](02-base-de-datos.md) | ¿Cómo se crea una tabla para que el sistema siempre pueda crecer? |
| [03-nada-fijo-en-el-codigo.md](03-nada-fijo-en-el-codigo.md) | ¿Dónde vive cada valor que puede variar? |
| [04-experiencia.md](04-experiencia.md) | ¿Cómo se ve y cómo habla el sistema para que lo entienda cualquiera? |
| [05-modulos.md](05-modulos.md) | ¿Qué es un módulo y dónde va cada cosa? |
| [06-antes-de-unir.md](06-antes-de-unir.md) | ¿Qué se revisa antes de aceptar un cambio? |
| [07-primer-alcance.md](07-primer-alcance.md) | ¿Qué se construye primero? |

## Cómo se hacen cumplir

Las reglas de la base de datos (BD-01 a BD-18), las del código (PU, FR, PL y PR),
las de los contratos (CT-01) y la guardia de valores fijos (VF-01 a VF-06) se
revisan solas en cada cambio:

```bash
cd sistema && npm run verificar
```

En el monorepo nuevo, `pnpm verificar` en la raíz revisa lo que ya existe allí.
Por ahora, la guardia de valores fijos (VF-01 a VF-06), como complementos de
Biome.

Lo que una máquina no puede juzgar está en la lista de `06-antes-de-unir.md`.

## Cómo se cambian

Una regla se cambia en la misma solicitud que trae la mejora: la descripción
dice qué regla cambia y por qué, y el documento, su revisión automática y su
prueba cambian juntos. La aprueba un administrador del repositorio, como toda
solicitud. Nunca se salta en silencio. El detalle está en
[06-antes-de-unir.md](06-antes-de-unir.md), también quién aprueba.
