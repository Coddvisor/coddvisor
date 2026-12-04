# Coddvisor

Software de gestión para micro y pequeñas empresas del Perú: venta, caja,
inventario y planilla en un solo lugar.

El nombre une a Edgar F. Codd (el creador de las bases de datos relacionales)
con *advisor*: un sistema que ordena los datos del negocio y aconseja con ellos.

> Repositorio **público**: todo lo que se registra aquí lo puede leer
> cualquiera en internet, para siempre (también en el historial). No contiene
> llaves, contraseñas ni documentos privados del negocio, y nunca debe
> contenerlos.

## Qué hay en cada carpeta

| Carpeta         | Qué guarda                                      | Quién la usa                 |
|-----------------|-------------------------------------------------|------------------------------|
| `sistema/`      | El sistema de gestión: base de datos y código   | Equipo técnico               |
| `aplicaciones/`, `paquetes/`, `modulos/` | El monorepo nuevo, desde cero: la app, la web, el servidor y sus paquetes. Hoy en F0, los cimientos | Equipo técnico |
| `herramientas/` | Lo que debe tener su computadora y el control que lo revisa | Equipo técnico               |
| `arquitectura/` | Las bases del sistema, y la investigación detrás | Fundador y equipo técnico    |
| `docs/`         | Documentos de trabajo                           | Todo el equipo               |
| `marca/`        | Logos, colores, letras y guía de identidad      | Todo el equipo e imprentas   |

El sitio público de coddvisor.com vive en su propio repositorio,
[Coddvisor/web](https://github.com/Coddvisor/web), desde el 2-dic-2026. Unas
pocas pruebas del sistema comparan lo que este lee del sitio: se corren con una
copia suya en `web/` (`npm run traer-sitio` dentro de `sistema/`), que git
ignora.

`LEEME.md` tiene las notas internas de contexto (de dónde sale cada decisión).

**Antes de escribir una línea del sistema** se leen las siete páginas de
`arquitectura/bases/`: los principios, las reglas de la base de datos y la
regla de que nada que pueda variar se escribe fijo en el código. `CLAUDE.md`
las resume para los asistentes que trabajan en el repositorio.

## Antes de empezar en el monorepo nuevo

Su computadora necesita Node 26, pnpm, Git y Docker. Desde la versión 25,
Node ya no trae Corepack, que instala pnpm. Después, en la raíz:

```bash
npm install --global corepack
```

```bash
corepack enable
```

```bash
corepack install
```

```bash
pnpm install
```

`pnpm install` revisa primero su computadora y no instala nada si falta algo
obligatorio. La guía completa está en `herramientas/LEEME.md`. Qué es cada
herramienta del stack y para qué sirve: «Consultar stack»
(`arquitectura/consultas/stack.html`). Las skills, subagentes y reglas del set
de desarrollo: «Consultar Skills» (`arquitectura/consultas/skills.html`) y
`.claude/LEEME.md`.

## Cómo se trabaja

- **`main` es la vitrina.** Lo que está en `main` es lo aceptado, y lo que se
  publica del sistema sale de ahí. Nadie escribe directo en `main`.
- **Cada cambio va en su propia rama** (un borrador con nombre, por ejemplo
  `sistema/modulo-inventario` o `arquitectura/propuesta-precios`).
- **Todo cambio del sistema pasa una revisión automática** (`npm run verificar`
  dentro de `sistema/`): si incumple una regla de las bases, no se puede unir.
  El monorepo nuevo tiene la suya, `pnpm verificar` en la raíz, que GitHub corre
  en cada solicitud («Cimientos del monorepo»).
- **Se une a `main` solo cuando un administrador del repositorio lo aprueba**,
  mediante una solicitud de revisión (*pull request*) en GitHub. Puede ser
  también quien la abrió (`arquitectura/bases/06-antes-de-unir.md`, «Quién
  aprueba»).

## Lo que cuida este repositorio público

1. Nunca subir secretos: llaves, contraseñas, tokens. Van en archivos `.env`,
   que este repositorio ignora a propósito.
2. Nunca copiar aquí documentos privados del negocio (ofertas, cifras,
   contratos, datos de clientas). Las notas privadas van en `*.local.md`,
   que tampoco se suben.
3. Nada de gastos (planes, dominios, servicios) sin que lo pida un
   administrador del repositorio.
