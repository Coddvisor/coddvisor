#!/usr/bin/env python3
"""Arma una carpeta del prototipo de Talento que se puede subir sola a Cloudflare Pages.

El prototipo toma los colores (marca/colores.css), las medidas
(sistema/diseno/medidas.css), las letras (web/public/fuentes) y los logos
(marca/logo) de otras carpetas del repositorio. Esta herramienta los copia
junto al prototipo y cambia las rutas, para que la carpeta funcione sola.

Uso, desde la raíz del repositorio:
    python3 prototipos/talento/empaquetar.py

Deja la carpeta en prototipos/talento/dist/ (Git no la sube). La página lleva
su versión (el commit y la fecha) en el título de la pestaña, en una etiqueta
<meta> y en dist/version.txt, para ver qué está publicado.

El zip para subir a mano (talento-coddvisor-<commit>.zip) sale solo si se arma
desde main, sin cambios sin guardar y al día con GitHub. Así nadie sube por
error una versión vieja encima del trabajo de otra sesión (decidido el
1-dic-2026). Fuera de esas condiciones arma dist/ igual, para los armados
automáticos, pero no el zip, y dice por qué.
"""
import datetime
import pathlib
import shutil
import subprocess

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

# Lo que termina dentro de dist/: un cambio sin guardar aquí cambiaría lo publicado.
VIGILADOS = ["prototipos/talento", "marca", "sistema/diseno/medidas.css", "web/public/fuentes"]

PROPIOS = ["index.html", "estilo.css", "fluido.css", "ritmo.css", "datos.js", "cargos.js", "ubigeo.js", "almacen.js", "app.js", "fluido.js"]

# Que ningún buscador lo muestre: es un prototipo con datos de ejemplo.
CABECERAS = """/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
"""


def git(*argumentos):
    """Corre git en la raíz del repositorio. None si git no está o falla."""
    try:
        r = subprocess.run(["git", *argumentos], cwd=RAIZ, capture_output=True, text=True, check=False)
    except OSError:
        return None
    return r.stdout.strip() if r.returncode == 0 else None


def version():
    """El commit corto y la fecha de hoy, o «sin versión» si no hay git."""
    commit = git("rev-parse", "--short", "HEAD") or "sin versión"
    return commit, datetime.date.today().isoformat()


def por_que_no_hay_zip():
    """None si se puede armar el zip para subir a mano; si no, el motivo en palabras."""
    rama = git("rev-parse", "--abbrev-ref", "HEAD")
    if rama is None:
        return "no se pudo leer git"
    if rama != "main":
        return f"está en «{rama}», no en main. Para subir a mano: git switch main y git pull"
    if git("status", "--porcelain", "--", *VIGILADOS):
        return "hay cambios sin guardar en lo que se publica. Únalos a main por una solicitud"
    if git("fetch", "--quiet", "origin", "main") is None:
        return "no se pudo traer main de GitHub para comparar"
    if git("rev-parse", "HEAD") != git("rev-parse", "origin/main"):
        return "main no está al día con GitHub. Corra git pull"
    return None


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
    commit, fecha = version()
    (SALIDA / "version.txt").write_text(f"{commit} {fecha}\n", encoding="utf-8")
    pagina = SALIDA / "index.html"
    texto = pagina.read_text(encoding="utf-8")
    texto = texto.replace("(prototipo)</title>", f"(prototipo, versión {commit} del {fecha})</title>", 1)
    texto = texto.replace("<meta charset=\"utf-8\">", f"<meta charset=\"utf-8\">\n  <meta name=\"coddvisor-version\" content=\"{commit} {fecha}\">", 1)
    pagina.write_text(texto, encoding="utf-8")
    # Un zip viejo al lado no debe quedar a mano para subirlo por error.
    for viejo in AQUI.glob("talento-coddvisor*.zip"):
        viejo.unlink()
    motivo = por_que_no_hay_zip()
    if motivo:
        print(f"Listo: {SALIDA.relative_to(RAIZ)}/, versión {commit}. No armé el zip para subir a mano: {motivo}.")
        return
    archivo = shutil.make_archive(str(AQUI / f"talento-coddvisor-{commit}"), "zip", SALIDA)
    print(f"Listo: {SALIDA.relative_to(RAIZ)}/ y {pathlib.Path(archivo).relative_to(RAIZ)}, versión {commit}.")


if __name__ == "__main__":
    main()
