# Propuesta: la segunda pared, en GitHub

Estado: **propuesta para aprobar**, escrita el 12-dic-2026 a pedido de FE. No
cambia nada en GitHub: los pasos los da un administrador del repositorio, en el
orden de la sección 4. Es la decisión 1 de `desarrollo-aumentado.md` («dos
paredes»), cuya segunda pared quedó pendiente desde el 28-nov.

## En corto

- Hoy, **para GitHub, una sesión de Claude es la fundadora.** Lo comprobé el
  12-dic: `gh api user` responde `felipea92p-ux`, con permiso de administrador.
  La #401 y la #405 figuran abiertas y unidas por esa misma cuenta, aunque una
  la abrió una sesión.
- Por eso lo único que impide que una sesión una una solicitud es la primera
  pared (`.claude/hooks/pared-reglas.mjs`). Es una red, no un muro: lee órdenes
  de la terminal, y tres pasadas adversarias el mismo 12-dic encontraron formas
  de unir sin que la viera (se cerraron en la #401). Va a haber más.
- **Se propone que GitHub mismo lo impida**, con dos piezas:
  1. **Una cuenta de GitHub para las sesiones**, con permiso de escribir y sin
     administrar.
  2. **Una regla en `main`: solo un administrador la cambia, y solo uniendo
     una solicitud.** Lo dice `06-antes-de-unir.md` («una sesión no aprueba ni
     une»); con esta regla, lo hace cumplir GitHub.
- Costo en dinero: S/ 0. Una cuenta de máquina de GitHub es gratis.

## 1. Por qué así

| Pieza | Qué impide | Por qué hace falta |
|---|---|---|
| La cuenta de las sesiones | Nada, sola | Sin ella GitHub no distingue la sesión de la fundadora: cualquier regla que niegue a la sesión niega también a la fundadora |
| La regla de `main` | Que cualquiera que no sea administrador cambie `main`, también uniendo una solicitud | Con la cuenta de las sesiones sin permiso de administrar, la sesión puede abrir, describir y comentar, pero no unir |

La regla es «solo un administrador actualiza `main`», no «`main` exige una
aprobación». Con la aprobación obligatoria, que pedía la versión del 28-nov de
la decisión 1, una sesión podría unir su solicitud apenas un administrador la
aprobara, y la fundadora tendría que pedirle a otra persona que aprobara las
suyas, porque GitHub no deja aprobar la propia. Con «solo un administrador
actualiza `main`», quien aprueba sigue siendo quien une, como hoy, y la sesión
nunca une.

## 2. Qué cambia para quien trabaja

- **La fundadora y los administradores:** nada. Unen como hoy, desde la
  solicitud. Lo único nuevo: tampoco ellos pueden subir directo a `main`, ni
  siquiera desde la terminal. Hoy la protección clásica ya lo impide, porque
  exige una solicitud también a los administradores; la regla lo repite.
- **Las sesiones:** abren, describen y siguen sus solicitudes como desde la
  #401 y la #405, pero con la cuenta nueva. En GitHub se ve qué hizo una sesión
  y qué hizo una persona.
- **Lo que corre solo:** nada cambia. Los flujos de GitHub no suben a `main`
  (`rea-al-dia.yml` sube una rama y abre una solicitud), y las aprobaciones del
  entorno `base-real` siguen en manos de sus revisores de hoy. La sesión no
  pudo leer quiénes son: la nube no deja leer los entornos de GitHub.

## 3. Lo que decide quien aprueba

- [ ] **Hacer la segunda pared con las dos piezas.** Se recomienda sí. Si no
      responde, todo sigue como hoy y la única protección es la primera pared.
- [ ] **Una cuenta por persona del equipo que usa sesiones, o una para todos.**
      Se recomienda una por persona: GitHub permite una cuenta de máquina
      gratis por persona y la hace responsable de ella, y así cada sesión
      dice de quién es. Si no responde, una por persona.
- [ ] **Qué pasa con los otros repositorios de quien conecta la cuenta.** En
      la nube, la cuenta de GitHub de las sesiones es la que se conecta en
      claude.ai, y vale para **todas** las sesiones de esa persona, también las
      de otros repositorios (por ejemplo, los que no son de Coddvisor). Dos
      salidas: invitar la cuenta de las sesiones a esos repositorios, o dejar
      que esas sesiones sigan usando la cuenta personal desde la computadora.
      Se recomienda invitarla: es un paso por repositorio y deja la misma
      regla en todos. Si no responde, se invita solo a Coddvisor y los demás
      repositorios dejan de verse desde la nube hasta que se decida.

## 4. Los pasos, en orden

El orden importa: **la regla va antes que la cuenta.** Si la cuenta nueva
existiera sin la regla, con permiso de escribir podría unir, porque hoy `main`
no exige aprobaciones.

**Paso 1. La regla de `main`** (un administrador, en GitHub, unos minutos).

1. En el repositorio: *Settings*, *Rules*, *Rulesets*, *New ruleset*,
   *Import a ruleset*, y elija `arquitectura/propuestas/segunda-pared-regla-de-main.json`
   (bájelo antes desde la rama de esta solicitud).
2. Antes de guardar, revise que diga:
   - **Enforcement status:** *Active*.
   - **Bypass list:** solo *Repository admin*, con *For pull requests only*.
     En el archivo es el rol número 5; si GitHub muestra otro rol, cámbielo
     por *Repository admin* antes de guardar.
   - **Target branches:** *Default* (es `main`).
   - **Rules:** *Restrict updates*, *Restrict deletions* y *Block force
     pushes*.
3. Guarde. La protección clásica de `main` (las tres revisiones obligatorias)
   se queda como está: las dos se suman.

**Paso 2. Comprobar la regla, todavía con la cuenta de hoy.** Nada debería
cambiar: la fundadora es administradora y une desde la solicitud. Una la
próxima solicitud normal y confirme que se pudo.

**Paso 3. La cuenta de las sesiones** (cada persona que usa sesiones).

1. Cree una cuenta de GitHub nueva, con un correo suyo (por ejemplo, con
   `+sesiones` en el nombre del correo). Nombre sugerido: `<su-usuario>-sesiones`.
   Actívele la verificación en dos pasos.
2. Un administrador la invita a Coddvisor/coddvisor con el rol **Write**. No
   Maintain ni Admin. Si el repositorio es de la organización, como miembro
   o como colaborador externo, también con Write.
3. Que **no** sea revisora del entorno `base-real` (*Settings*,
   *Environments*, `base-real`, *Required reviewers*).

**Paso 4. Conectar las sesiones a la cuenta nueva.**

- **En la nube:** en claude.ai, desconecte su GitHub y conecte la cuenta de
  las sesiones (`https://claude.ai/connect-github`). Instale la aplicación de
  Claude en el repositorio si lo pide. Vea la decisión de los otros
  repositorios, arriba.
- **En su computadora** (la app de escritorio y la terminal): las sesiones
  usan la cuenta de la terminal de GitHub (`gh`) y la de git. Hay que darles
  la de las sesiones sin cambiar la suya. Esto **no se comprobó** (sección 7),
  y conviene hacerlo con una sesión acompañándolo.

**Paso 5. Comprobar la segunda pared** (con la cuenta de las sesiones).

1. Desde una sesión en la nube: `gh api user` debe responder la cuenta nueva.
2. Abra una solicitud de prueba en borrador desde la sesión. Debe abrirse.
3. Entre a GitHub con la cuenta de las sesiones, en una ventana privada, y
   abra esa solicitud: el botón de unir debe decir que la regla no lo deja.
4. Ciérrela sin unir y borre la rama.

**Paso 6. Escribirlo en las reglas.** Con la segunda pared andando, una
solicitud cambia `06-antes-de-unir.md` («Quién aprueba») y el `CLAUDE.md` para
decir que GitHub hace cumplir que solo un administrador une. Eso lo puede
hacer una sesión.

## 5. Lo que no cambia

- **La primera pared** sigue: niega lo que GitHub no ve (la base real desde la
  terminal, publicar en Cloudflare o Vercel, los conectores que escriben) y
  avisa antes, con un mensaje que dice el camino correcto.
- **Las revisiones obligatorias** de `main`, el entorno `base-real` con sus
  revisores, y quién aprueba (`06-antes-de-unir.md`).

## 6. Riesgos

- **Una cuenta más que cuidar.** Con verificación en dos pasos y sin llaves
  guardadas fuera de claude.ai y de la computadora de su dueño.
- **La regla bloquea a quien no es administrador.** Si mañana entra al equipo
  alguien con rol Write que debe unir, hay que darle Admin o sumarlo a la
  lista de excepciones. Hoy une solo un administrador, así que no cambia nada.
- **Un error en la regla** podría bloquear también a los administradores. Se
  ve en el paso 2, antes de conectar la cuenta nueva, y se arregla
  desactivando la regla (*Enforcement status: Disabled*).

## 7. Lo que no se comprobó

- **Los números del archivo de la regla.** El rol de administrador es el 5 en
  la API de GitHub, según lo que se sabe de ella; no se pudo leer de la
  documentación desde la sesión (la red no llega a docs.github.com). Por eso el
  paso 1 pide revisar la lista de excepciones antes de guardar.
- **Que la excepción del rol de administrador incluya a los dueños de la
  organización.** Debería, porque un dueño es administrador de todos sus
  repositorios; el paso 2 lo comprueba.
- **La cuenta de las sesiones en la computadora** (paso 4). Las sesiones
  locales usan `gh` y git de la computadora, con la cuenta de la fundadora.
  Darles otra cuenta sin cambiar la de ella pide una llave de la cuenta nueva
  solo para Claude Code. Cómo hacerlo bien se prueba en esa computadora, con
  la fundadora.
- Nada de esto se aplicó: la sesión no toca la protección de `main` (la
  primera pared lo niega, y es de un administrador).
