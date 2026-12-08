# Talento: «Su próximo paso, con pruebas» (concepto)

Un prototipo corto para mirar y tocar el diseño que se decidió el 5-dic-2026:
la tarjeta de tres elementos, el aviso de seis bloques, el seguimiento como un
pedido en camino y el primer día. La decisión y su porqué están en
[arquitectura/talento/propuestas/talento-su-proximo-paso.md](../../arquitectura/talento/propuestas/talento-su-proximo-paso.md).

**No es el sistema ni se publica.** Vive aparte de `prototipos/talento/` para
no tocar lo que se despliega en `talento.coddvisor.com`. Los negocios y los
datos son inventados y nada se guarda. Cuando el diseño se apruebe, se lleva
al prototipo completo.

## Cómo abrirlo

Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
```

Y en el navegador, mejor en el modo celular:
<http://localhost:8080/prototipos/talento-proximo-paso/>

Arriba, «Probar casos» cambia los datos: con o sin perfil de la persona, con o
sin ascensos comprobados en el negocio, y el momento en que la eligen.

Las palabras siguen lo que decidió la fundadora el 6-dic-2026: la tarjeta dice
«Sea parte de {negocio}» y «Buscan {n} personas para el equipo.», el botón
principal es «Quiero postular», «Qué le piden» dice lo que la persona ya tiene
y lo que sigue, y cuando la eligen, «Usted quedó en {negocio}.»
