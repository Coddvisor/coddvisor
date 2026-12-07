// Las personas inventadas de la prueba de punta a punta. Ninguna cuenta es de
// verdad: el Google es el falso de las pruebas de identidad. El servidor de la
// prueba les da el alta permitida al arrancar.
export const PUERTO = 4319;
export const ORIGEN = `http://localhost:${PUERTO}`;

export const PERSONAS = {
  recorrido: { correo: "duena-del-recorrido@example.com", nombre: "Dueña de Prueba" },
  caido: { correo: "persona-de-google-caido@example.com", nombre: "Persona de Prueba" },
  soporte: { correo: "persona-de-soporte@example.com", nombre: "Persona de Prueba" },
  paginas: { correo: "persona-de-las-paginas@example.com", nombre: "Persona de Prueba" },
  estados: { correo: "persona-de-los-estados@example.com", nombre: "Persona de Prueba" },
  ilegible: { correo: "persona-de-negocio-ilegible@example.com", nombre: "Persona de Prueba" },
  sinRed: { correo: "persona-sin-red@example.com", nombre: "Persona de Prueba" },
} as const;
