# CODDVISOR — reglas de integración de personajes

**Estado:** versión vectorizada preliminar para validación visual. Los archivos son SVG autónomos compuestos por trazados, no imágenes raster incrustadas. Se obtuvieron mediante calco multicolor de las láminas V2; no son originales anatómicos reconstruidos con capas semánticas ni un rig de animación.

## Instrucciones obligatorias para Claude

1. Importar exclusivamente los SVG de este paquete, sin redibujar, regenerar, reinterpretar, recolorear ni deformar.
2. Mantener la relación de aspecto. Usar `object-fit: contain` y no recortar cabello, calzado o accesorios.
3. Centralizar el acceso por personaje y variante; no duplicar activos. `characters.json` contiene rutas y descripciones.
4. Para grupos usar `team-lineup.svg`. Las vistas individuales tienen lienzo normalizado; no deducir estaturas por altura de archivo. Las proporciones objetivo son Daniel 100/100, Felipe 96/114, Diego 96/114 y Fernanda 90/100 (altura/ancho de hombros). Los anchos son objetivos, no medidas exactas garantizadas del calco.
5. Busto = expresión habitual; happy = alegre. No fabricar expresiones ni poses adicionales. Para mascota, head y happy-head son las variantes de cabeza; front y happy son cuerpo completo.
6. El fondo exterior es transparente; los círculos de los bustos son intencionales. Probar legibilidad sobre fondos claros/oscuros. No cambiar los colores de las ilustraciones con filtros CSS.
7. Para iconos pequeños, partir de 24 px (paso), 40 px (resumen), 64 px (nota). Si la identidad se pierde por tamaño, utilizar un tamaño mayor.
8. Usar `<img>` con `alt` significativo o vacío si es decorativo. No insertar SVG inline repetidos sin renombrar IDs internos (clipPath).
9. No usar el PDF como imagen en la interfaz. Es referencia visual; los SVG son los activos de implementación.
10. Si falta una variante, notificarlo; cualquier cambio permanente requiere revisión de diseño. No autorizar rediseños por iniciativa del agente.

## Limitaciones de esta entrega

- Los vectores se aproximan a las láminas revisadas y pueden presentar ligeras diferencias en contornos, detalles y colores. No están separados por cabello, brazos, ropa u otras piezas anatómicas: las capas se organizan por regiones cromáticas.
- No usar como rig para Lottie o animación articulada. Requiere reconstrucción manual y revisión de diseño para tal fin.
- Validar los personajes con sus referentes antes de aprobarlos como maestros definitivos.
