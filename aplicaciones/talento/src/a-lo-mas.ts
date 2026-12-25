// Esperar algo que ayuda pero no hace falta. Si no responde a tiempo, se sigue sin ello:
// una red que se queda callada no deja a la persona mirando «Un momento, por favor».

/** Lo que dé la promesa, o null si falla o tarda más que `ms`. */
export function aLoMas<T>(promesa: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolver) => {
    const reloj = setTimeout(() => resolver(null), ms);
    promesa.then(resolver, () => resolver(null)).finally(() => clearTimeout(reloj));
  });
}
