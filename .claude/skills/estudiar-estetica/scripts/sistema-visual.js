// El sistema visual de la página abierta: variables CSS, tipografía, colores,
// espaciados, radios, sombras, cortes de pantalla y fuentes cargadas.
// Se pasa entero a la herramienta de JavaScript del navegador y devuelve un
// objeto. Solo lee: no cambia la página.
(async () => {
  const MAX_ELEMENTOS = 4000;
  const TOP = 25;
  const corto = (t, n = 160) => (typeof t === 'string' && t.length > n ? `${t.slice(0, n)}…` : t);
  const contar = (mapa, clave) => { if (clave) mapa.set(clave, (mapa.get(clave) || 0) + 1); };
  const ranking = (mapa, n = TOP) => [...mapa].sort((a, b) => b[1] - a[1]).slice(0, n).map(([valor, veces]) => ({ valor, veces }));

  // Reglas de las hojas de estilo, también dentro de @media, @supports y @layer.
  const reglas = [];
  let hojasCerradas = 0;
  const recorrer = (lista, contexto) => {
    for (const r of lista) {
      if (r.styleSheet) { try { recorrer(r.styleSheet.cssRules, r.media?.mediaText || contexto); } catch { hojasCerradas++; } }
      else if (r.cssRules && !(r instanceof CSSStyleRule)) recorrer(r.cssRules, r.conditionText || r.media?.mediaText || contexto);
      else reglas.push({ regla: r, contexto });
    }
  };
  for (const hoja of document.styleSheets) {
    try { recorrer(hoja.cssRules, null); } catch { hojasCerradas++; }
  }

  // Variables CSS declaradas (los «tokens» de diseño) y su valor final.
  const variables = new Map();
  for (const { regla, contexto } of reglas) {
    if (!(regla instanceof CSSStyleRule)) continue;
    for (const prop of regla.style) {
      if (!prop.startsWith('--')) continue;
      const lista = variables.get(prop) || [];
      if (lista.length < 4) lista.push({ selector: corto(regla.selectorText, 80), valor: corto(regla.style.getPropertyValue(prop).trim(), 120), contexto: contexto ? corto(contexto, 80) : null });
      variables.set(prop, lista);
    }
  }
  const raiz = getComputedStyle(document.documentElement);
  const tokens = [...variables].slice(0, 400).map(([nombre, declaraciones]) => ({ nombre, final: corto(raiz.getPropertyValue(nombre).trim(), 120), declaraciones }));

  // Cortes de pantalla y preferencias que la hoja respeta.
  const cortes = new Map();
  const preferencias = new Map();
  for (const { contexto } of reglas) {
    if (!contexto) continue;
    for (const m of contexto.matchAll(/(min|max)-width:\s*([\d.]+)(px|em|rem)/g)) contar(cortes, `${m[1]}-width ${m[2]}${m[3]}`);
    for (const m of contexto.matchAll(/prefers-[a-z-]+:\s*[a-z-]+/g)) contar(preferencias, m[0]);
  }

  // Lo que se ve: tipografía, colores, espacios, radios y sombras.
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
  };
  const familias = new Map(), tamanos = new Map(), estilosTexto = new Map(), colores = new Map(), fondos = new Map(),
    bordes = new Map(), espacios = new Map(), radios = new Map(), sombras = new Map();
  let revisados = 0;
  for (const el of document.body.querySelectorAll('*')) {
    if (revisados >= MAX_ELEMENTOS) break;
    if (!visible(el)) continue;
    revisados++;
    const s = getComputedStyle(el);
    const tieneTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (tieneTexto) {
      contar(familias, s.fontFamily);
      contar(tamanos, s.fontSize);
      contar(estilosTexto, `${el.tagName.toLowerCase()} | ${s.fontSize}/${s.lineHeight} | peso ${s.fontWeight} | espaciado ${s.letterSpacing} | ${s.textTransform}`);
      contar(colores, s.color);
    }
    if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') contar(fondos, s.backgroundColor);
    if (s.backgroundImage !== 'none') contar(fondos, corto(s.backgroundImage, 120));
    if (parseFloat(s.borderTopWidth) > 0) contar(bordes, `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`);
    for (const p of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) {
      const v = s[p];
      if (v && v !== '0px' && v !== 'normal' && v !== 'auto') contar(espacios, v);
    }
    if (s.borderRadius !== '0px') contar(radios, s.borderRadius);
    if (s.boxShadow !== 'none') contar(sombras, corto(s.boxShadow, 140));
  }
  const px = (t) => parseFloat(t) || 0;

  // Fuentes que la página cargó.
  const fuentes = [];
  for (const f of document.fonts) {
    if (fuentes.length >= 40) break;
    fuentes.push({ familia: f.family, peso: f.weight, estilo: f.style, estado: f.status });
  }

  return {
    pagina: { url: location.href, titulo: document.title, ancho: innerWidth, alto: innerHeight, esquemaDeColor: raiz.colorScheme || null, fondoDelCuerpo: getComputedStyle(document.body).backgroundColor },
    cobertura: { elementosRevisados: revisados, tope: MAX_ELEMENTOS, reglasLeidas: reglas.length, hojasCerradasPorOtroOrigen: hojasCerradas },
    tokens: { total: variables.size, primeros: tokens },
    tipografia: {
      familias: ranking(familias, 10),
      escala: [...tamanos].sort((a, b) => px(a[0]) - px(b[0])).map(([valor, veces]) => ({ valor, veces })),
      estilos: ranking(estilosTexto, 30),
      fuentesCargadas: fuentes,
    },
    color: { texto: ranking(colores), fondos: ranking(fondos), bordes: ranking(bordes, 12) },
    espacios: [...espacios].sort((a, b) => px(a[0]) - px(b[0])).map(([valor, veces]) => ({ valor, veces })).slice(0, 40),
    radios: ranking(radios, 15),
    sombras: ranking(sombras, 12),
    cortesDePantalla: ranking(cortes, 20),
    preferenciasRespetadas: ranking(preferencias, 10),
  };
})();
