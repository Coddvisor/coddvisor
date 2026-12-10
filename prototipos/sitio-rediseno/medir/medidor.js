// Mide, en la página abierta, lo que piden los criterios 3 a 14 de la
// especificación del rediseño del sitio (prototipos/sitio-rediseno/especificacion.md):
//   3. los tamaños de letra distintos, y los de menos de 13 px (criterio 4);
//   5. los espacios distintos, y los que no son de la escala de EX-17;
//   6. las curvaturas de esquina distintas;
//   7. las piezas con sombra en reposo;
//   8 y 9. los bucles que corren a la vista a la vez, y los que siguen corriendo
//      mientras no se ven (cuántos distintos, en todo el recorrido);
//  10. las animaciones de sombra, desenfoque o fondo;
//  11. las duraciones distintas;
//  12. los anchos donde cambia el diseño;
//  13. los objetivos de toque de menos de 24 px y los botones de menos de 48 px;
//  14. los botones ámbar que se ven a la vez;
//   1. el alto de la página en pantallas.
//
// Se pasa entero a la herramienta de JavaScript del navegador, o a evaluar() de
// sistema/herramientas/navegador-de-prueba.mjs. Baja la página de arriba abajo
// para ver qué corre en cada lugar y la devuelve a donde estaba. Solo lee.
// La barra de la maqueta lo muestra en vivo, con las mismas cuentas.
//
// Lo que no sabe medir, lo dice en «avisos» en vez de inventarlo.
(async () => {
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const inicioX = scrollX;
  const inicioY = scrollY;
  const avisos = [];
  const orden = (lista) => [...lista].sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
  const redondeo = (n) => Math.round(n * 100) / 100;

  // La escala de espacios de EX-17 (04-experiencia.md): 4, 8, 12, 16, 24, 32, 48, 64, 96 y 128 px.
  const ESCALA_DE_ESPACIOS = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128];
  // Desde aquí una esquina es «píldora»: la redonda del todo mide siempre lo mismo (EX-17).
  const PILDORA = 999;
  // Propiedades que una animación nunca debe mover en la vitrina: sombra, desenfoque y fondo.
  const PROPIEDADES_PROHIBIDAS = /^(boxShadow|textShadow|filter|backdropFilter|background\w*)$/;
  const DEL_BOTON = /btn|boton|button|cta/i;

  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  // Lo que se dibuja aunque todavía no se haya revelado: una pieza que aparece al bajar la
  // página empieza con opacidad 0, y sus letras y su sombra cuentan igual.
  const dibujado = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
    }
    return true;
  };
  const px = (valor) => {
    const n = Number.parseFloat(valor);
    return Number.isFinite(n) ? n : null;
  };
  const todos = [...document.body.querySelectorAll('*')];
  const elementos = todos.filter((el) => !el.closest('script, style, noscript, template'));

  // Tamaños de letra: los de los elementos que llevan texto propio y se dibujan.
  const tamanos = new Set();
  let menoresDe13 = 0;
  for (const el of elementos) {
    const tieneTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!tieneTexto || !dibujado(el)) continue;
    const t = redondeo(px(getComputedStyle(el).fontSize));
    tamanos.add(t);
    if (t < 13) menoresDe13++;
  }

  // Las piezas cuya sombra se anima no tienen sombra «en reposo»: cuentan en el criterio 10.
  const conSombraAnimada = new Set(
    document
      .getAnimations()
      .filter((a) => a.effect?.target && typeof a.effect.getKeyframes === 'function')
      .filter((a) => a.effect.getKeyframes().some((cuadro) => Object.keys(cuadro).some((k) => /^(boxShadow|textShadow)$/.test(k))))
      .map((a) => a.effect.target),
  );

  // Espacios (relleno, margen y separación), esquinas y sombras en reposo.
  const espacios = new Set();
  const esquinas = new Set();
  let piezasConSombra = 0;
  const lados = ['Top', 'Right', 'Bottom', 'Left'];
  for (const el of elementos) {
    const s = getComputedStyle(el);
    // Un margen «auto» solo centra: getComputedStyle lo devuelve ya en píxeles, así que se
    // pregunta por el valor calculado sin resolver, donde sigue siendo «auto».
    const mapa = el.computedStyleMap?.();
    const margenEscrito = (l) => String(mapa?.get(`margin-${l.toLowerCase()}`) ?? '') !== 'auto';
    const propias = [
      ...lados.map((l) => s[`padding${l}`]),
      ...lados.filter(margenEscrito).map((l) => s[`margin${l}`]),
      s.rowGap,
      s.columnGap,
    ];
    for (const v of propias) {
      const n = px(v);
      if (n && n > 0) espacios.add(redondeo(n));
    }
    for (const v of [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius]) {
      const n = px(v);
      if (n && n > 0) esquinas.add(n >= PILDORA ? 'píldora' : redondeo(n));
    }
    if (dibujado(el) && !conSombraAnimada.has(el) && (s.boxShadow !== 'none' || s.textShadow !== 'none')) piezasConSombra++;
  }

  // Duraciones de las animaciones y de las transiciones escritas en el CSS.
  const duraciones = new Set();
  const enMs = (lista) => lista.split(',').map((d) => d.trim()).map((d) => (d.endsWith('ms') ? Number.parseFloat(d) : Number.parseFloat(d) * 1000));
  for (const el of elementos) {
    const s = getComputedStyle(el);
    for (const d of [...enMs(s.animationDuration), ...enMs(s.transitionDuration)]) if (d > 0) duraciones.add(Math.round(d));
  }

  // Los anchos donde cambia el diseño: los de las reglas @media de las hojas de estilo.
  const anchos = new Set();
  let hojasIlegibles = 0;
  const leerReglas = (reglas) => {
    for (const regla of reglas) {
      if (regla.type === CSSRule.MEDIA_RULE) {
        for (const m of regla.media.mediaText.matchAll(/(?:min|max)-width:\s*([\d.]+)(px|em|rem)/g)) {
          anchos.add(Math.round(Number.parseFloat(m[1]) * (m[2] === 'px' ? 1 : 16)));
        }
        leerReglas(regla.cssRules);
      } else if (regla.cssRules) {
        leerReglas(regla.cssRules);
      }
    }
  };
  for (const hoja of document.styleSheets) {
    try {
      leerReglas(hoja.cssRules);
    } catch {
      hojasIlegibles++;
    }
  }
  if (hojasIlegibles) avisos.push(`${hojasIlegibles} hoja(s) de estilo de otro origen no se pudieron leer: sus anchos de corte no cuentan.`);

  // Objetivos de toque.
  const objetivos = elementos.filter((el) => el.matches('a[href], button, input:not([type=hidden]), select, textarea, [role=button]') && visible(el));
  const menosDe24 = objetivos.filter((el) => {
    const r = el.getBoundingClientRect();
    return Math.min(r.width, r.height) < 24;
  }).length;
  const botones = objetivos.filter((el) => el.matches('button, [role=button]') || DEL_BOTON.test(el.className?.baseVal ?? String(el.className ?? '')));
  const botonesMenosDe48 = botones.filter((el) => {
    const r = el.getBoundingClientRect();
    return Math.min(r.width, r.height) < 48;
  }).length;

  // El ámbar es el de la marca: se lee de --ambar, no se escribe aquí.
  const ambarDicho = getComputedStyle(document.documentElement).getPropertyValue('--ambar').trim();
  let ambar = null;
  if (ambarDicho) {
    const muestra = document.createElement('span');
    muestra.style.color = ambarDicho;
    document.body.append(muestra);
    ambar = getComputedStyle(muestra).color;
    muestra.remove();
  } else {
    avisos.push('La página no dice cuál es el ámbar (--ambar): no se cuentan los botones ámbar.');
  }

  // Lo que corre en cada lugar: se baja la página y se mira, a cada paso, qué bucles
  // están a la vista y cuáles fuera, y cuántos botones ámbar se ven.
  const enLaVista = (el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const infinitas = () =>
    document
      .getAnimations()
      .filter((a) => a.effect?.target && a.playState === 'running' && a.effect.getComputedTiming().iterations === Number.POSITIVE_INFINITY);
  let infinitasEnVistaMax = 0;
  const infinitasFueraDeVista = new Set();
  let botonesAmbarMax = 0;
  const botonesCandidatos = ambar ? elementos.filter((el) => el.matches('a, button, [role=button]')) : [];
  const alto = Math.max(document.documentElement.scrollHeight, innerHeight);
  const paso = Math.max(1, Math.floor(innerHeight * 0.75));
  for (let y = 0; ; y += paso) {
    scrollTo(0, y);
    await espera(40);
    const corriendo = infinitas();
    const dentro = corriendo.filter((a) => enLaVista(a.effect.target)).length;
    infinitasEnVistaMax = Math.max(infinitasEnVistaMax, dentro);
    for (const a of corriendo) if (!enLaVista(a.effect.target)) infinitasFueraDeVista.add(a);
    if (ambar) {
      const ambares = botonesCandidatos.filter((el) => visible(el) && enLaVista(el) && getComputedStyle(el).backgroundColor === ambar).length;
      botonesAmbarMax = Math.max(botonesAmbarMax, ambares);
    }
    if (y + innerHeight >= alto) break;
  }
  scrollTo(inicioX, inicioY);

  // Animaciones que mueven sombra, desenfoque o fondo (las que la vitrina no permite).
  const deSombraDesenfoqueFondo = document.getAnimations().filter((a) => {
    const efecto = a.effect;
    if (!efecto || typeof efecto.getKeyframes !== 'function') return false;
    return efecto.getKeyframes().some((cuadro) => Object.keys(cuadro).some((k) => PROPIEDADES_PROHIBIDAS.test(k)));
  }).length;

  const espaciosLista = orden(espacios);
  return {
    pagina: {
      url: location.href,
      ancho: innerWidth,
      alto: innerHeight,
      altoEnPantallas: Math.round((alto / innerHeight) * 10) / 10,
    },
    tamanosDeLetra: { distintos: tamanos.size, lista: orden(tamanos), menoresDe13 },
    espacios: {
      distintos: espacios.size,
      lista: espaciosLista,
      fueraDeLaEscala: espaciosLista.filter((n) => !ESCALA_DE_ESPACIOS.includes(n)),
    },
    esquinas: { distintas: esquinas.size, lista: orden(esquinas) },
    sombras: { piezas: piezasConSombra },
    animaciones: { infinitasEnVistaMax, infinitasFueraDeVista: infinitasFueraDeVista.size, deSombraDesenfoqueFondo },
    duraciones: { distintas: duraciones.size, listaEnMs: orden(duraciones) },
    anchosDeCorte: { distintos: anchos.size, lista: orden(anchos) },
    objetivos: { menosDe24, botonesMenosDe48 },
    botonesAmbarMax: ambar ? botonesAmbarMax : null,
    avisos,
    comoLeerlo: 'Los números de la especificación (criterios 3 a 14) son las metas: tamaños de letra 8 o menos, ninguno de menos de 13 px en celular, espacios solo de la escala, 5 esquinas, 0 sombras en reposo, 0 bucles fuera de la vista y 1 a la vez a la vista, 0 animaciones de sombra o desenfoque o fondo, 7 duraciones, 3 anchos de corte, 0 objetivos de menos de 24 px y un solo botón ámbar a la vez. Un tamaño que crece con la pantalla cuenta aquí por el valor que tiene a este ancho: compare siempre a 375 y a 1080 px.',
  };
})();
