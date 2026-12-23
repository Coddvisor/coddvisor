# Tareas: R29 El RUC dice la verdad

Autor: FA
Fecha: 2026-12-20

Estas tareas siguen el plan, aprobado el 22-dic-2026 con la opción recomendada
de cada duda. Esperan a que el plan se una a `main`.

- [x] T1 El puerto del RUC del país: normaliza y dice si pasa; la implementación
  del Perú con `esRucValido`, y el servidor la conecta. Cumple: RF-TAL-02,
  RF-TAL-38.
  Hecho cuando: las pruebas «"20 131312955" se limpia a once números»,
  «un dígito cambiado no pasa» y «un prefijo desconocido no pasa» pasan. (hecha por FA, 2026-12-22)
- [x] T2 Abrir un negocio revisa el RUC con el puerto y responde 422 con el
  campo y su texto; la pantalla lo muestra junto al campo. Necesita: T1.
  Cumple: RF-TAL-02.
  Hecho cuando: la prueba «un RUC con el dígito mal no deja nada en la base y
  el error nombra el campo RUC» pasa, en la ruta y en la pantalla. (hecha por FA, 2026-12-22)
- [x] T3 La regla del tope y el conteo dentro de `identidad.abrir_negocio`,
  en read committed, con su propio candado por cuenta y su código de error.
  Cumple: RF-TAL-02.
  Hecho cuando: pasan «la cuarta apertura no deja nada», «dos aperturas a la
  vez con 2 negocios dejan una», «repetir el op_id no choca con el tope»,
  «las invitaciones no cuentan», «un negocio donde ya no es dueña principal
  no cuenta» y «en repeatable read se niega», sobre PostgreSQL. (hecha por FA, 2026-12-22)
- [x] T4 La ruta y la pantalla dicen el tope con su texto. Necesita: T3.
  Cumple: RF-TAL-02.
  Hecho cuando: la prueba de la pantalla «llegado al tope, lee a quién
  escribir» pasa. (hecha por FA, 2026-12-22)
- [x] T5 La corrección del RUC en la base: la función de identidad, la de
  empleo con el candado de publicaciones, la tabla de anotaciones, y publicar
  y anotar una consulta que no creen en una consulta anterior a la última
  corrección. Si R27 ya existe, cerrar sus pedidos abiertos. Cumple:
  RF-TAL-02.
  Hecho cuando: pasan «la dueña principal corrige sin avisos enviados y queda
  la anotación», «con un aviso enviado, aunque después se cerrara, no se
  corrige», «a un RUC con negocio responde CV095», «corregir y publicar a la
  vez» y «la consulta del RUC anterior no habilita publicar con el nuevo»,
  sobre PostgreSQL. (hecha por FA, 2026-12-22)
- [x] T6 La ruta de corregir, con el puerto, y «Corregir mi RUC» en Mi cuenta.
  Necesita: T1, T5. Cumple: RF-TAL-02.
  Hecho cuando: pasan la prueba de la ruta «un RUC mal escrito se rechaza igual
  que al abrir» y la de la pantalla «la opción se ve sin avisos enviados y no
  se ve con uno». (hecha por FA, 2026-12-22)
- [x] T7 Al publicar, el RUC que no existe tiene su texto y el enlace para
  corregir. Necesita: T6. Cumple: RF-TAL-04.
  Hecho cuando: la prueba «con un RUC que no está en el padrón, el texto dice
  que lo revise» pasa, en la ruta y en la pantalla. (hecha por FA, 2026-12-22)
- [x] T8 La carga del padrón pide antes de leer la lista de RUC de empresa con
  negocio, lee su razón social y la escribe con su hora de mirada, sin
  persona natural, solo si el RUC sigue siendo el del negocio, aunque los
  bloques no cambien, y sin nada en sus mensajes. Necesita: T5. Cumple:
  RF-TAL-04.
  Hecho cuando: pasan «guarda la del RUC 20 y no la del RUC 10», «la lista no
  trae ningún RUC de persona natural», «una línea con un "|" de más no guarda
  razón social y anota la mirada», «la puerta se niega con persona natural o
  sin consulta», «una corrección a la vez que la carga gana», «con los bloques
  sin cambios guarda la de un negocio nuevo» y «los mensajes no llevan RUC ni
  nombre»; y la carga anota cuántas filas tiene el padrón de empresas, para la
  hipótesis de la decisión 4. (hecha por FA, 2026-12-22)
- [x] T9 Lo publicado copia la razón social, la puerta de empleo la pone al
  día desde la carga y la ficha la muestra debajo del nombre. Necesita: T8.
  Cumple: RF-TAL-04.
  Hecho cuando: pasan «la ficha de una empresa muestra su razón social y la de
  una persona natural ningún nombre» y «la carga cambia la razón social y la
  ficha publicada la muestra cambiada». (hecha por FA, 2026-12-22)
- [x] T10 El caso del primer aviso de una empresa trae el RUC y la razón social,
  y aprobar espera a que la carga la mire. Necesita: T8. Cumple: RF-TAL-06.
  Hecho cuando: pasan «el caso trae RUC y razón social», «antes de la mirada,
  aprobar se niega y el panel dice por qué», «mirada y sin poder leerse, se
  aprueba mirando la consulta de la SUNAT» y «la lista de negocios sigue sin
  RUC ni razón social». (hecha por FA, 2026-12-22)
- [x] T11 El campo «Razón social» pasa a «Nombre de su negocio». Cumple:
  RF-TAL-02.
  Hecho cuando: la prueba de la pantalla de registrar con su texto nuevo pasa. (hecha por FA, 2026-12-22)
- [x] T12 La prueba de punta a punta: un RUC mal escrito, su error y su
  corrección, en la web real. Necesita: T2, T6, T11. Cumple: RF-TAL-02.
  Hecho cuando: la prueba que nombra RF-TAL-02 pasa en la web real. (hecha por FA, 2026-12-22)
