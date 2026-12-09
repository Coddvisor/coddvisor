// Un fetch que manda lo que va a los dominios de Google a otra dirección: la
// del Google falso. Lo usan el Google falso en Node y el arranque de las
// pruebas del motor de Supabase (R9), donde el Google falso queda afuera del
// motor. Es solo para las pruebas: ningún código de producción lo importa.

const DOMINIOS_DE_GOOGLE = new Set([
  "oauth2.googleapis.com",
  "www.googleapis.com",
  "accounts.google.com",
]);

export function fetchHaciaGoogleFalso(destino: string, fetchReal: typeof fetch): typeof fetch {
  return (entrada, init) => {
    const u = new URL(entrada instanceof Request ? entrada.url : String(entrada));
    if (!DOMINIOS_DE_GOOGLE.has(u.hostname)) return fetchReal(entrada, init);
    const url = `${destino}${u.pathname}${u.search}`;
    return entrada instanceof Request
      ? fetchReal(new Request(url, entrada), init)
      : fetchReal(url, init);
  };
}
