// RF-TAL-01: reconocer el navegador que trae una aplicación por dentro (el que
// abre Facebook o Instagram al tocar un enlace). Google no deja entrar desde
// ahí (developers.google.com/identity/protocols/oauth2/policies, «Use secure
// browsers»). No hay una señal oficial: cada aplicación deja su marca en el
// texto con que el navegador dice quién es, y Android marca los navegadores
// metidos en una aplicación con «; wv)». Puede no reconocer alguno, o ver
// uno donde no lo hay: por eso el botón de Google solo se quita si se puede entrar
// con el correo (RF-TAL-55); si no, solo cambia lo que se dice.

const MARCAS_DE_OTRA_APP: readonly RegExp[] = [
  /; wv\)/,
  /\b(FBAN|FBAV|FB_IAB)\//,
  /\bInstagram\b/,
  /\bLine\//,
  /\bMicroMessenger\//,
  /musical_ly|BytedanceWebview|TikTok/,
];

/** `agente` es navigator.userAgent. */
export const esNavegadorDeOtraApp = (agente: string): boolean =>
  MARCAS_DE_OTRA_APP.some((marca) => marca.test(agente));
