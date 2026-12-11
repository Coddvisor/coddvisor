# Propuesta: el primer lanzamiento de Talento

Autor: una sesión de Claude Code, a pedido del equipo
Fecha: 2026-12-11
Aprobó: (pendiente; lo decide la fundadora)

## Para qué

Hoy hay diez planes abiertos a la vez entre Talento y el sistema, y se
planea más rápido de lo que se construye: el 11-dic-2026 entraron 65 tareas
nuevas y se terminaron 18. Esta propuesta separa, de todo lo planeado, lo que
hace falta para abrir Talento, en dos hitos, y lo que puede esperar. No
reemplaza «La lista para abrir» de [talento.md](talento.md): la ordena por
tareas y le pone camino.

Los números salen de las casillas de cada `tareas.md` en `main` el
11-dic-2026.

## Los dos hitos

1. **El ensayo cerrado.** Talento corre en su propia base, por el camino de
   producción, en la dirección provisional, y solo entran las cuentas
   invitadas. Ahí se hace el ensayo de salida con cinco dueños y cinco
   personas ([talento-ensayo-de-salida.md](talento-ensayo-de-salida.md)).
2. **Abrir al público.** Se cumple toda «La lista para abrir», se quita la
   lista de invitados y talento.coddvisor.com deja de mostrar el prototipo.

## Hito 1: el ensayo cerrado

### Lo que se construye (139 tareas planeadas, ninguna nueva)

| Ronda | Solicitudes | Tareas que faltan | Por qué es imprescindible |
|---|---|---|---|
| R10 Cimientos de la base | 3, 4 y 6 | 13 | La solicitud 4 de R9 migra la primera base real y espera estas tres |
| R9 La base de Talento | 2, 3, 4 y 5 | 40 | La cola en la base, el padrón de SUNAT real, Talento alojado y la comprobación (T48). Cubre HAB-01 (T45) y HAB-06 (T33 a T35 y T42) |
| R12 La web con el diseño aprobado | 1 a 7 | 86 | El ensayo mide si las personas entienden lo que se va a abrir. Ensayar con otro diseño obliga a repetirlo |

**Por decidir:** R12 antes del ensayo es una recomendación, no algo escrito.
Sin R12, el ensayo podría hacerse antes con la web de hoy, pero sus resultados
valdrían para un diseño que no se va a abrir.

### Lo que no es código (lo hace un administrador o la fundadora)

Esto es lo que más tarda y no depende de las sesiones. Conviene empezarlo
ya, a la par del código:

- **Lo legal (D1 y D3).** El abogado entrega el aviso de privacidad y el
  texto de consentimiento, y el banco de postulantes queda inscrito en el
  Registro Nacional de Protección de Datos Personales. Sin esto, el ensayo
  con personas reales no se hace.
- **Los pasos A1 a A7 del plan de R9**: crear el proyecto de la base de
  Talento (plan Pro, São Paulo, unos USD 10 al mes), la dirección
  provisional, el cliente de Google y las llaves, fuera del repositorio.
- **Quién atiende la cola del equipo**, con su segundo paso (D4).
- **Los participantes**: cinco dueños con RUC y cinco personas que buscan
  trabajo, y el aparato de referencia (RNF-POR-01).

## Hito 2: abrir al público

### Lo planeado (38 tareas)

| Ronda | Solicitudes | Tareas que faltan | Por qué |
|---|---|---|---|
| R8 Cerrar un aviso | 2 a 5 | 33 | Que quien postuló sepa cuándo y por qué se cerró el aviso. «La lista para abrir» no la nombra: **lo decide la fundadora**. Se recomienda que entre, porque deja a la persona sin respuesta si no |
| R10 Cimientos de la base | 5 y 7 | 5 | Lo vencido no pesa y lo que RF-TAL ya dice, con su prueba |

### Lo que falta planear (una ronda de apertura)

Estos puntos de «La lista para abrir» no están en ninguna ronda. Se propone
juntarlos en una sola ronda, la de apertura, con su especificación:

- Sacar Zod de la web real, para bajar a los 300 KiB de EX-20.
- El camino para que el dueño real de un RUC lo reclame si otro lo registró
  primero.
- La partición de `postulacion_vista`.
- La puerta `coddvisor-talento`.
- Decidir si las tablas de control con datos de un negocio llevan seguridad
  por fila o cambian de clase.
- El inventario completo de dónde quedan los datos de una persona.
- RNF-SEG-04: restaurar una copia y volver a olvidar después de restaurar.
- Quitar la lista de invitados y llevar talento.coddvisor.com al producto.

### Lo que no es código

- El ensayo de salida pasado: al menos 4 de 5 de cada lado.
- Lo que el abogado confirma de R3, R4, R5, R6 y R10 («La lista para
  abrir», «Lo legal»), RNF-PRI-02 con su ensayo de 48 horas y el protocolo
  de trata, y RNF-PRI-04 con su constancia.
- DMARC y el proveedor de WhatsApp o SMS para confirmar el celular.

## Lo que espera hasta después de abrir (60 tareas)

| Qué | Tareas | Por qué puede esperar |
|---|---|---|
| R13, solicitudes 2 a 4 (el contador, las cifras y las pantallas del panel) | 20 | La cola del equipo ya funciona con el rol de revisor de la solicitud 1. Las cifras sirven cuando haya visitas reales |
| R14, la Ficha RUC obligatoria | 21 | El padrón de SUNAT de R9 ya coteja el RUC. La ficha da un mes de plazo y puede llegar después. **Lo decide la fundadora** si la quiere desde el primer día |
| El acceso entre sistemas | 19 | Sirve cuando el sistema de gestión y Talento estén los dos al aire |

## El orden, en tres carriles a la par

| Carril | Qué | Orden |
|---|---|---|
| A. La base | R10 y R9 | R10 3, 4 y 6, una tras otra (cada una trae su migración). R9 2 y 3 avanzan a la par y se unen en orden de migraciones. Después R9 4 y 5. Por último R8 2 a 5 y R10 5 y 7 |
| B. La web | R12 | Sus ocho solicitudes, una por una, como pide su plan. Puede empezar hoy: no espera a la base |
| C. Lo de fuera | El abogado, el registro, el proyecto de la base, la cola y los participantes | Empezar ya. Es lo más largo y no lo acortan las sesiones |

Mientras dure el primer lanzamiento, se propone no abrir planes nuevos de
Talento salvo la ronda de apertura, y que las rondas de la tabla «Lo que
espera» no tomen sesiones.

## En números

| | Tareas que faltan |
|---|---|
| Hito 1, el ensayo cerrado | 139 |
| Hito 2, abrir (lo planeado) | 38, más la ronda de apertura por planear |
| **Total para abrir** | **177, más la ronda de apertura** |
| Espera hasta después de abrir | 60 |

De las 295 tareas que faltaban en todo el repositorio el 11-dic-2026, 177
son de este camino. Las 58 del sistema de gestión (la semana del negocio y
primeros pasos y avisos) son de otro producto y no entran en esta cuenta.

## Lo que decide la fundadora

- [ ] Los dos hitos y esta lista como el camino del primer lanzamiento.
- [ ] R12 antes del ensayo cerrado.
- [ ] R8 antes de abrir.
- [ ] R14 después de abrir.
- [ ] La ronda de apertura, con los ocho puntos que no tienen plan.
- [ ] No abrir planes nuevos de Talento hasta abrir, salvo la de apertura.
