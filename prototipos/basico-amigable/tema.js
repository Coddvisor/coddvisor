/* Coddvisor, maqueta del Básico sin RUC, versión amigable: lo que cambia del aspecto.
   Se carga después de ../basico/nucleo.js y antes de C.arrancar(). No cambia
   ningún dato ni ninguna regla: solo le pone color a cada ícono, la baldosa de
   la sección junto al título y una pequeña celebración cuando algo sale bien. */

(function () {
  'use strict';

  // El color de la marca que le toca a cada ícono, por la sección que nombra.
  const COLOR = {
    'shopping-cart': 'ambar', receipt: 'azul', wallet: 'verde', 'shopping-bag': 'rojo',
    package: 'celeste', chart: 'amarillo', settings: 'pizarra', menu: 'pizarra',
    banknote: 'verde', smartphone: 'celeste', landmark: 'azul',
    'arrow-down-left': 'verde', 'arrow-up-right': 'rojo', history: 'azul', lock: 'pizarra',
    sheet: 'verde', upload: 'celeste', ban: 'rojo', undo: 'azul', search: 'celeste',
    info: 'azul', alert: 'amarillo', 'circle-check': 'verde',
  };
  const SECCION = {
    '#vender': 'shopping-cart', '#ventas': 'receipt', '#caja': 'wallet', '#gastos': 'shopping-bag',
    '#productos': 'package', '#reportes': 'chart', '#ajustes': 'settings',
  };

  const icono = C.icono;
  C.icono = function (nombre) {
    const color = COLOR[nombre];
    return color ? icono(nombre).replace('class="ic"', `class="ic" data-color="${color}"`) : icono(nombre);
  };

  // La baldosa de la sección junto al título de cada pantalla.
  function ponerBaldosa() {
    const base = `#${(location.hash || '#vender').slice(1).split('/')[0]}`;
    const nombre = SECCION[base];
    const h1 = document.querySelector('.contenido .cabeza__titulo h1');
    if (!nombre || !h1 || h1.querySelector('.seccion-ico')) return;
    h1.insertAdjacentHTML('afterbegin', `<span class="seccion-ico" data-color="${COLOR[nombre]}">${icono(nombre)}</span>`);
  }

  // Una celebración corta, con los colores de la marca, solo cuando algo sale bien de verdad.
  const FIESTA = /cuadra|ya está a la venta|Caja abierta|se cargaron/i;
  const COLORES = ['--palette-amber', '--palette-sky', '--palette-green-300', '--palette-royal-blue', '--palette-yellow-200'];
  function confeti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const capas = document.querySelector('#capas');
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('span');
      p.className = 'confeti';
      const angulo = (Math.PI * (0.15 + 0.7 * Math.random()));
      const fuerza = 90 + Math.random() * 140;
      p.style.setProperty('--x', `${Math.cos(angulo) * fuerza * (Math.random() < 0.5 ? -1 : 1)}px`);
      p.style.setProperty('--y', `${-Math.sin(angulo) * fuerza - 40}px`);
      p.style.setProperty('--r', `${Math.round(Math.random() * 540)}deg`);
      p.style.background = `var(${COLORES[i % COLORES.length]})`;
      capas.appendChild(p);
      setTimeout(() => p.remove(), 1200);
    }
  }
  const avisar = C.avisar;
  C.avisar = function (texto) {
    avisar(texto);
    if (FIESTA.test(texto)) confeti();
  };

  const arrancar = C.arrancar;
  C.arrancar = function () {
    arrancar();
    document.querySelector('.prueba__marca').textContent = 'Maqueta del Básico sin RUC, versión amigable';
    new MutationObserver(ponerBaldosa).observe(document.querySelector('.contenido'), { childList: true, subtree: true });
    ponerBaldosa();
  };
})();
