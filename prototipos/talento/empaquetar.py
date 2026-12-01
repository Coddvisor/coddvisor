#!/usr/bin/env python3
"""Arma una carpeta del prototipo de Talento que se puede subir sola a Cloudflare Pages.

El prototipo toma los colores (marca/colores.css), las medidas
(sistema/diseno/medidas.css), las letras (web/public/fuentes) y los logos
(marca/logo) de otras carpetas del repositorio. Esta herramienta los copia
junto al prototipo y cambia las rutas, para que la carpeta funcione sola.

Uso, desde la raíz del repositorio:
    python3 prototipos/talento/empaquetar.py

Deja la carpeta en prototipos/talento/dist/ (Git no la sube) y un archivo
talento-coddvisor.zip al lado, listo para arrastrar a Cloudflare Pages.
"""
import pathlib
import shutil

AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
SALIDA = AQUI / "dist"

# Lo que se copia de fuera del prototipo, y a dónde va dentro de la carpeta.
RECURSOS = {
    RAIZ / "marca/colores.css": "recursos/colores.css",
    RAIZ / "sistema/diseno/medidas.css": "recursos/medidas.css",
    RAIZ / "web/public/fuentes/space-grotesk-latin.woff2": "recursos/fuentes/space-grotesk-latin.woff2",
    RAIZ / "web/public/fuentes/space-mono-400-latin.woff2": "recursos/fuentes/space-mono-400-latin.woff2",
    RAIZ / "web/public/fuentes/space-mono-700-latin.woff2": "recursos/fuentes/space-mono-700-latin.woff2",
    RAIZ / "web/public/fuentes/LICENCIA.txt": "recursos/fuentes/LICENCIA.txt",
    RAIZ / "marca/logo/coddvisor-logotipo-horizontal.svg": "recursos/logo/coddvisor-logotipo-horizontal.svg",
    RAIZ / "marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg": "recursos/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg",
    RAIZ / "marca/logo/coddvisor-isotipo-fondo-oscuro.svg": "recursos/logo/coddvisor-isotipo-fondo-oscuro.svg",
    RAIZ / "marca/logo/favicon.svg": "recursos/logo/favicon.svg",
}

# Las rutas que cambian en los archivos del prototipo.
RUTAS = [
    ("../../marca/colores.css", "recursos/colores.css"),
    ("../../sistema/diseno/medidas.css", "recursos/medidas.css"),
    ("../../web/public/fuentes/", "recursos/fuentes/"),
    ("../../marca/logo/", "recursos/logo/"),
]

PROPIOS = ["index.html", "estilo.css", "fluido.css", "ritmo.css", "datos.js", "cargos.js", "almacen.js", "app.js", "fluido.js"]

# Que ningún buscador lo muestre: es un prototipo con datos de ejemplo.
CABECERAS = """/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
"""


def main():
    if SALIDA.exists():
        shutil.rmtree(SALIDA)
    SALIDA.mkdir()
    for origen, destino in RECURSOS.items():
        if not origen.exists():
            raise SystemExit(f"Falta {origen.relative_to(RAIZ)}: ¿está en la raíz del repositorio?")
        (SALIDA / destino).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(origen, SALIDA / destino)
    for nombre in PROPIOS:
        texto = (AQUI / nombre).read_text(encoding="utf-8")
        for viejo, nuevo in RUTAS:
            texto = texto.replace(viejo, nuevo)
        if "../../" in texto:
            raise SystemExit(f"{nombre} todavía pide un archivo de fuera del prototipo: agréguelo a RECURSOS.")
        (SALIDA / nombre).write_text(texto, encoding="utf-8")
    (SALIDA / "_headers").write_text(CABECERAS, encoding="utf-8")
    archivo = shutil.make_archive(str(AQUI / "talento-coddvisor"), "zip", SALIDA)
    print(f"Listo: {SALIDA.relative_to(RAIZ)}/ y {pathlib.Path(archivo).relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
