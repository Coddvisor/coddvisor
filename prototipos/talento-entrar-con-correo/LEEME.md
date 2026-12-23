# Entrar a Talento con el correo: maqueta

La entrada de talento.coddvisor.com con dos caminos: Google, como hoy, o el
correo y un código de 6 números. Es la propuesta de la ronda R44
(`arquitectura/talento/rondas/r44-entrar-con-el-correo/especificacion.md`). FA dio
el visto bueno a este diseño el 23-dic-2026.

**No es el sistema ni se publica.** No hay servidor y no se envía ningún correo:
los controles de arriba deciden qué responde. El código que vale es `482913`.

## Cómo abrirla

Desde la raíz del repositorio, porque lee los colores, las medidas, los logos y
los estilos de la maqueta de Talento:

```bash
python3 -m http.server 8080
```

Y en el navegador: <http://localhost:8080/prototipos/talento-entrar-con-correo/>.
Los pasos son `#entrar`, `#codigo`, `#correo`, `#nombre` y `#listo`.

## Qué hay

| Archivo | Qué es |
|---|---|
| `index.html`, `app.js`, `estilo.css` | Las pantallas. La cabecera, la tarjeta, los campos y los botones son los de `../talento/` |
| `correo.html` | El correo, como se enviaría: en tablas y con los colores escritos, porque los programas de correo no leen hojas de estilo. Sigue la invitación de Coddvisor |

## Lo que se decidió al dibujarla

- **La idea, en una frase.** La misma tarjeta de siempre, con una segunda puerta
  que no pide contraseña.
- **Google va primero y el correo debajo.** Dentro de Facebook o Instagram es al
  revés, porque ahí Google no deja entrar.
- **El código es un solo campo,** con seis casillas dibujadas detrás: se pega
  entero y un lector de pantalla encuentra un campo, no seis.
- **El nombre se pregunta una vez,** al acertar el código y solo a quien no tenía
  cuenta: Google da el nombre y el correo no. (Paso sumado al aclarar la ronda, después
  del visto bueno al diseño.)
- **El correo no lleva botón.** El código se escribe donde se pidió. Un enlace
  abriría otro navegador y ahí la persona perdería el aviso que estaba viendo.

## Lo más débil

- En un celular bajo, el botón «Enviarme el código» queda al borde de la barra de
  abajo.
- El código correcto entra solo al sexto número: hay que ver con personas si el
  botón «Entrar» confunde.
- El correo se revisó en Chrome. Falta verlo en Gmail y en el correo del iPhone,
  en claro y en oscuro.
