// Arma las capturas de la maqueta de la entrada en prototipos/entrar/capturas/, para revisarla sin
// abrirla: 375 px (el teléfono) y 1280 px (la computadora), en claro y en oscuro, con el foco, con
// un error y con «reducir movimiento», como pide la sección 10.12 de la brújula.
//
// Desde la raíz del repositorio: node prototipos/entrar/pruebas/capturar.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from '../../../sistema/herramientas/navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const SALIDA = join(RAIZ, 'prototipos/entrar/capturas');
const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

const CAPTURAS = [
  { nombre: '01-entrar-375-claro', ancho: 375, alto: 812, tema: 'claro', vista: 'entrar' },
  { nombre: '02-entrar-375-oscuro', ancho: 375, alto: 812, tema: 'oscuro', vista: 'entrar' },
  { nombre: '03-correo-375-claro-ojos-cerrados', ancho: 375, alto: 812, tema: 'claro', vista: 'correo', hacer: 'clave' },
  { nombre: '04-correo-375-claro-espia', ancho: 375, alto: 812, tema: 'claro', vista: 'correo', hacer: 'espia' },
  { nombre: '05-correo-375-oscuro-errores-de-campo', ancho: 375, alto: 812, tema: 'oscuro', vista: 'correo', hacer: 'vacio' },
  { nombre: '06-correo-375-claro-no-corresponde', ancho: 375, alto: 812, tema: 'claro', vista: 'correo', hacer: 'enviar', respuesta: 'no-corresponde', espera: 1300 },
  { nombre: '07-correo-375-claro-google-no-responde', ancho: 375, alto: 812, tema: 'claro', vista: 'entrar', hacer: 'google', respuesta: 'google-no', espera: 1500 },
  { nombre: '08-correo-375-claro-sin-internet', ancho: 375, alto: 812, tema: 'claro', vista: 'correo', hacer: 'enviar', sinRed: true },
  { nombre: '09-codigo-375-claro', ancho: 375, alto: 812, tema: 'claro', vista: 'codigo' },
  { nombre: '10-codigo-375-oscuro-no-vale', ancho: 375, alto: 812, tema: 'oscuro', vista: 'codigo', hacer: 'codigo-malo', espera: 1300 },
  { nombre: '11-pedir-375-oscuro', ancho: 375, alto: 812, tema: 'oscuro', vista: 'pedir' },
  { nombre: '12-invitacion-375-claro', ancho: 375, alto: 812, tema: 'claro', vista: 'invitacion' },
  { nombre: '13-clave-nueva-375-claro', ancho: 375, alto: 812, tema: 'claro', vista: 'clave-nueva', hacer: 'corta' },
  { nombre: '14-clave-nueva-375-oscuro-alcanza', ancho: 375, alto: 812, tema: 'oscuro', vista: 'clave-nueva', hacer: 'larga' },
  { nombre: '15-listo-375-claro', ancho: 375, alto: 812, tema: 'claro', vista: 'listo' },
  { nombre: '16-entrar-b-375-claro', ancho: 375, alto: 812, tema: 'claro', vista: 'entrar', variante: 'b' },
  { nombre: '17-correo-375-claro-reducir-movimiento', ancho: 375, alto: 812, tema: 'claro', vista: 'correo', hacer: 'clave', menos: true },
  { nombre: '18-entrar-1280-claro', ancho: 1280, alto: 800, tema: 'claro', vista: 'entrar' },
  { nombre: '19-correo-1280-oscuro', ancho: 1280, alto: 900, tema: 'oscuro', vista: 'correo', hacer: 'correo' },
  { nombre: '20-pedir-1280-claro', ancho: 1280, alto: 800, tema: 'claro', vista: 'pedir' },
  { nombre: '21-invitacion-vencida-375-oscuro', ancho: 375, alto: 812, tema: 'oscuro', vista: 'invitacion', respuesta: 'invitacion-vencida' },
  { nombre: '22-entrar-375-oscuro-sin-invitacion', ancho: 375, alto: 812, tema: 'oscuro', vista: 'entrar', hacer: 'google', respuesta: 'sin-acceso', espera: 1300 },
  { nombre: '23-recuperar-375-oscuro', ancho: 375, alto: 812, tema: 'oscuro', vista: 'recuperar' },
];

/** Lo que hace la persona antes de la foto. */
function hacer(que) {
  const escribir = (id, valor) => {
    const campo = document.getElementById(id);
    campo.focus();
    campo.value = valor;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  };
  if (que === 'clave') {
    escribir('campo-correo', 'rosa.mendoza@gmail.com');
    escribir('campo-clave', 'mi tienda abre');
  } else if (que === 'correo') {
    escribir('campo-correo', 'rosa.mendoza@gmail.com');
  } else if (que === 'vacio') {
    document.querySelector('section[data-vista="correo"] form[data-accion="entrar"]').requestSubmit();
  } else if (que === 'corta') {
    escribir('campo-clave-nueva', 'mi tienda');
  } else if (que === 'larga') {
    escribir('campo-clave-nueva', 'mi tienda abre a las ocho');
  } else if (que === 'espia') {
    escribir('campo-correo', 'rosa.mendoza@gmail.com');
    escribir('campo-clave', 'mi tienda abre');
    document.querySelector('section[data-vista="correo"] [data-mostrar]').click();
  } else if (que === 'enviar') {
    escribir('campo-correo', 'rosa.mendoza@gmail.com');
    escribir('campo-clave', 'mi tienda abre');
    document.querySelector('section[data-vista="correo"] form[data-accion="entrar"]').requestSubmit();
  } else if (que === 'google') {
    document.querySelector('section[data-vista="entrar"] form[data-accion="google"]').requestSubmit();
  } else if (que === 'codigo-malo') {
    escribir('campo-codigo', '111111');
  }
  // El panel de la maqueta no sale en las fotos.
  document.querySelector('[data-maqueta]').hidden = true;
}

mkdirSync(SALIDA, { recursive: true });
const servidor = await servirCarpeta(RAIZ);
try {
  for (const c of CAPTURAS) {
    const ajustes = JSON.stringify({ tema: c.tema, variante: c.variante ?? 'a', respuesta: c.respuesta ?? 'duena', 'sin-red': Boolean(c.sinRed) });
    const pagina = await abrirChrome({
      ancho: c.ancho,
      alto: c.alto,
      menosMovimiento: Boolean(c.menos),
      antes: `localStorage.setItem('coddvisor-maqueta-entrar', ${JSON.stringify(ajustes)});`,
    });
    try {
      await pagina.ir(`${servidor.origen}/prototipos/entrar/index.html#${c.vista}`);
      await esperar(700);
      await pagina.evaluar(hacer, c.hacer ?? '');
      await esperar(c.espera ?? 400);
      writeFileSync(join(SALIDA, `${c.nombre}.png`), await pagina.captura());
      console.log(`listo: ${c.nombre}.png`);
    } finally {
      await pagina.cerrar();
    }
  }
} finally {
  await servidor.cerrar();
}
