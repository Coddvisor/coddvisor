# Tareas: R29 El RUC dice la verdad

Autor: FA
Fecha: 2026-12-20

Estas tareas siguen el plan con la opción recomendada de cada duda. Esperan a
que el plan se apruebe y se una a `main`.

- [ ] T1 El puerto del RUC del país: normaliza y dice si pasa; la implementación
  del Perú con `esRucValido`, y el servidor la conecta. Cumple: RF-TAL-02,
  RF-TAL-38.
  Hecho cuando: las pruebas «"20 131312955" se limpia a once números»,
  «un dígito cambiado no pasa» y «un prefijo desconocido no pasa» pasan.
- [ ] T2 Abrir un negocio revisa el RUC con el puerto y responde 422 con el
  campo y su texto; la pantalla lo muestra junto al campo. Necesita: T1.
  Cumple: RF-TAL-02.
  Hecho cuando: la prueba «un RUC con el dígito mal no deja nada en la base y
  el error nombra el campo RUC» pasa, en la ruta y en la pantalla.
- [ ] T3 La regla del tope y el conteo dentro de `identidad.abrir_negocio`,
  con el candado por cuenta y su código de error. Cumple: RF-TAL-02.
  Hecho cuando: pasan «la cuarta apertura no deja nada», «dos aperturas a la
  vez con 2 negocios dejan una», «repetir el op_id no choca con el tope» y
  «las invitaciones no cuentan», sobre PostgreSQL.
- [ ] T4 La ruta y la pantalla dicen el tope con su texto. Necesita: T3.
  Cumple: RF-TAL-02.
  Hecho cuando: la prueba de la pantalla «llegado al tope, lee a quién
  escribir» pasa.
- [ ] T5 La corrección del RUC en la base: la función, su tabla de anotaciones
  y su olvido. Necesita: T3. Cumple: RF-TAL-02.
  Hecho cuando: pasan «la dueña principal corrige sin avisos enviados y queda
  la anotación», «con un aviso enviado no se corrige», «a un RUC con negocio
  responde CV095» y «corregir y publicar a la vez», sobre PostgreSQL.
- [ ] T6 La ruta de corregir, con el puerto, y «Corregir mi RUC» en Mi cuenta.
  Necesita: T1, T5. Cumple: RF-TAL-02.
  Hecho cuando: la prueba de la pantalla «la opción se ve sin avisos enviados
  y no se ve con uno» pasa.
- [ ] T7 Al publicar, el RUC que no existe tiene su texto y el enlace para
  corregir. Necesita: T6. Cumple: RF-TAL-04.
  Hecho cuando: la prueba «con un RUC que no está en el padrón, el texto dice
  que lo revise» pasa, en la ruta y en la pantalla.
- [ ] T8 La carga del padrón lee la razón social de los RUC de empresa con
  negocio y la escribe con sus dos puertas, sin persona natural y sin nada en
  sus mensajes. Cumple: RF-TAL-04.
  Hecho cuando: pasan «guarda la del RUC 20 y no la del RUC 10», «una línea
  con un "|" de más no guarda nada», «la puerta se niega con persona natural»
  y «los mensajes no llevan RUC ni nombre»; y la carga anota cuántas filas
  tiene el padrón de empresas, para la hipótesis de la decisión 4.
- [ ] T9 Lo publicado copia la razón social y la ficha la muestra debajo del
  nombre. Necesita: T8. Cumple: RF-TAL-04.
  Hecho cuando: la prueba «la ficha de una empresa muestra su razón social y
  la de una persona natural ningún nombre» pasa.
- [ ] T10 El caso del primer aviso de una empresa trae el RUC y la razón social,
  y aprobar espera a la razón social. Necesita: T8. Cumple: RF-TAL-06.
  Hecho cuando: pasan «el caso trae RUC y razón social» y «sin razón social,
  aprobar se niega y el panel dice por qué».
- [ ] T11 El campo «Razón social» pasa a «Nombre de su negocio». Cumple:
  RF-TAL-02.
  Hecho cuando: la prueba de la pantalla de registrar con su texto nuevo pasa.
- [ ] T12 La prueba de punta a punta: un RUC mal escrito, su error y su
  corrección, en la web real. Necesita: T2, T6, T11. Cumple: RF-TAL-02.
  Hecho cuando: la prueba que nombra RF-TAL-02 pasa en la web real.
