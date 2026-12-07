// El RUC del Perú: once números, un prefijo que dice qué clase de contribuyente
// es y un dígito que revisa los diez anteriores (el módulo 11 de la SUNAT).
// El RUC que empieza con 10 es el de una persona natural: lleva su DNI.

const PESOS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const;
/** Los prefijos que da la SUNAT: 10 persona natural, 15 y 17 casos especiales, 16 y 20 personas jurídicas o entes. */
const PREFIJOS = new Set(["10", "15", "16", "17", "20"]);

/** El dígito que cierra un RUC, a partir de sus diez primeros números. */
export function digitoDelRuc(diez: string): number {
  let suma = 0;
  for (let i = 0; i < 10; i++) suma += Number(diez[i]) * (PESOS[i] ?? 0);
  const d = 11 - (suma % 11);
  return d === 10 ? 0 : d === 11 ? 1 : d;
}

/** Si el texto es un RUC bien escrito: once números, un prefijo válido y su dígito. */
export function esRucValido(ruc: string): boolean {
  if (!/^\d{11}$/.test(ruc)) return false;
  if (!PREFIJOS.has(ruc.slice(0, 2))) return false;
  return digitoDelRuc(ruc.slice(0, 10)) === Number(ruc[10]);
}

/** Si el RUC es de una persona natural: su número lleva el DNI y su razón social es su nombre. */
export function esDePersonaNatural(ruc: string): boolean {
  return ruc.startsWith("10");
}
